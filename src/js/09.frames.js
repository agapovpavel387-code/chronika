/* 09. КАДРЫ: отдельное хранилище вместо data:URL в состоянии.
   Проблема (REPAIR P1-3): в веб-версии кадр приходит из Pollinations как
   data:URL на 100–300 КБ и ложится прямо в state.log. Двести ходов с кадрами
   переполняют localStorage, и сохранение мира падает.

   Решение: кадр сжимается до превью 480×270 JPEG q0.6 и кладётся в отдельный
   ключ localStorage `chronica.frame.<id>`; в состоянии остаётся короткая
   ссылка `frame:<id>`. Ключи ограничены (MAX), старые вытесняются. Старые
   сохранения с data:URL мигрируются при загрузке (FRAMES.migrate).

   Модуль не зависит от DB: состояние передаётся аргументом. Если
   localStorage/Canvas недоступны (file://, тесты, приватный режим), кадр
   остаётся data:URL — игра работает как раньше. */
const FRAMES = (() => {
  const PREFIX = 'chronica.frame.';
  const INDEX_KEY = 'chronica.frames.v1';
  const MAX = 80;            // ключей на браузер; ~1,5–2 МБ при q0.6
  const W = 480;
  const H = 270;
  const Q = 0.6;
  const REF = 'frame:';

  let compressor = null;     // тесты подменяют сжатие, чтобы не нужен был Canvas
  let mem = null;            // кэш индекса: [{id, at, size}]

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); return true; } catch (e) { return false; }
  }

  function readIndex() {
    if (mem) return mem;
    try {
      const raw = safeGet(INDEX_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      mem = Array.isArray(arr) ? arr.filter(e => e && typeof e.id === 'string') : [];
    } catch (e) { mem = []; }
    return mem;
  }
  function writeIndex(list) {
    mem = list;
    return safeSet(INDEX_KEY, JSON.stringify(list));
  }

  function isDataURL(s) { return typeof s === 'string' && /^data:image\//i.test(s); }
  function isRef(s) { return typeof s === 'string' && s.indexOf(REF) === 0; }
  function idOf(ref) { return isRef(ref) ? ref.slice(REF.length) : ''; }
  function refOf(id) { return REF + id; }

  // Возвращает готовый src для <img>: data:URL, http(s) или распакованный кадр.
  function read(ref) {
    if (!isRef(ref)) return null;
    return safeGet(PREFIX + idOf(ref));
  }

  function nextId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // Сжатие до превью. Без DOM (тесты, file://) возвращаем исходник.
  function compressToPreview(dataUrl) {
    if (compressor) return Promise.resolve(compressor(dataUrl));
    return new Promise(resolve => {
      if (typeof document === 'undefined' || typeof Image === 'undefined') return resolve(dataUrl);
      let img;
      try { img = new Image(); } catch (e) { return resolve(dataUrl); }
      img.onload = () => {
        try {
          const ratio = Math.min(1, W / img.width, H / img.height);
          const cw = Math.max(1, Math.round(img.width * ratio));
          const ch = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = cw; canvas.height = ch;
          canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
          resolve(canvas.toDataURL('image/jpeg', Q));
        } catch (e) { resolve(dataUrl); }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function clearEntryImages(state, ref) {
    const lists = [state.log, state.archive];
    (state.snapshots || []).forEach(s => {
      const d = s && s.data;
      if (d) lists.push(d.log, d.archive);
    });
    lists.forEach(list => {
      (list || []).forEach(e => { if (e && e.image === ref) e.image = null; });
    });
  }

  function evictIfNeeded(state) {
    const list = readIndex();
    if (list.length <= MAX) return 0;
    const drop = list.splice(0, list.length - MAX);
    drop.forEach(e => {
      safeRemove(PREFIX + e.id);
      if (state) clearEntryImages(state, refOf(e.id));
    });
    writeIndex(list);
    return drop.length;
  }

  // data:URL → frame:<id>. Возвращает ссылку; при невозможности — исходник.
  async function capture(dataUrl) {
    if (!isDataURL(dataUrl)) return dataUrl;
    // Уже превью (08.web.js сжимает до 480×270 q0.6) — не жмём второй раз.
    const preview = dataUrl.length <= 90000 ? dataUrl : await compressToPreview(dataUrl);
    const id = nextId();
    if (!safeSet(PREFIX + id, preview)) return dataUrl;
    const list = readIndex().slice();
    list.push({ id: id, at: Date.now(), size: preview.length });
    if (!writeIndex(list)) { safeRemove(PREFIX + id); return dataUrl; }
    evictIfNeeded(null);
    return refOf(id);
  }

  // Миграция старых сохранений: data:URL в логе/архиве → отдельные ключи.
  // Из снимков кадры убираем совсем: снимок — точка возврата, кадры не нужны,
  // а дублировать их по двенадцать раз дорого.
  async function migrate(state) {
    if (!state) return 0;
    let changed = 0;
    const lists = [state.log, state.archive];
    for (const list of lists) {
      for (const e of list || []) {
        if (!e || !isDataURL(e.image)) continue;
        const ref = await capture(e.image);
        if (isRef(ref)) { e.image = ref; changed++; }
        else if (String(e.image).length > 200000) { e.image = null; changed++; }
      }
    }
    (state.snapshots || []).forEach(s => {
      const d = s && s.data;
      if (!d) return;
      [d.log, d.archive].forEach(list => {
        (list || []).forEach(e => {
          if (e && isDataURL(e.image)) { e.image = null; changed++; }
        });
      });
    });
    evictIfNeeded(state);
    return changed;
  }

  // Аварийное освобождение места: сбрасываем половину старых кадров.
  function trimForQuota(state) {
    const list = readIndex();
    if (!list.length) return 0;
    const n = Math.max(1, Math.ceil(list.length / 2));
    const drop = list.splice(0, n);
    drop.forEach(e => {
      safeRemove(PREFIX + e.id);
      if (state) clearEntryImages(state, refOf(e.id));
    });
    writeIndex(list);
    return drop.length;
  }

  function stats() {
    const list = readIndex();
    return { count: list.length, bytes: list.reduce((n, e) => n + (e.size || 0), 0), max: MAX };
  }

  function setCompressor(fn) { compressor = typeof fn === 'function' ? fn : null; }

  return {
    isDataURL, isRef, refOf, read, capture, migrate, trimForQuota, stats, setCompressor,
    PREFIX, INDEX_KEY, MAX
  };
})();

if (typeof window !== 'undefined') window.FRAMES = FRAMES;
