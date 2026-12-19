/* 14. АРХИВ СОБЫТИЙ: отдельное append-only хранилище.
   Журнал в state.agents.journal — горячий кэш последних 1 200 событий.
   Индекс — каталог карточек. Архив — первоисточник: он не режется
   журналом и не зависит от ёмкости индекса.
   В браузере пишет в IndexedDB (store "events"), в headless — в память. */
const ARCHIVE = (() => {
  const VERSION = 1;
  const DB_NAME = 'chronika-archive';
  const STORE = 'events';
  const mem = new Map();
  let dbp = null;
  let queue = [];
  let writing = false;

  function keyOf(state, id) {
    return String((state && state.run) || 'run') + '|' + String(id);
  }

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
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return dbp;
  }

  function flush() {
    if (!queue.length || writing) return;
    writing = true;
    open().then(db => {
      if (!db) { queue = []; writing = false; return; }
      const batch = queue.splice(0, 200);
      try {
        const tx = db.transaction(STORE, 'readwrite');
        const os = tx.objectStore(STORE);
        batch.forEach(rec => os.put(rec));
        tx.oncomplete = () => { writing = false; flush(); };
        tx.onerror = () => { writing = false; };
      } catch (e) { writing = false; }
    }).catch(() => { writing = false; });
  }

  function append(state, rec) {
    if (!rec || !rec.id) return null;
    const key = keyOf(state, rec.id);
    const row = Object.assign({}, rec, { key: key, run: String((state && state.run) || 'run') });
    mem.set(key, row);
    queue.push(row);
    if (queue.length >= 40) flush();
    return row;
  }

  function get(state, id) {
    return mem.get(keyOf(state, id)) || null;
  }

  function count(state) {
    const run = String((state && state.run) || 'run') + '|';
    let n = 0;
    mem.forEach((v, k) => { if (k.indexOf(run) === 0) n++; });
    return n;
  }

  function query(state, opts) {
    opts = opts || {};
    const run = String((state && state.run) || 'run') + '|';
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
    const run = String((state && state.run) || 'run');
    return open().then(db => new Promise((resolve) => {
      if (!db) { resolve(count(state)); return; }
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          (req.result || []).forEach(row => {
            if (row && row.run === run && row.id) mem.set(row.key || (run + '|' + row.id), row);
          });
          resolve(count(state));
        };
        req.onerror = () => resolve(count(state));
      } catch (e) { resolve(count(state)); }
    })).catch(() => count(state));
  }

  // Сырые строки по возрастанию времени — для перестройки индекса.
  function rows(state, limit) {
    const run = String((state && state.run) || 'run') + '|';
    const out = [];
    mem.forEach((v, k) => { if (k.indexOf(run) === 0) out.push(v); });
    out.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    return out.slice(0, Math.max(1, Math.min(200000, limit || 100000)));
  }

  function reset(state) {
    const run = String((state && state.run) || 'run') + '|';
    Array.from(mem.keys()).forEach(k => { if (k.indexOf(run) === 0) mem.delete(k); });
    queue = [];
    open().then(db => {
      if (!db) return;
      try {
        const tx = db.transaction(STORE, 'readwrite');
        const os = tx.objectStore(STORE);
        const req = os.getAllKeys();
        req.onsuccess = () => {
          (req.result || []).forEach(k => { if (String(k).indexOf(run) === 0) os.delete(k); });
        };
      } catch (e) { /* архив — дополнение, не библиотека */ }
    }).catch(() => { });
  }

  function stats(state) {
    return { v: VERSION, count: count(state), memory: mem.size, mode: typeof indexedDB === 'undefined' ? 'memory' : 'indexedDB' };
  }

  return { VERSION: VERSION, append: append, get: get, count: count, query: query, rows: rows, load: load, reset: reset, stats: stats };
})();
