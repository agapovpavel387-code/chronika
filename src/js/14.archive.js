/* 14. АРХИВ СОБЫТИЙ: отдельное append-only хранилище.
   Журнал в state.agents.journal — горячий кэш последних 1 200 событий.
   Индекс — каталог карточек. Архив — первоисточник: он не режется
   журналом и не зависит от ёмкости индекса.
   В браузере пишет в IndexedDB (store "events"), в headless — в память.
   Политика записи: событие сначала попадает в память; durable-запись
   повторяется с backoff, дубликаты отсекаются по run|id. health() честно
   показывает pending/errors; при сбое архив не притворяется сохранённым. */
const ARCHIVE = (() => {
  const VERSION = 2;
  const DB_NAME = 'chronika-archive';
  const STORE = 'events';
  const RETRY_MS = [1000, 2000, 4000, 8000, 16000, 30000];
  const mem = new Map();
  let dbp = null;
  let queue = [];
  let writing = false;
  let errors = 0;
  let lastError = '';
  let retryTimer = null;

  function runOf(state) { return String((state && state.run) || 'run'); }
  function keyOf(state, id) { return runOf(state) + '|' + String(id); }

  function open() {
    if (dbp) return dbp;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    dbp = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'key' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { dbp = null; resolve(null); };
        req.onblocked = () => { dbp = null; resolve(null); };
      } catch (e) { dbp = null; resolve(null); }
    });
    return dbp;
  }

  function scheduleRetry() {
    if (retryTimer || typeof setTimeout === 'undefined') return;
    const ms = RETRY_MS[Math.min(Math.max(errors - 1, 0), RETRY_MS.length - 1)];
    retryTimer = setTimeout(() => { retryTimer = null; flush(); }, ms);
  }

  function flush() {
    if (!queue.length || writing) return;
    if (typeof indexedDB === 'undefined') return; // headless: память и есть архив
    writing = true;
    open().then(db => {
      if (!db) {
        writing = false;
        errors++;
        lastError = 'indexedDB open failed';
        scheduleRetry();
        return;
      }
      const batch = queue.slice(0, 200);
      const keys = {};
      batch.forEach(r => { keys[r.key] = true; });
      let tx;
      try {
        tx = db.transaction(STORE, 'readwrite');
        const os = tx.objectStore(STORE);
        batch.forEach(rec => os.put(rec));
      } catch (e) {
        writing = false;
        errors++;
        lastError = e && e.message ? e.message : 'transaction failed';
        scheduleRetry();
        return;
      }
      tx.oncomplete = () => {
        batch.forEach(r => {
          const m = mem.get(r.key);
          if (m) m.durable = true;
        });
        queue = queue.filter(r => !keys[r.key]);
        writing = false;
        errors = 0;
        lastError = '';
        flush();
      };
      tx.onerror = tx.onabort = () => {
        writing = false;
        errors++;
        lastError = (tx.error && tx.error.message) ? tx.error.message : 'write failed';
        scheduleRetry(); // очередь не выбрасываем: те же id перезапишутся идемпотентно
      };
    }).catch(e => {
      writing = false;
      errors++;
      lastError = e && e.message ? e.message : 'write failed';
      scheduleRetry();
    });
  }

  function append(state, rec) {
    if (!rec || !rec.id) return { ok: false, error: 'event id required' };
    const key = keyOf(state, rec.id);
    const run = runOf(state);
    if (mem.has(key)) {
      const old = mem.get(key);
      return { ok: true, id: rec.id, key: key, duplicate: true, durable: !!old.durable, pending: queue.length };
    }
    const row = Object.assign({}, rec, { key: key, run: run, durable: false });
    mem.set(key, row);
    if (typeof indexedDB !== 'undefined') {
      queue.push(row);
      if (queue.length >= 40) flush();
    }
    return { ok: true, id: rec.id, key: key, duplicate: false, durable: false, pending: queue.length, mode: typeof indexedDB === 'undefined' ? 'memory' : 'indexedDB' };
  }

  function get(state, id) { return mem.get(keyOf(state, id)) || null; }

  function count(state) {
    const run = runOf(state) + '|';
    let n = 0;
    mem.forEach((v, k) => { if (k.indexOf(run) === 0) n++; });
    return n;
  }

  function query(state, opts) {
    opts = opts || {};
    const run = runOf(state) + '|';
    const out = [];
    const limit = Math.max(1, Math.min(1000, opts.limit || 100));
    mem.forEach((v, k) => {
      if (k.indexOf(run) !== 0) return;
      if (opts.type && v.type !== opts.type) return;
      if (opts.place && v.place !== opts.place) return;
      if (opts.person && !(v.actors || []).includes(opts.person) && !(v.witnesses || []).includes(opts.person)) return;
      if (opts.since != null && v.t < opts.since) return;
      if (opts.until != null && v.t > opts.until) return;
      out.push(v);
    });
    out.sort((a, b) => b.t - a.t || (a.id < b.id ? 1 : -1));
    return out.slice(0, limit);
  }

  function load(state) {
    const run = runOf(state);
    return open().then(db => new Promise((resolve) => {
      if (!db) { resolve(count(state)); return; }
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          (req.result || []).forEach(row => {
            if (!row || row.run !== run || !row.id) return;
            row.durable = true;
            mem.set(row.key || (run + '|' + row.id), row);
          });
          resolve(count(state));
        };
        req.onerror = () => resolve(count(state));
      } catch (e) { resolve(count(state)); }
    })).catch(() => count(state));
  }

  // Сырые строки по возрастанию времени — для перестройки индекса.
  // Без limit отдаём всё: экспорт обязан быть полным, а не «последние 100k».
  function rows(state, limit) {
    const run = runOf(state) + '|';
    const out = [];
    mem.forEach((v, k) => { if (k.indexOf(run) === 0) out.push(v); });
    out.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    return limit == null ? out : out.slice(0, Math.max(1, Math.min(500000, limit)));
  }

  // Строки в форме проекции индекса (id ag-…, personIds, source agent).
  function indexRows(state, limit) {
    const list = (state && state.agents && state.agents.list) || {};
    return rows(state, limit).map(ev => {
      const people = [];
      (ev.actors || []).concat(ev.witnesses || []).forEach(id => {
        if (people.indexOf(id) < 0) people.push(id);
      });
      const names = people.map(id => list[id] && list[id].name).filter(Boolean);
      return {
        id: 'ag-' + ev.id,
        run: runOf(state),
        t: ev.t,
        place: ev.place,
        action: ev.note || ev.type,
        personIds: people,
        peopleRu: names,
        witnesses: (ev.witnesses || []).slice(),
        source: 'agent',
        visibility: 'witness',
        resources: ev.resources || {}
      };
    });
  }

  // Полная перестройка индекса из первоисточника. Явная операция, не recall.
  function rebuildIndex(state, opts) {
    if (typeof INDEX === 'undefined' || !INDEX || typeof INDEX.rebuild !== 'function') {
      return Promise.resolve({ ok: false, error: 'INDEX not loaded' });
    }
    const list = indexRows(state);
    return INDEX.rebuild(list, { state: state, run: runOf(state) }).then(stats => {
      return { ok: true, rows: list.length, stats: stats };
    });
  }

  // Проверка импортируемых строк до активации: без побочных эффектов.
  function validateRows(input) {
    const errors = [];
    const seen = {};
    let count = 0;
    (input || []).forEach((rec, i) => {
      if (!rec || typeof rec !== 'object') { errors.push('row ' + i + ': not an object'); return; }
      if (!rec.id) { errors.push('row ' + i + ': id required'); return; }
      const id = String(rec.id);
      if (seen[id]) { errors.push('row ' + i + ': duplicate id ' + id); return; }
      seen[id] = true;
      if (!Number.isFinite(Number(rec.t))) errors.push('row ' + i + ': t must be finite');
      if (!rec.type) errors.push('row ' + i + ': type required');
      if (!rec.place) errors.push('row ' + i + ': place required');
      count++;
    });
    return { ok: errors.length === 0, errors: errors.slice(0, 20), count: count };
  }

  function waitIdle(ms) {
    const deadline = Date.now() + Math.max(0, ms || 0);
    return new Promise(resolve => {
      const tick = () => {
        if ((!queue.length && !writing) || Date.now() > deadline) { resolve(health({})); return; }
        setTimeout(tick, 20);
      };
      tick();
    });
  }

  // Заменить историю текущего run импортированными строками.
  // durable: дождаться IndexedDB и отвергнуть ошибку — для staging-импорта.
  function importRows(state, input, opts) {
    opts = opts || {};
    const check = validateRows(input);
    if (!check.ok) return Promise.reject(new Error('archive rows invalid: ' + check.errors.join('; ')));
    const run = runOf(state);
    const clean = [];
    (input || []).forEach(rec => {
      const key = run + '|' + String(rec.id);
      clean.push(Object.assign({}, rec, { key: key, run: run, durable: false }));
    });
    return reset(state).then(() => {
      clean.forEach(row => mem.set(row.key, row));
      if (typeof indexedDB !== 'undefined') {
        queue = queue.concat(clean);
        flush();
        if (opts.durable) {
          return waitIdle(opts.timeout || 2500).then(h => {
            if (h.pending || h.errors) throw new Error('archive import not durable: ' + (h.lastError || ('pending ' + h.pending)));
            return clean.length;
          });
        }
      }
      return clean.length;
    });
  }

  function reset(state) {
    const run = runOf(state) + '|';
    Array.from(mem.keys()).forEach(k => { if (k.indexOf(run) === 0) mem.delete(k); });
    queue = [];
    errors = 0;
    lastError = '';
    return open().then(db => new Promise((resolve) => {
      if (!db) { resolve(); return; }
      try {
        const tx = db.transaction(STORE, 'readwrite');
        const os = tx.objectStore(STORE);
        const req = os.getAllKeys();
        req.onsuccess = () => {
          (req.result || []).forEach(k => { if (String(k).indexOf(run) === 0) os.delete(k); });
        };
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => resolve();
      } catch (e) { resolve(); }
    })).catch(() => { });
  }

  function health(state) {
    return {
      v: VERSION,
      mode: typeof indexedDB === 'undefined' ? 'memory' : 'indexedDB',
      pending: queue.length,
      errors: errors,
      lastError: lastError,
      archived: count(state),
      durable: queue.length === 0 && errors === 0,
      retrying: !!retryTimer
    };
  }

  function stats(state) {
    return Object.assign({ v: VERSION, count: count(state), memory: mem.size }, health(state));
  }

  return {
    VERSION: VERSION, append: append, get: get, count: count, query: query,
    rows: rows, indexRows: indexRows, rebuildIndex: rebuildIndex, importRows: importRows, validateRows: validateRows,
    load: load, reset: reset, health: health, stats: stats, flush: flush
  };
})();
