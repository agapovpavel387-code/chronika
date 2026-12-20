/* ============================================================
   02. БАЗА СОСТОЯНИЯ И ХРАНИЛИЩЕ ПРОХОЖДЕНИЙ
   Несколько миров (прохождений) в localStorage + состояние активного.
   Схема состояния с версией, снимки, экспорт/импорт, валидатор.

   Ключи localStorage (docs/SCENARIO.md §5):
     chronica.worlds.v1              — {v:1, active:'w-…', list:[{id,wv,title,createdAt,updatedAt}]}
     chronica.world.<id>.v1          — {scenario, world, state}
     chronica107.v1                  — старое одиночное сохранение; только читаем
                                       (при миграции остаётся резервной копией, не удаляем)

   v2: у записей появились id и поля хода; старые ходы не выбрасываются,
   а сжимаются в архив; при загрузке старых сохранений идёт миграция;
   есть валидатор целостности.

   i18n (docs/I18N.md §4): state.lang — язык прохождения; fresh() ставит
   I18N.lang(), миграция старых сейвов — 'ru', save() пишет I18N.lang().
   Предметы инвентаря имеют стабильный id, а name/note нового сейва берутся
   из словаря db.inv.<id>.name/.note на языке игры (RU-строки — прежние).
   ============================================================ */
I18N.add({
  en: {
    'db.inv.phone.name': 'Phone',
    'db.inv.phone.note': '12%, no signal',
    'db.inv.lighter.name': 'Lighter',
    'db.inv.lighter.note': 'a third of gas left',
    'db.inv.wipes.name': 'Wet wipes',
    'db.inv.wipes.note': 'almost full',
    'db.inv.jacket.name': 'Windbreaker',
    'db.inv.jacket.note': 'thin, clean',
    'db.err.quota': 'storage is full',
    'db.err.write': 'could not write to storage',
    'db.err.save': 'Could not save: {err}',
    'db.err.create': 'Could not create the world: {err}',
    'db.err.unknown': 'error',
    'db.err.foreignWorld': 'This save belongs to another world: there is no place “{place}” here.',
    'db.err.foreignFile': 'This file is not from this game or is from a newer version.',
    'db.err.noHero': 'The file has no hero state.',
    'db.err.createWorld': 'could not create the world',
    'db.hero.you': 'You',
    'db.hero.origin': 'Voronezh',
    'db.snapshot.day': 'Day {n}'
  },
  ru: {
    'db.inv.phone.name': 'Телефон',
    'db.inv.phone.note': '12 %, сети нет',
    'db.inv.lighter.name': 'Зажигалка',
    'db.inv.lighter.note': 'газа на треть',
    'db.inv.wipes.name': 'Влажные салфетки',
    'db.inv.wipes.note': 'почти полная',
    'db.inv.jacket.name': 'Ветровка',
    'db.inv.jacket.note': 'тонкая, чистая',
    'db.err.quota': 'хранилище переполнено',
    'db.err.write': 'не удалось записать в хранилище',
    'db.err.save': 'Не удалось сохранить: {err}',
    'db.err.create': 'Не удалось создать мир: {err}',
    'db.err.unknown': 'ошибка',
    'db.err.foreignWorld': 'Состояние из другого мира: места «{place}» здесь нет.',
    'db.err.foreignFile': 'Файл не от этой игры или из будущей версии.',
    'db.err.noHero': 'В файле нет состояния героя.',
    'db.err.createWorld': 'не удалось создать мир',
    'db.hero.you': 'Вы',
    'db.hero.origin': 'Воронеж',
    'db.snapshot.day': 'День {n}'
  }
});

const DB = (() => {
  const LEGACY_KEY = 'chronica107.v1';
  const WORLDS_KEY = 'chronica.worlds.v1';
  const WORLD_PREFIX = 'chronica.world.';
  const WORLD_SUFFIX = '.v1';
  const SCHEMA = 3;
  const LOG_CAP = 400;
  const ARCHIVE_CAP = 2500;
  const WORLD_LIMIT = 8;
  const DEFAULT_WORLD_ID = 'w-default';
  const LEGACY_WORLD_ID = 'w-legacy';

  let state = null;       // состояние активного прохождения
  let activeId = null;    // id активного прохождения

  function defaultsNeeds() {
    return { hunger: 62, thirst: 48, fatigue: 34, health: 92, warmth: 44, mood: 46 };
  }

  // Идентификатор прохождения: разные миры не должны ссылаться друг на друга.
  function newRun() {
    return 'r' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function worldKey(id) { return WORLD_PREFIX + id + WORLD_SUFFIX; }

  /* Стартовые вещи: id стабилен, name/note — на языке игры (docs §4). */
  function standardInventory() {
    return [
      { id: 'phone', name: I18N.t('db.inv.phone.name'), qty: 1, note: I18N.t('db.inv.phone.note') },
      { id: 'lighter', name: I18N.t('db.inv.lighter.name'), qty: 1, note: I18N.t('db.inv.lighter.note') },
      { id: 'wipes', name: I18N.t('db.inv.wipes.name'), qty: 1, note: I18N.t('db.inv.wipes.note') },
      { id: 'jacket', name: I18N.t('db.inv.jacket.name'), qty: 1, note: I18N.t('db.inv.jacket.note') }
    ];
  }

  function startInv(src) {
    if (src == null) return standardInventory();
    return JSON.parse(JSON.stringify(src));
  }

  /* Условия старта приходят из мира (docs §3: строки на языке мира).
     Для канона, который ещё не разведён на _en/_ru, страхуемся переводом
     известных стартовых состояний на язык игры; старые сейвы не трогаем. */
  const COND_LANG = {
    en: { 'озяб': 'chilled' },
    ru: { 'chilled': 'озяб' }
  };

  function localizeCondition(c) {
    const map = COND_LANG[I18N.lang()];
    return (map && map[c]) || c;
  }

  /* ---------- новое состояние из стартовых значений мира ---------- */
  // src необязателен: {start, prices, npcs}. Без него читаем активные DATA
  // (то есть таблицы мира, уже применённого через DATA.applyWorld).
  function fresh(src) {
    const start = (src && src.start) || DATA.start || {};
    const prices = (src && src.prices) || DATA.prices || {};
    const conditions = (Array.isArray(start.conditions) ? start.conditions.filter(c => typeof c === 'string') : []).map(localizeCondition);
    const money = Math.max(0, num(start.money, 0));
    const abs = (start.abs && typeof start.abs === 'object') ? Object.assign({}, start.abs) : {};
    const s = {
      v: SCHEMA,
      schema: SCHEMA,
      wv: DATA.worldVersion,
      worldName: '',
      placeName: '',
      lang: I18N.lang(),
      seed: 10715,
      startedAt: Date.now(),
      run: newRun(),
      clock: { day: start.day, hour: start.hour, minute: start.minute },
      abs: abs,
      place: start.place,
      hero: {
        name: I18N.t('db.hero.you'),
        age: 23,
        origin: I18N.t('db.hero.origin'),
        needs: { hunger: 62, thirst: 48, fatigue: 34, health: 92, warmth: 44, mood: 46 },
        skills: { language: 0, strength: 2, endurance: 2, craft: 3, literacy: 5, trade: 1, social: 2, stealth: 2, combat: 1 },
        money: { deniers: money },
        inv: startInv(start.inv),
        wounds: [],
        conditions: conditions.slice(),
        repute: { wharf: 0, watch: -10, street: 0 }
      },
      people: {},
      log: [],
      archive: [],
      seq: 0,
      world: {
        weather: 'cloud',
        temp: 12,
        prices: Object.assign({}, prices),
        news: [],
        flags: {},
        marketDay: false
      },
      business: null,
      realm: null,
      dead: false,
      knowledge: { words: [], facts: [], rumors: [] },
      mem: { lastPersist: 0, violations: [] },
      ui: { mode: 'auto', tab: 'chronicle', frames: true },
      snapshots: []
    };
    // T1.1/T1.4: у нового мира сразу есть sim-время и seed-потоки.
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.ensure === 'function') SIM.ensure(s);
    // A1/A2: новый мир сразу получает Kernel и детерминированные партии
    // стартового инвентаря. Это миграция genesis, а не игровая операция.
    if (typeof KERNEL !== 'undefined' && KERNEL) {
      KERNEL.ensureState(s);
      KERNEL.migrateState(s, { targetVersion: SCHEMA, projection: true });
    }
    return s;
  }

  function initPeople(s, npcs) {
    const table = npcs || DATA.npcs || {};
    Object.keys(table).forEach(id => {
      const n = table[id];
      s.people[id] = {
        id, name: n.name, role: n.role, attitude: n.attitude,
        knows: n.knows.slice(), wants: n.wants.slice(),
        place: n.place, met: false, memory: []
      };
    });
  }

  /* ---------- нормализация и миграция ---------- */
  function num(v, fallback) {
    const n = Number(v);
    return isFinite(n) ? n : fallback;
  }

  function normalize(s) {
    if (!s || typeof s !== 'object') return null;
    if (!s.v) s.v = SCHEMA;
    // Версию не поднимаем здесь: старые миры должны пройти DB.migrate,
    // а не получить v3 с пустым Kernel при простой нормализации.
    s.wv = s.wv || DATA.worldVersion;
    // Сейвы до i18n языка не знают: по контракту (§4) они русские.
    if (s.lang !== 'en' && s.lang !== 'ru') s.lang = 'ru';
    if (!s.run) s.run = newRun();   // старое сохранение получает своё прохождение

    s.clock = s.clock || {};
    s.clock.day = Math.max(1, num(s.clock.day, 1));
    s.clock.hour = Math.min(23, Math.max(0, num(s.clock.hour, 8)));
    s.clock.minute = Math.min(59, Math.max(0, num(s.clock.minute, 20)));
    // T1.4: старый сейв получает sim из своих часов; новый — сверяет часы с T.
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.ensure === 'function') SIM.ensure(s);
    // Phase 2: старый сейв без населения получит его на первом шаге; сейв с
    // устаревшей схемой агентов пересобирает реестр, но не ломает город.
    if (typeof AGENTS !== 'undefined' && AGENTS && typeof AGENTS.ensure === 'function') AGENTS.ensure(s, 600);
    s.abs = s.abs || Object.assign({}, DATA.start && DATA.start.abs);

    s.hero = s.hero || {};
    const h = s.hero;
    const needs = defaultsNeeds();
    Object.keys(needs).forEach(k => { h.needs = h.needs || {}; h.needs[k] = Math.min(100, Math.max(0, num(h.needs[k], needs[k]))); });
    h.skills = h.skills || {};
    Object.keys(fresh().hero.skills).forEach(k => { h.skills[k] = num(h.skills[k], fresh().hero.skills[k]); });
    h.money = h.money || { deniers: 0 };
    h.money.deniers = Math.max(0, num(h.money.deniers, 0));
    if (!(typeof KERNEL !== 'undefined' && KERNEL && KERNEL.isProjectionInstalled(s))) {
      h.inv = Array.isArray(h.inv) ? h.inv.filter(i => i && (i.name || i.id)) : [];
    }
    h.wounds = Array.isArray(h.wounds) ? h.wounds : [];
    h.conditions = Array.isArray(h.conditions) ? h.conditions : [];
    h.repute = h.repute || { wharf: 0, watch: -10, street: 0 };
    if (h.repute.wharf == null) h.repute.wharf = 0;
    if (h.name == null) h.name = (I18N.dict[s.lang] && I18N.dict[s.lang]['db.hero.you']) || 'Вы';
    if (h.age == null) h.age = 23;

    if (!s.place || !DATA.places[s.place]) s.place = DATA.start.place;
    // P2-1: серверный брифинг не знает таблиц сгенерированного мира —
    // несём названия в самом состоянии.
    s.placeName = (DATA.places[s.place] && DATA.places[s.place].name) ||
      (typeof s.placeName === 'string' && s.placeName) || String(s.place || '');
    s.worldName = typeof s.worldName === 'string' ? s.worldName : '';

    if (!s.people || typeof s.people !== 'object') s.people = {};
    Object.keys(DATA.npcs).forEach(id => {
      if (!s.people[id]) {
        const n = DATA.npcs[id];
        s.people[id] = { id, name: n.name, role: n.role, attitude: n.attitude, knows: n.knows.slice(), wants: n.wants.slice(), place: n.place, met: false, knownName: false, talkCount: 0, lastTalk: '', memory: [] };
      } else {
        const p = s.people[id];
        p.memory = Array.isArray(p.memory) ? p.memory : [];
        p.knows = Array.isArray(p.knows) ? p.knows : [];
        p.wants = Array.isArray(p.wants) ? p.wants : [];
        p.attitude = num(p.attitude, 0);
        p.place = p.place || DATA.npcs[id].place;
        // старые сохранения: если человек уже был знаком, имя считаем известным
        p.knownName = p.knownName === undefined ? !!p.met : !!p.knownName;
        p.talkCount = num(p.talkCount, 0);
        p.lastTalk = String(p.lastTalk || '');
      }
    });

    s.log = Array.isArray(s.log) ? s.log : [];
    s.archive = Array.isArray(s.archive) ? s.archive : [];
    let seq = num(s.seq, 0);
    s.log.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      e.paras = Array.isArray(e.paras) ? e.paras.map(p => typeof p === 'string' ? p : String((p && (p.text || p.t)) || '')) : [];
      e.breakdown = Array.isArray(e.breakdown) ? e.breakdown.map(p => String(p == null ? '' : p)) : [];
      // Импортируемое сохранение не доверенное: source/kind — только из белого списка,
      // иначе они попадают в HTML-атрибуты хроники (см. 06.ui.js, renderEntry).
      e.source = (e.source === 'model' || e.source === 'engine') ? e.source : '';
      e.kind = String(e.kind || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
      e.day = num(e.day, s.clock.day);
      e.hour = num(e.hour, 0);
      e.minute = num(e.minute, 0);
      if (!e.id) { seq++; e.id = 'd' + e.day + '-' + seq; }
      else {
        const m = /-(\d+)$/.exec(String(e.id));
        if (m) seq = Math.max(seq, parseInt(m[1], 10) || 0);
      }
    });
    s.seq = seq;
    s.turn = num(s.turn, 0);

    s.world = s.world || {};
    s.world.prices = Object.assign({}, DATA.prices, s.world.prices || {});
    s.world.news = Array.isArray(s.world.news) ? s.world.news : [];
    s.world.flags = (s.world.flags && typeof s.world.flags === 'object') ? s.world.flags : {};
    s.world.weather = s.world.weather || 'sun';
    s.world.temp = num(s.world.temp, 31);

    s.knowledge = s.knowledge || {};
    ['words', 'facts', 'rumors'].forEach(k => {
      s.knowledge[k] = Array.isArray(s.knowledge[k]) ? s.knowledge[k].filter(x => typeof x === 'string') : [];
    });

    s.business = s.business || null;
    s.realm = s.realm || null;
    s.dead = !!s.dead;
    s.mem = (s.mem && typeof s.mem === 'object') ? s.mem : { lastPersist: 0, violations: [] };
    s.mem.violations = Array.isArray(s.mem.violations) ? s.mem.violations : [];
    s.ui = s.ui || { mode: 'auto', tab: 'chronicle', frames: true };
    if (s.ui.frames !== true && s.ui.frames !== false) s.ui.frames = true;
    s.snapshots = Array.isArray(s.snapshots) ? s.snapshots : [];
    return s;
  }

  function finishKernel(st) {
    if (typeof KERNEL !== 'undefined' && KERNEL && st && st.kernel && st.kernel.migration) {
      st.kernel.projection = true;
      KERNEL.installProjection(st);
    }
    return st;
  }

  function migrate(parsed) {
    if (!parsed || typeof parsed !== 'object') return null;
    const v = num(parsed.v, 1);
    if (v > SCHEMA) return null;             // сохранение из будущего — не трогаем
    if (v < 1) return null;
    let st = normalize(clone(parsed));        // v1 → v2: id, архив, mem
    if (typeof KERNEL !== 'undefined' && KERNEL) {
      const res = KERNEL.migrateState(st, { targetVersion: SCHEMA });
      if (!res.ok) return null;
      st = res.state;
    }
    return finishKernel(normalize(st));
  }

  // Публичная миграция не меняет исходное состояние: диагностика и загрузка
  // получают новый объект, а при ошибке старый остаётся доступным.
  function migrateState(source, targetVersion) {
    const copy = clone(source);
    const v = num(copy && copy.v, 1);
    const target = targetVersion == null ? SCHEMA : Number(targetVersion);
    if (!copy || v > SCHEMA || v < 1) {
      return { ok: false, code: 'E_MIGRATION', error: 'версия сохранения несовместима: ' + v };
    }
    if (!isFinite(target) || target < 1 || target > SCHEMA) {
      return { ok: false, code: 'E_MIGRATION', error: 'неподдерживаемая целевая версия: ' + targetVersion };
    }
    let st = normalize(copy);
    if (typeof KERNEL !== 'undefined' && KERNEL) {
      const res = KERNEL.migrateState(st, { targetVersion: SCHEMA });
      if (!res.ok) return res;
      st = res.state;
    }
    st = normalize(st);
    if (typeof KERNEL !== 'undefined' && KERNEL && st.kernel && st.kernel.migration) {
      st.kernel.projection = true;
      KERNEL.installProjection(st);
    }
    const report = validate(st);
    return { ok: report.ok, state: st, report: report, issues: report.issues };
  }

  /* ---------- хранилище: аккуратные чтение/запись ---------- */
  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function storeError(e) {
    const name = e && e.name ? String(e.name) : '';
    if (/quota|storage/i.test(name) || /quota|storage/i.test(String(e && e.message || ''))) return I18N.t('db.err.quota');
    return I18N.t('db.err.write');
  }

  // setItem не удаляет старое значение перед записью: при квоте прежнее
  // сохранение остаётся на месте (браузер пишет атомарно).
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); return { ok: true }; }
    catch (e) { return { ok: false, error: storeError(e) }; }
  }

  function safeRemove(key) {
    try { localStorage.removeItem(key); return { ok: true }; }
    catch (e) { return { ok: false, error: storeError(e) }; }
  }

  function clone(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }

  function normalizeIndex(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const list = [];
    (Array.isArray(raw.list) ? raw.list : []).forEach(e => {
      if (!e || typeof e !== 'object') return;
      if (typeof e.id !== 'string' || !e.id) return;
      list.push({
        id: e.id,
        wv: typeof e.wv === 'string' ? e.wv : '',
        title: typeof e.title === 'string' ? e.title : '',
        createdAt: num(e.createdAt, 0),
        updatedAt: num(e.updatedAt, 0)
      });
    });
    const active = typeof raw.active === 'string' && list.some(e => e.id === raw.active) ? raw.active : null;
    return { v: 1, active: active, list: list };
  }

  // null — ключа нет или он битый (тогда допустима миграция старого мира).
  function readIndexRaw() {
    const raw = safeGet(WORLDS_KEY);
    if (!raw) return null;
    try { return normalizeIndex(JSON.parse(raw)); } catch (e) { return null; }
  }

  function readIndex() {
    return readIndexRaw() || { v: 1, active: null, list: [] };
  }

  function readWorld(id) {
    const raw = safeGet(worldKey(id));
    if (!raw) return null;
    try {
      const rec = JSON.parse(raw);
      if (!rec || typeof rec !== 'object' || !rec.world || typeof rec.world !== 'object') return null;
      if (rec.state != null && typeof rec.state !== 'object') rec.state = null;
      return rec;
    } catch (e) { return null; }
  }

  function writeIndex(idx) {
    return safeSet(WORLDS_KEY, JSON.stringify(idx));
  }

  function writeRecord(id, rec) {
    return safeSet(worldKey(id), JSON.stringify(rec));
  }

  function touchEntry(idx, id, stamp) {
    const entry = idx.list.find(e => e.id === id);
    if (entry) entry.updatedAt = stamp;
    return entry;
  }

  function warnStorage(text) {
    try {
      if (typeof window !== 'undefined' && window.UI && typeof window.UI.toast === 'function') {
        window.UI.toast(text, 'warn');
      }
    } catch (e) { /* интерфейса может не быть (тесты, первый запуск) */ }
  }

  /* ---------- мир, созданный из данных (без обращения к DATA) ---------- */
  function makeState(world) {
    const d = world.data || {};
    const st = fresh({ start: d.start, prices: d.prices, npcs: d.npcs });
    st.wv = String(world.wv);
    st.placeName = (DATA.places[st.place] && DATA.places[st.place].name) || st.place || '';
    initPeople(st, d.npcs);
    return st;
  }

  function uniqueWorldId(idx) {
    let id;
    let guard = 0;
    do {
      id = 'w-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
      guard++;
    } while (guard < 20 && (idx.list.some(e => e.id === id) || !!safeGet(worldKey(id))));
    return id;
  }

  function createWorldInternal(world, opts, forcedId) {
    opts = opts || {};
    const idx = readIndex();
    if (idx.list.length >= WORLD_LIMIT) return { ok: false, error: 'много прохождений' };

    const chk = DATA.checkWorld(world);
    if (!chk.ok) return { ok: false, error: 'мир не прошёл проверку', issues: chk.issues.slice() };

    const id = forcedId || uniqueWorldId(idx);
    const wv = String(world.wv);
    const title = (typeof world.title === 'string' && world.title.trim()) ? world.title.trim() : 'Прохождение';
    let st;
    try { st = makeState(world); }
    catch (e) { return { ok: false, error: 'не удалось создать состояние: ' + e.message }; }

    const rec = {
      scenario: world.scenario == null ? null : clone(world.scenario),
      world: clone(world),
      state: st
    };
    const wres = writeRecord(id, rec);
    if (!wres.ok) return { ok: false, error: wres.error };

    const oldIdx = { v: 1, active: idx.active, list: idx.list.map(e => Object.assign({}, e)) };
    const now = Date.now();
    const entry = { id, wv, title, createdAt: now, updatedAt: now };
    const at = idx.list.findIndex(e => e.id === id);
    const list = idx.list.map(e => Object.assign({}, e));
    if (at >= 0) { entry.createdAt = list[at].createdAt || now; list[at] = entry; }
    else list.push(entry);
    const next = { v: 1, active: opts.activate === false ? idx.active : id, list };
    const ires = writeIndex(next);
    if (!ires.ok) {
      safeRemove(worldKey(id));
      return { ok: false, error: ires.error };
    }

    if (opts.activate !== false) {
      const applied = DATA.applyWorld(world);
      if (!applied.ok) {
        // Мир прошёл проверку, но применить не удалось: возвращаем индекс как был.
        writeIndex(oldIdx);
        if (at < 0) safeRemove(worldKey(id));
        return { ok: false, error: 'мир не применился', issues: applied.issues };
      }
      st.worldName = title;
      state = st;
      activeId = id;
    }
    return { ok: true, id };
  }

  /* ---------- boot: индекс миров или старый ключ ---------- */
  function boot() {
    state = null;
    activeId = null;

    const idx = readIndexRaw();
    if (idx) {
      if (!idx.list.length) return null;   // мир был удалён — стартовый экран, не мигрируем старьё
      const order = [];
      if (idx.active) order.push(idx.active);
      idx.list.forEach(e => { if (order.indexOf(e.id) < 0) order.push(e.id); });
      for (let i = 0; i < order.length; i++) {
        const st = activateWorld(order[i]);
        if (st) {
          // Язык прохождения — часть сохранения: старый сейв открывается по-русски.
          if (st.lang) I18N.setLang(st.lang);
          // Архив событий живёт отдельно от сейва; при возврате в мир
          // подтягиваем его из IndexedDB, не раздувая state.
          if (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.load === 'function') {
            try { ARCHIVE.load(st).catch(function () { }); } catch (err) { /* архив не блокирует вход */ }
          }
          return st;
        }
      }
      // Все записи битые: список пуст, игра без мира (старый ключ не трогаем).
      writeIndex({ v: 1, active: null, list: [] });
      return null;
    }

    // Старое одиночное сохранение: миграция в w-legacy с каноническим миром.
    const raw = safeGet(LEGACY_KEY);
    if (!raw) return null;
    let legacy = null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const v = num(parsed.v, 1);
        if (v >= 1 && v <= SCHEMA) {
          // Язык старого сейва: до i18n поля lang не было — значит русский (§1).
          // Переключаемся до сборки мира, чтобы снапшот и таблицы DATA были
          // на языке сейва, а не на языке интерфейса по умолчанию.
          const savedLang = (parsed.lang === 'en' || parsed.lang === 'ru') ? parsed.lang : 'ru';
          I18N.setLang(savedLang);
          const world = DATA.defaultWorld();
          const applied = DATA.applyWorld(world);
          if (applied.ok) {
            legacy = migrate(parsed);
            if (legacy) {
              legacy.wv = world.wv;
              legacy = normalize(legacy);
              legacy.lang = legacy.lang || savedLang;
              const rec = { scenario: null, world: world, state: legacy };
              const wres = writeRecord(LEGACY_WORLD_ID, rec);
              if (wres.ok) {
                const now = Date.now();
                const entry = { id: LEGACY_WORLD_ID, wv: world.wv, title: world.title, createdAt: now, updatedAt: now };
                const ires = writeIndex({ v: 1, active: LEGACY_WORLD_ID, list: [entry] });
                if (ires.ok) {
                  state = legacy;
                  activeId = LEGACY_WORLD_ID;
                  save();
                  return state;
                }
              }
            }
          }
        }
      }
    } catch (e) { /* старое сохранение битое — не трогаем, мира нет */ }
    // Откатываем DATA к канону, если что-то применили по пути.
    DATA.applyWorld(DATA.defaultWorld());
    return null;
  }

  function save() {
    if (!state || !activeId) return { ok: false, error: 'нет мира' };
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.ensure === 'function') SIM.ensure(state);
    state.wv = DATA.worldVersion || state.wv;
    // Сервер строит брифинг по языку прохождения (docs §4, §6).
    state.lang = I18N.lang();
    state.placeName = (DATA.places[state.place] && DATA.places[state.place].name) ||
      state.placeName || state.place;
    const idx = readIndex();
    const curEntry = idx.list.find(e => e.id === activeId);
    if (curEntry && curEntry.title) state.worldName = curEntry.title;
    const rec = readWorld(activeId) || {
      scenario: null,
      world: DATA.worldSnapshot(),
      state: null
    };
    rec.state = state;
    let wres = writeRecord(activeId, rec);
    if (!wres.ok && typeof FRAMES !== 'undefined' && FRAMES.trimForQuota) {
      // P1-3: состояние не влезло — освобождаем кадры и пробуем ещё раз.
      if (FRAMES.trimForQuota(state)) wres = writeRecord(activeId, rec);
    }
    if (!wres.ok) {
      warnStorage(I18N.t('db.err.save', { err: wres.error }));
      return { ok: false, error: wres.error };
    }
    touchEntry(idx, activeId, Date.now());
    idx.active = activeId;
    const ires = writeIndex(idx);
    if (!ires.ok) return { ok: false, error: ires.error };
    return { ok: true };
  }

  /* ---------- reset: новое состояние активного мира ---------- */
  function reset() {
    if (!state || !activeId) {
      const idx = readIndex();
      if (idx.list.length) {
        const id = (idx.active && idx.list.some(e => e.id === idx.active)) ? idx.active : idx.list[0].id;
        activateWorld(id);
      }
    }
    if (!state || !activeId) {
      // Мира нет — §5: создаём канонический w-default.
      const res = createWorldInternal(DATA.defaultWorld(), { activate: true }, DEFAULT_WORLD_ID);
      if (!res.ok) {
        warnStorage(I18N.t('db.err.create', { err: res.error || I18N.t('db.err.unknown') }));
        return null;
      }
    }
    if (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.reset === 'function') ARCHIVE.reset(state);
    state = fresh();
    initPeople(state);
    save();
    return state;
  }

  /* ---------- запись хода ---------- */
  function nextId(day) {
    state.seq = (state.seq || 0) + 1;
    return 'd' + (day || state.clock.day) + '-' + state.seq;
  }

  // Кладёт запись в лог. Старое не выбрасывается: уходит в архив сжатым.
  function pushEntry(e) {
    const st = state;
    if (!st) return null;
    e.day = e.day || st.clock.day;
    e.hour = e.hour == null ? st.clock.hour : e.hour;
    e.minute = e.minute == null ? st.clock.minute : e.minute;
    if (!e.id) e.id = nextId(e.day);
    st.log.push(e);
    while (st.log.length > LOG_CAP) {
      const old = st.log.shift();
      st.archive.push({
        id: old.id,
        day: old.day,
        hour: old.hour,
        minute: old.minute,
        kind: old.kind || '',
        source: old.source || '',
        text: (old.paras || []).join(' ').replace(/\*([^*]+)\*/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 300)
      });
    }
    if (st.archive.length > ARCHIVE_CAP) st.archive.splice(0, st.archive.length - ARCHIVE_CAP);
    // T0.5: событие сразу попадает в каталог истории (если модуль загружен).
    // Индекс — не источник правды: сбой записи не мешает сохранению мира.
    if (typeof INDEX !== 'undefined' && INDEX && typeof INDEX.add === 'function') {
      try { INDEX.add(e, st).catch(function () { }); } catch (err) { /* каталог, не библиотека */ }
    }
    save();
    return e;
  }

  /* Снимок — точка возврата. Храним последние двенадцать. */
  function snapshot(label) {
    if (!state) return null;
    const copy = JSON.parse(JSON.stringify(state));
    copy.snapshots = [];
    state.snapshots.push({ label: label || I18N.t('db.snapshot.day', { n: state.clock.day }), at: Date.now(), data: copy });
    if (state.snapshots.length > 12) state.snapshots.shift();
    save();
  }

  function restore(index) {
    if (!state) return false;
    const s = state.snapshots[index];
    if (!s) return false;
    const keep = state.snapshots;
    state = migrate(JSON.parse(JSON.stringify(s.data))) || state;
    state.snapshots = keep;
    save();
    return true;
  }

  function exportJSON() {
    const copy = clone(state);
    if (!copy) return 'null';
    copy.snapshots = [];
    return JSON.stringify(copy, null, 2);
  }

  // Согласованный снимок прохождения: state и архив одного run.
  // Экспорт — обычный JSON (не сжатый), поэтому архив может быть большим.
  function exportBundle() {
    const raw = exportJSON();
    const st = raw === 'null' ? null : JSON.parse(raw);
    const archive = (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.rows === 'function' && state)
      ? ARCHIVE.rows(state) : [];
    return JSON.stringify({
      kind: 'chronika-bundle',
      v: 1,
      run: st ? st.run : '',
      exportedAt: Date.now(),
      state: st,
      archive: archive
    }, null, 2);
  }

  async function importBundle(text) {
    const bundle = JSON.parse(text);
    if (!bundle || bundle.kind !== 'chronika-bundle' || !bundle.state) {
      throw new Error(I18N.t('db.err.foreignFile'));
    }
    const run = String(bundle.run || bundle.state.run || '');
    if (bundle.run && bundle.state.run && String(bundle.run) !== String(bundle.state.run)) {
      throw new Error('bundle run mismatch');
    }
    if (!run) throw new Error('bundle run missing');
    // Staging: проверяем архив до того, как менять активный state.
    if (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.validateRows === 'function') {
      const vr = ARCHIVE.validateRows(bundle.archive || []);
      if (!vr.ok) throw new Error('bundle archive invalid: ' + vr.errors.join('; '));
    }
    bundle.state.run = run;
    const backupState = exportJSON();
    const backupArchive = (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.rows === 'function' && state)
      ? ARCHIVE.rows(state) : [];
    try {
      const st = importJSON(JSON.stringify(bundle.state));
      // importJSON нормализует state; run должен остаться из bundle.
      st.run = run;
      save();
      let archived = 0;
      if (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.importRows === 'function') {
        archived = await ARCHIVE.importRows(st, bundle.archive || [], { durable: true });
        if (ARCHIVE.health && (ARCHIVE.health(st).pending || ARCHIVE.health(st).errors)) {
          throw new Error('archive import not durable');
        }
        save();
      }
      return { ok: true, run: run, archive: archived, state: st };
    } catch (e) {
      // Откат обоих компонентов: state и архив снова принадлежат прошлому run.
      try {
        importJSON(backupState);
        if (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.importRows === 'function') {
          await ARCHIVE.importRows(state, backupArchive, { durable: false });
        }
        save();
      } catch (rollbackError) { /* сохраняем исходную ошибку */ }
      throw e;
    }
  }

  function importJSON(text) {
    const parsed = JSON.parse(text);
    // Состояние должно принадлежать миру, который открыт: иначе после
    // «восстановить с сервера» в мире сценария окажется место из канона.
    // Проверяем до normalize — он молча подставил бы DATA.start.place.
    if (typeof parsed.place === 'string' && parsed.place &&
        !(DATA.places && DATA.places[parsed.place])) {
      throw new Error(I18N.t('db.err.foreignWorld', { place: parsed.place }));
    }
    const migrated = migrate(parsed);
    if (!migrated) throw new Error(I18N.t('db.err.foreignFile'));
    if (!migrated.hero || !migrated.clock) throw new Error(I18N.t('db.err.noHero'));
    if (!activeId || !state) {
      // Состояние пришло раньше мира (например, с сервера) — заводим канон.
      const idx = readIndex();
      if (idx.list.length) {
        const id = (idx.active && idx.list.some(e => e.id === idx.active)) ? idx.active : idx.list[0].id;
        activateWorld(id);
      }
      if (!activeId || !state) {
        const res = createWorldInternal(DATA.defaultWorld(), { activate: true }, DEFAULT_WORLD_ID);
        if (!res.ok) throw new Error(res.error || I18N.t('db.err.createWorld'));
      }
    }
    state = normalize(migrated);
    state.wv = DATA.worldVersion || state.wv;
    // Импорт сохраняет язык файла (без lang — 'ru', см. normalize): смена языка
    // интерфейса не должна теряться на первом же save().
    if (state.lang) I18N.setLang(state.lang);
    save();
    return state;
  }

  /* ---------- проверка целостности ---------- */
  const KERNEL_COLLECTIONS = {
    itemLots: 'ItemLot',
    rights: 'Right',
    deals: 'Deal',
    contracts: 'Contract',
    obligations: 'Obligation',
    entities: 'EntityRecord',
    accounts: 'Account',
    households: 'Household',
    postings: 'Posting'
  };

  function kernelSubjectKnown(s, kind, id) {
    if (!id) return false;
    if (kind === 'person' && s.hero && (s.hero.id === id || id === 'hero')) return true;
    if (s.people && s.people[id]) return true;
    if (s.agents && s.agents.list && s.agents.list[id]) return true;
    if (s.kernel && s.kernel.entities && s.kernel.entities[id]) return true;
    if (s.kernel && s.kernel.households && s.kernel.households[id]) return true;
    return false;
  }

  function kernelCollection(k, key) {
    const v = k[key];
    if (v == null) return [];
    if (Array.isArray(v)) return v;
    if (typeof v === 'object') return Object.keys(v).map(id => v[id]);
    return [v];
  }

  function validateKernelContracts(s) {
    if (typeof KERNEL !== 'undefined' && KERNEL && typeof KERNEL.validateKernel === 'function') {
      return KERNEL.validateKernel(s);
    }
    const report = { schema: [], semantic: [], compatibility: [] };
    if (typeof KERNEL_VALIDATE === 'undefined' || !KERNEL_VALIDATE) {
      report.compatibility.push('контракты ядра не подключены');
      return report;
    }
    const k = s.kernel;
    if (k == null) {
      // До A1 ядро ещё не является частью сохранения. Это предупреждение,
      // а не ошибка: старые сейвы обязаны оставаться загружаемыми.
      report.compatibility.push('ядро не создано: сохранение использует старую модель инвентаря');
      return report;
    }
    if (typeof k !== 'object' || Array.isArray(k)) {
      report.schema.push('kernel: должен быть объектом');
      return report;
    }
    if (k.schema !== 1) report.compatibility.push('kernel.schema ' + k.schema + ' вместо 1');
    Object.keys(KERNEL_COLLECTIONS).forEach(key => {
      const def = KERNEL_COLLECTIONS[key];
      if (k[key] == null) return;
      const rows = kernelCollection(k, key);
      rows.forEach((row, i) => {
        const label = 'kernel.' + key + '[' + i + ']';
        let errs = [];
        try {
          errs = KERNEL_VALIDATE.def(def, row);
        } catch (e) {
          errs = [label + ': ' + e.message];
        }
        errs.forEach(msg => report.schema.push(msg.replace(/^\$/, label)));
      });
    });

    // Ссылочная целостность: субъекты и владельцы не должны быть выдуманы.
    kernelCollection(k, 'itemLots').forEach((lot, i) => {
      const label = 'kernel.itemLots[' + i + ']';
      if (lot && lot.holder && !kernelSubjectKnown(s, lot.holder.kind, lot.holder.id)) {
        report.semantic.push(label + ': неизвестный держатель ' + lot.holder.id);
      }
      if (lot && lot.title && Array.isArray(lot.title.claims)) {
        lot.title.claims.forEach((claim, j) => {
          if (claim && claim.subject && !kernelSubjectKnown(s, claim.subject.kind, claim.subject.id)) {
            report.semantic.push(label + '.title.claims[' + j + ']: неизвестный субъект ' + claim.subject.id);
          }
        });
      }
    });
    kernelCollection(k, 'rights').forEach((right, i) => {
      const label = 'kernel.rights[' + i + ']';
      if (right && right.subject && !kernelSubjectKnown(s, right.subject.kind, right.subject.id)) {
        report.semantic.push(label + ': неизвестный субъект ' + right.subject.id);
      }
    });
    kernelCollection(k, 'accounts').forEach((account, i) => {
      const label = 'kernel.accounts[' + i + ']';
      if (account && account.owner && !kernelSubjectKnown(s, account.owner.kind, account.owner.id)) {
        report.semantic.push(label + ': неизвестный владелец ' + account.owner.id);
      }
    });
    return report;
  }

  function validate(s) {
    s = s || state;
    const issues = [];
    const report = { schema: [], semantic: [], compatibility: [] };
    if (!s) return { ok: false, issues: ['нет состояния'], schema: [], semantic: [], compatibility: [] };
    const versionCompat = [];
    if (s.v > SCHEMA) issues.push('версия схемы ' + s.v + ' новее ' + SCHEMA);
    else if (s.v < SCHEMA) versionCompat.push('требуется миграция v' + s.v + ' → v' + SCHEMA);
    if (s.schema != null && Number(s.schema) > SCHEMA) issues.push('schema новее ' + SCHEMA);
    else if (s.schema != null && Number(s.schema) < SCHEMA) versionCompat.push('schema ' + s.schema + ' требует миграции');
    if (!s.clock || typeof s.clock.day !== 'number') issues.push('нет часов');
    if (!s.hero) issues.push('нет героя');
    else {
      const n = s.hero.needs || {};
      ['hunger', 'thirst', 'fatigue', 'health', 'warmth', 'mood'].forEach(k => {
        const v = n[k];
        if (typeof v !== 'number' || isNaN(v)) issues.push('нужда ' + k + ' — не число');
        else if (v < 0 || v > 100) issues.push('нужда ' + k + ' вне 0..100: ' + v);
      });
      if (!Array.isArray(s.hero.inv)) issues.push('инвентарь — не список');
      if (!Array.isArray(s.hero.wounds)) issues.push('раны — не список');
    }
    if (!s.people || typeof s.people !== 'object') issues.push('нет людей');
    if (!Array.isArray(s.log)) issues.push('лог — не список');
    else {
      const ids = {};
      s.log.forEach((e, i) => {
        if (!e || typeof e !== 'object') { issues.push('запись ' + i + ' — не объект'); return; }
        if (!Array.isArray(e.paras)) issues.push('запись ' + i + ': нет paras');
        if (typeof e.day !== 'number') issues.push('запись ' + i + ': нет дня');
        if (e.id) {
          if (ids[e.id]) issues.push('повтор id записи: ' + e.id);
          ids[e.id] = true;
        } else issues.push('запись ' + i + ': нет id');
      });
    }
    if (!s.place || !DATA.places[s.place]) issues.push('неизвестное место: ' + s.place);
    if (!s.knowledge) issues.push('нет знаний');
    if (!Array.isArray(s.snapshots)) issues.push('снимки — не список');
    if (typeof SIM !== 'undefined' && SIM && s.sim) {
      if (!Number.isFinite(Number(s.sim.T)) || Number(s.sim.T) < 0) issues.push('sim.T вне диапазона');
      if (!s.sim.lod || typeof s.sim.lod !== 'object') issues.push('нет LOD');
    }
    if (typeof AGENTS !== 'undefined' && AGENTS && s.agents) {
      if (s.agents.v !== AGENTS.VERSION) issues.push('версия агентов ' + s.agents.v);
      if (!s.agents.list || typeof s.agents.list !== 'object') issues.push('нет реестра агентов');
      else {
        const n = Object.keys(s.agents.list).length;
        if (n < 1 || n > AGENTS.POP_MAX) issues.push('агентов вне 1..' + AGENTS.POP_MAX + ': ' + n);
      }
      if (!Array.isArray(s.agents.daily)) issues.push('дневные срезы агентов — не список');
    }
    if (typeof ECON !== 'undefined' && ECON && s.econ) {
      if (s.econ.v !== ECON.VERSION) issues.push('версия экономики ' + s.econ.v);
      if (!s.econ.town || !Number.isFinite(Number(s.econ.town.money)) || Number(s.econ.town.money) < 0) issues.push('казна вне диапазона');
      if (!s.econ.stock || !Number.isFinite(Number(s.econ.stock.grain)) || !Number.isFinite(Number(s.econ.stock.bread))) issues.push('запасы вне диапазона');
    }

    // A0: контракты ядра подключаются к реальному DB.validate.
    // Отчёт разделён: schema/semantic блокируют валидность,
    // compatibility только сообщает о старом сохранении.
    const kernel = validateKernelContracts(s);
    report.schema = kernel.schema;
    report.semantic = kernel.semantic;
    report.compatibility = versionCompat.concat(kernel.compatibility);
    issues.push.apply(issues, report.schema);
    issues.push.apply(issues, report.semantic);
    return {
      ok: issues.length === 0,
      issues,
      schema: report.schema,
      semantic: report.semantic,
      compatibility: report.compatibility
    };
  }

  // Есть ли в браузере сохранение (нужно, чтобы не затереть его серверным).
  function hasSave() {
    try {
      const idx = readIndexRaw();
      if (idx && idx.list.length) return true;
      return !!safeGet(LEGACY_KEY);
    } catch (e) { return false; }
  }

  /* ---------- API прохождений (§5) ---------- */
  function worlds() {
    const idx = readIndex();
    return { active: idx.active, list: idx.list.map(e => Object.assign({}, e)) };
  }

  function activeWorld() {
    const idx = readIndex();
    if (!idx.active) return null;
    const rec = readWorld(idx.active);
    if (!rec) return null;
    const entry = idx.list.find(e => e.id === idx.active) || {};
    return {
      id: idx.active,
      wv: entry.wv || rec.world.wv || '',
      title: entry.title || rec.world.title || '',
      scenario: clone(rec.scenario == null ? null : rec.scenario),
      world: clone(rec.world)
    };
  }

  function createWorld(world, opts) {
    return createWorldInternal(world, opts || {});
  }

  function activateWorld(id) {
    if (typeof id !== 'string' || !id) return null;
    const idx = readIndex();
    const entry = idx.list.find(e => e.id === id);
    if (!entry) return null;
    const rec = readWorld(id);
    if (!rec || !rec.world) return null;

    const applied = DATA.applyWorld(rec.world);
    if (!applied.ok) return null;

    let st = null;
    try { st = rec.state ? migrate(clone(rec.state)) : null; } catch (e) { st = null; }
    if (!st) st = fresh();
    st.wv = String(rec.world.wv || entry.wv || st.wv);
    st = normalize(st);
    if (typeof KERNEL !== 'undefined' && KERNEL) {
      KERNEL.ensureState(st);
      if (st.kernel.projection) KERNEL.installProjection(st);
    }
    st.worldName = entry.title || st.worldName;

    state = st;
    activeId = id;
    idx.active = id;
    touchEntry(idx, id, Date.now());
    const ires = writeIndex(idx);
    if (!ires.ok) return state;   // состояние загружено; индекс перезапишется при сохранении
    // Нормализованное состояние кладём обратно в запись (миграция старого мира).
    writeRecord(id, { scenario: rec.scenario == null ? null : rec.scenario, world: rec.world, state: st });
    return state;
  }

  function deleteWorld(id) {
    const idx = readIndex();
    const at = idx.list.findIndex(e => e.id === id);
    if (at < 0) return { ok: false, error: 'нет такого прохождения' };
    const wasActive = idx.active === id;
    const list = idx.list.filter(e => e.id !== id);
    const nextActive = wasActive ? (list.length ? list[0].id : null) : idx.active;
    const next = { v: 1, active: nextActive, list };
    const ires = writeIndex(next);
    if (!ires.ok) return { ok: false, error: ires.error };
    safeRemove(worldKey(id));

    if (wasActive) {
      state = null;
      activeId = null;
      if (nextActive) activateWorld(nextActive);
    }
    return { ok: true, active: nextActive };
  }

  function renameWorld(id, title) {
    const clean = String(title == null ? '' : title).trim();
    if (!clean || clean.length > 60) return { ok: false, error: 'название пустое или длиннее 60 символов' };
    const idx = readIndex();
    const entry = idx.list.find(e => e.id === id);
    if (!entry) return { ok: false, error: 'нет такого прохождения' };
    const rec = readWorld(id);
    const oldTitle = entry.title;
    if (rec) {
      const oldWorldTitle = rec.world.title;
      rec.world.title = clean;
      const wres = writeRecord(id, rec);
      if (!wres.ok) return { ok: false, error: wres.error };
      entry.title = clean;
      entry.updatedAt = Date.now();
      const ires = writeIndex(idx);
      if (!ires.ok) {
        rec.world.title = oldWorldTitle;
        writeRecord(id, rec);
        entry.title = oldTitle;
        return { ok: false, error: ires.error };
      }
    } else {
      entry.title = clean;
      entry.updatedAt = Date.now();
      const ires = writeIndex(idx);
      if (!ires.ok) return { ok: false, error: ires.error };
    }
    return { ok: true };
  }

  return {
    boot, save, reset, snapshot, restore, exportJSON, importJSON, exportBundle, importBundle, hasSave,
    validate, migrate: migrateState, pushEntry, nextId,
    worlds, activeWorld, createWorld, activateWorld, deleteWorld, renameWorld,
    get state() { return state; },
    get activeWorldId() { return activeId; },
    get schema() { return SCHEMA; },
    get worldLimit() { return WORLD_LIMIT; }
  };
})();
