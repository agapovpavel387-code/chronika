/* 10. ИНДЕКС ИСТОРИИ: каталог событий мира в браузере.
   Фаза 0 (T0.4–T0.6): карточка события v2, IndexedDB с фолбэком в
   localStorage, четыре запроса — recallFor / recallForMenu /
   recallForPerson / recallForElsewhere.

   Индекс — каталог библиотеки, а не сама библиотека: источник правды —
   state.log / хроника. Потеря индекса не теряет события: rebuild()
   собирает его заново. Никакого всезнания: visibility/witnesses
   фильтруют то, что знает герой или конкретный NPC.

   Детерминизм: сортировка по (−t, id), никаких Date.now() в ключах.
   Карточка и правила те же, что в tools/memory.py (T0.6 — паритет). */
const INDEX = (() => {
  const VERSION = 2;
  const EVENTS_CAP = 20000;
  const IDS_PER_KEY = 256;
  const LOCAL_KEY = 'chronika.index.v2';
  const LOCAL_CAP = 2000;
  const DB_NAME = 'chronika-index';
  const STORE = 'events';

  const TYPE_BY_INTENT = {
    look: 'observation', look_around: 'observation',
    move: 'movement', flee: 'movement', hide: 'movement',
    talk: 'social', speech: 'social',
    buy: 'economy', sell: 'economy', work: 'economy',
    manage: 'economy', trade: 'economy',
    rest: 'rest', sleep: 'rest',
    think: 'thought',
    take: 'item', give: 'item', use: 'item',
    react: 'event'
  };
  const VISIBILITY_RANK = { public: 0, witness: 1, secret: 2 };

  function cut(text, n) {
    const s = String(text == null ? '' : text);
    return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+$/, '') + '…';
  }
  function stableUnique(items) {
    const out = [];
    (items || []).forEach(item => {
      const value = String(item == null ? '' : item);
      if (value && out.indexOf(value) < 0) out.push(value);
    });
    return out;
  }
  function asInt(value, fallback) {
    if (typeof value === 'boolean') return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? Math.trunc(n) : fallback;
  }
  function clampInt(value, low, high) {
    return Math.max(low, Math.min(high, asInt(value, low)));
  }

  /* ---- карточка v2 (зеркало tools/memory.py) ---- */
  function eventTime(record) {
    const value = record && record.t;
    if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
    const day = Math.max(1, asInt(record && record.day, 1));
    const hour = clampInt(record && record.hour, 0, 23);
    const minute = clampInt(record && record.minute, 0, 59);
    return (day - 1) * 1440 + hour * 60 + minute;
  }

  function factTypes(record) {
    const out = {};
    ((record && record.facts) || []).forEach(fact => {
      if (fact && fact.t) out[String(fact.t)] = true;
    });
    return out;
  }

  function eventType(record) {
    const explicit = record && record.type;
    if (typeof explicit === 'string' && explicit.trim()) return explicit.trim().slice(0, 40);
    const facts = factTypes(record);
    if (facts.gain || facts.loss || facts.price || facts.stock || facts.pay) return 'economy';
    if (facts.say || facts.talk) return 'social';
    if (facts.danger || facts.wound || facts.hurt) return 'danger';
    if (facts.move || facts.arrive) return 'movement';
    const intent = String((record && record.intent) || '').trim().toLowerCase();
    return TYPE_BY_INTENT[intent] || 'event';
  }

  function eventImportance(record, card) {
    const explicit = record && record.importance;
    if (typeof explicit === 'number' && Number.isFinite(explicit)) {
      return Math.max(10, Math.min(95, Math.round(explicit * 100)));
    }
    let score = 35;
    if (record && record.facts && record.facts.length) score += 15;
    if (card.personIds && card.personIds.length) score += 20;
    if (card.type === 'economy' || card.type === 'danger' || card.type === 'social') score += 15;
    if (card.stages && card.stages.length) score += 10;
    return Math.max(10, Math.min(95, score));
  }

  function subjectsOf(record, card) {
    const raw = record && record.subjects && typeof record.subjects === 'object' ? record.subjects : {};
    return {
      people: stableUnique([].concat(raw.people || [], card.personIds || [])),
      orgs: stableUnique(raw.orgs || []),
      goods: stableUnique(raw.goods || []),
      places: stableUnique([].concat(raw.places || [], card.place ? [card.place] : []))
    };
  }

  function personIdsFromState(state, ...texts) {
    const people = (state && state.people) || {};
    const blob = texts.map(t => String(t == null ? '' : t)).join(' ').toLowerCase();
    const out = [];
    Object.keys(people).forEach(pid => {
      const person = people[pid] || {};
      const name = String(person.name || '').trim().toLowerCase();
      if (name && blob.indexOf(name) >= 0 && out.indexOf(pid) < 0) out.push(pid);
    });
    return out;
  }

  function idsAndNames(state, texts) {
    const ids = personIdsFromState(state, texts);
    const names = [];
    ids.forEach(pid => {
      const person = ((state || {}).people || {})[pid] || {};
      if (person.name) names.push(String(person.name));
    });
    return { ids, names };
  }

  function cardOf(record, ctx) {
    if (!record) return null;
    const tid = String(record.id || '');
    if (!tid) return null;
    ctx = ctx || {};
    let personIds = stableUnique(record.personIds || []);
    let peopleRu = stableUnique(record.peopleRu || []).slice(0, 8);
    if (!personIds.length && ctx.state) {
      const facts = ((record.facts || []).map(f => String((f && f.text) || '')).join(' '));
      const found = idsAndNames(ctx.state, [record.action, record.paras, facts]);
      if (found.ids.length) {
        personIds = stableUnique(found.ids);
        peopleRu = stableUnique(found.names).slice(0, 8);
      }
    }
    const place = String(record.place || '');
    const source = String(record.source || 'engine');
    const stages = stableUnique(record.stages || (record.stage ? [record.stage] : []));
    const card = {
      id: tid,
      v: 2,
      run: String(record.run || ''),
      ts: record.ts || '',
      t: eventTime(record),
      day: asInt(record.day, 1),
      hour: clampInt(record.hour, 0, 23),
      minute: clampInt(record.minute, 0, 59),
      type: eventType(record),
      place: place,
      action: cut(record.action || '', 120),
      cause: String(record.cause || record.causeId || record.parent || ''),
      visibility: 'public',
      witnesses: stableUnique(record.witnesses || []),
      truth: 'true',
      source: source,
      effects: [],
      stages: stages,
      textKey: String(record.textKey || ''),
      intent: String(record.intent || ''),
      personIds: personIds,
      peopleRu: peopleRu
    };
    card.subjects = subjectsOf(record, card);
    card.importance = eventImportance(record, card) / 100;
    if (record.visibility && VISIBILITY_RANK[record.visibility] !== undefined) {
      card.visibility = record.visibility;
    } else if (card.witnesses.length) {
      card.visibility = 'witness';
    }
    if (record.truth === 'true' || record.truth === 'false' || record.truth === 'unknown') {
      card.truth = record.truth;
    } else if (source.indexOf('rumor') === 0) {
      card.truth = 'unknown';
    }
    if (Array.isArray(record.effects)) card.effects = record.effects.filter(e => e && typeof e === 'object');
    if (Array.isArray(record.tag) && record.tag.length) card.tag = stableUnique(record.tag);
    else card.tag = stableUnique([card.type.split('.')[0]]);
    return card;
  }

  function migrateCardV1(card) {
    if (!card || typeof card !== 'object') return null;
    if (card.v === 2) return JSON.parse(JSON.stringify(card));
    const out = Object.assign({}, card);
    const personIds = stableUnique(card.personIds || []);
    const place = String(card.place || '');
    const source = String(card.source || 'engine');
    const stages = stableUnique(card.stages || []);
    out.v = 2;
    out.t = eventTime(card);
    out.type = eventType(card);
    out.cause = String(card.cause || '');
    out.visibility = VISIBILITY_RANK[card.visibility] !== undefined ? card.visibility : 'public';
    out.witnesses = stableUnique(card.witnesses || []);
    out.truth = ['true', 'false', 'unknown'].indexOf(card.truth) >= 0
      ? card.truth : (source.indexOf('rumor') === 0 ? 'unknown' : 'true');
    out.effects = Array.isArray(card.effects) ? card.effects : [];
    out.stages = stages;
    out.textKey = String(card.textKey || '');
    out.intent = String(card.intent || '');
    out.personIds = personIds;
    out.peopleRu = stableUnique(card.peopleRu || []).slice(0, 8);
    out.source = source;
    out.action = cut(card.action || '', 120);
    out.subjects = subjectsOf(card, out);
    if (typeof card.importance === 'number' && Number.isFinite(card.importance)) {
      out.importance = Math.max(0, Math.min(1, card.importance));
    } else {
      out.importance = eventImportance(card, out) / 100;
    }
    if (!out.tag) out.tag = stableUnique([out.type.split('.')[0]]);
    return out;
  }

  function mergeCards(oldCard, card) {
    oldCard.stages = stableUnique([].concat(oldCard.stages || [], card.stages || []));
    ['personIds', 'witnesses'].forEach(key => {
      oldCard[key] = stableUnique([].concat(oldCard[key] || [], card[key] || []));
    });
    if (!(oldCard.peopleRu || []).length) oldCard.peopleRu = card.peopleRu || [];
    if (!oldCard.source) oldCard.source = card.source || '';
    if (card.ts && card.ts > (oldCard.ts || '')) oldCard.ts = card.ts;
    if (asInt(card.t, 0) > asInt(oldCard.t, 0)) {
      oldCard.t = card.t;
      oldCard.day = card.day;
      oldCard.hour = card.hour;
      oldCard.minute = card.minute;
    }
    if (!oldCard.cause) oldCard.cause = card.cause || '';
    if (!oldCard.action) oldCard.action = card.action || '';
    oldCard.subjects = oldCard.subjects || {};
    ['people', 'orgs', 'goods', 'places'].forEach(key => {
      oldCard.subjects[key] = stableUnique([].concat(
        oldCard.subjects[key] || [], (card.subjects || {})[key] || []));
    });
    oldCard.tag = stableUnique([].concat(oldCard.tag || [], card.tag || []));
    if ((VISIBILITY_RANK[card.visibility] || 0) > (VISIBILITY_RANK[oldCard.visibility] || 0)) {
      oldCard.visibility = card.visibility;
    }
    if (card.truth === 'false') oldCard.truth = 'false';
    oldCard.importance = Math.max(Number(oldCard.importance) || 0, Number(card.importance) || 0);
    const seen = {};
    (oldCard.effects || []).forEach(e => { seen[JSON.stringify(e)] = true; });
    (card.effects || []).forEach(e => {
      const key = JSON.stringify(e);
      if (!seen[key]) {
        oldCard.effects = oldCard.effects || [];
        oldCard.effects.push(e);
        seen[key] = true;
      }
    });
    return oldCard;
  }

  /* ---- карты каталога ---- */
  function sortedIds(events, ids) {
    return ids.slice().sort((a, b) => {
      const ea = events[a] || {};
      const eb = events[b] || {};
      const ta = asInt(ea.t, 0);
      const tb = asInt(eb.t, 0);
      if (ta !== tb) return ta - tb;
      return a < b ? -1 : (a > b ? 1 : 0);
    });
  }

  function indexMaps(events) {
    const byPerson = {}, byPlace = {}, byType = {}, byTime = {}, byTag = {}, runs = {};
    Object.keys(events).forEach(tid => {
      const ev = events[tid] || {};
      stableUnique([].concat(ev.personIds || [], ev.witnesses || [])).forEach(pid => {
        (byPerson[pid] = byPerson[pid] || []).push(tid);
      });
      if (ev.place) (byPlace[ev.place] = byPlace[ev.place] || []).push(tid);
      if (ev.type) (byType[ev.type] = byType[ev.type] || []).push(tid);
      const bucket = 'd' + asInt(ev.day, 1);
      (byTime[bucket] = byTime[bucket] || []).push(tid);
      (ev.tag || []).forEach(tag => {
        (byTag[String(tag)] = byTag[String(tag)] || []).push(tid);
      });
      const run = ev.run || '';
      (runs[run] = runs[run] || []).push(tid);
    });
    function trim(mapping) {
      const out = {};
      Object.keys(mapping).forEach(key => {
        const ids = sortedIds(events, mapping[key]);
        out[key] = ids.slice(-IDS_PER_KEY);
      });
      return out;
    }
    return {
      byPerson: trim(byPerson), byPlace: trim(byPlace), byType: trim(byType),
      byTime: trim(byTime), byTag: trim(byTag), runs: runs
    };
  }

  function makeIndex(events) {
    const maps = indexMaps(events);
    return {
      v: VERSION, events: events,
      byPerson: maps.byPerson, byPlace: maps.byPlace, byType: maps.byType,
      byTime: maps.byTime, byTag: maps.byTag, runs: maps.runs,
      people: maps.byPerson, places: maps.byPlace
    };
  }

  function capEvents(events) {
    const ids = Object.keys(events);
    if (ids.length <= EVENTS_CAP) return events;
    sortedIds(events, ids).slice(0, ids.length - EVENTS_CAP).forEach(tid => { delete events[tid]; });
    return events;
  }

  function buildIndex(rows, ctx) {
    const events = {};
    (rows || []).forEach(row => {
      if (!row || typeof row !== 'object') return;
      const copy = Object.assign({}, row);
      if (!copy.run && ctx && ctx.run) copy.run = ctx.run;
      const card = cardOf(copy, ctx);
      if (!card) return;
      const old = events[card.id];
      if (old) mergeCards(old, card);
      else events[card.id] = card;
    });
    return makeIndex(capEvents(events));
  }

  /* ---- видимость и запросы (зеркало Python) ---- */
  function eventOk(ev, run, allowIds) {
    const tid = String(ev.id || '');
    if (run && String(ev.run || '') === String(run)) return true;
    if (allowIds && allowIds[tid]) return true;
    return !run && !allowIds;
  }
  function visible(ev, forPerson) {
    if (!forPerson) return true;
    const visibility = ev.visibility || 'public';
    if (visibility === 'public') return true;
    const pid = String(forPerson);
    if (visibility === 'witness' || visibility === 'secret') {
      return (ev.witnesses || []).indexOf(pid) >= 0 || (ev.personIds || []).indexOf(pid) >= 0;
    }
    return true;
  }

  function query(index, opts) {
    opts = opts || {};
    const people = (opts.people || []).map(String);
    const types = (opts.types || []).map(String);
    const tags = (opts.tags || []).map(String);
    const ids = [];
    function add(list) {
      (list || []).forEach(tid => { if (ids.indexOf(tid) < 0) ids.push(tid); });
    }
    if (people.length) people.forEach(pid => add((index.byPerson || {})[pid]));
    if (opts.place) add((index.byPlace || {})[opts.place]);
    if (types.length) types.forEach(type => add((index.byType || {})[type]));
    if (tags.length) tags.forEach(tag => add((index.byTag || {})[tag]));
    const candidate = ids.length ? ids : Object.keys(index.events || {});
    const found = [];
    candidate.forEach(tid => {
      const ev = (index.events || {})[tid];
      if (!ev || !eventOk(ev, opts.run, opts.allowIds)) return;
      if (people.length && !people.some(p =>
        (ev.personIds || []).indexOf(p) >= 0 || (ev.witnesses || []).indexOf(p) >= 0)) return;
      if (opts.place && ev.place !== opts.place) return;
      if (opts.excludePlace && ev.place === opts.excludePlace) return;
      if (types.length && types.indexOf(ev.type) < 0) return;
      if (tags.length && !tags.some(t => (ev.tag || []).indexOf(t) >= 0)) return;
      if (opts.since != null && asInt(ev.t, 0) < asInt(opts.since, 0)) return;
      if (opts.until != null && asInt(ev.t, 0) > asInt(opts.until, 0)) return;
      if (opts.minImportance != null && Number(ev.importance || 0) < Number(opts.minImportance)) return;
      if (!visible(ev, opts.visibilityFor)) return;
      found.push(ev);
    });
    found.sort((a, b) => {
      const ta = asInt(a.t, 0);
      const tb = asInt(b.t, 0);
      if (ta !== tb) return tb - ta;
      const ia = String(a.id || '');
      const ib = String(b.id || '');
      return ia < ib ? -1 : (ia > ib ? 1 : 0);
    });
    const limit = Math.max(1, asInt(opts.limit, 8));
    return found.slice(0, limit);
  }

  function compact(card) {
    return {
      eventId: card.id,
      t: card.t,
      day: card.day,
      hour: card.hour,
      minute: card.minute,
      place: card.place || '',
      type: card.type || '',
      action: card.action || '',
      importance: card.importance,
      peopleRu: card.peopleRu || [],
      source: card.source || '',
      visibility: card.visibility || 'public'
    };
  }

  /* ---- хранилище: IndexedDB, localStorage, память для тестов ---- */
  let store = null;
  let storeMode = 'none';
  let ready = null;
  let events = {};
  let current = makeIndex(events);
  let eventCount = 0;
  let ctxState = null;
  let ctxRun = '';

  /* Инкрементальное добавление: не перестраиваем весь каталог на каждый ход.
     attach/detach поддерживают карты в актуальном состоянии, а query
     сортирует результаты сам. */
  function mapKeysOf(card) {
    return {
      byPerson: stableUnique([].concat(card.personIds || [], card.witnesses || [])),
      byPlace: card.place ? [card.place] : [],
      byType: card.type ? [card.type] : [],
      byTime: ['d' + asInt(card.day, 1)],
      byTag: (card.tag || []).map(String),
      runs: [card.run || '']
    };
  }
  function rankCompare(aId, bId) {
    const ea = current.events[aId] || {};
    const eb = current.events[bId] || {};
    const ta = asInt(ea.t, 0);
    const tb = asInt(eb.t, 0);
    if (ta !== tb) return ta - tb;
    return aId < bId ? -1 : (aId > bId ? 1 : 0);
  }
  function insertSorted(list, id) {
    let pos = list.length;
    while (pos > 0 && rankCompare(list[pos - 1], id) > 0) pos -= 1;
    if (pos === 0 && list.length >= IDS_PER_KEY) return list;
    list.splice(pos, 0, id);
    if (list.length > IDS_PER_KEY) list.shift();
    return list;
  }
  function attach(card) {
    const keys = mapKeysOf(card);
    Object.keys(keys).forEach(mapName => {
      const map = current[mapName] || (current[mapName] = {});
      keys[mapName].forEach(key => {
        const list = map[key] || (map[key] = []);
        if (list.indexOf(card.id) >= 0) return;
        if (mapName === 'runs') list.push(card.id);
        else insertSorted(list, card.id);
      });
    });
  }
  function detach(card) {
    const keys = mapKeysOf(card);
    Object.keys(keys).forEach(mapName => {
      const map = current[mapName] || {};
      keys[mapName].forEach(key => {
        if (map[key]) map[key] = map[key].filter(id => id !== card.id);
      });
    });
  }
  function trimMaps() {
    Object.keys(current).forEach(mapName => {
      if (mapName === 'v' || mapName === 'events') return;
      const map = current[mapName];
      Object.keys(map).forEach(key => {
        if (map[key].length > IDS_PER_KEY * 2) {
          const ids = sortedIds(current.events, map[key]);
          map[key] = ids.slice(-IDS_PER_KEY);
        }
      });
    });
  }

  function localGet() {
    try { return localStorage.getItem(LOCAL_KEY); } catch (e) { return null; }
  }
  function localSet(value) {
    try { localStorage.setItem(LOCAL_KEY, value); return true; } catch (e) { return false; }
  }
  function localRemove() {
    try { localStorage.removeItem(LOCAL_KEY); return true; } catch (e) { return false; }
  }
  function localAdapter() {
    return {
      name: 'localStorage',
      async all() {
        const raw = localGet();
        if (!raw) return [];
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { return []; }
      },
      async putAll(cards) {
        const byId = {};
        (await this.all()).forEach(card => { if (card && card.id) byId[card.id] = card; });
        (cards || []).forEach(card => { if (card && card.id) byId[card.id] = card; });
        const list = Object.keys(byId).map(id => byId[id]);
        const keep = list.sort((a, b) => {
          const ta = asInt(a.t, 0), tb = asInt(b.t, 0);
          if (ta !== tb) return ta - tb;
          return String(a.id).localeCompare(String(b.id));
        }).slice(-LOCAL_CAP);
        localSet(JSON.stringify(keep));
      },
      async clear() { localRemove(); }
    };
  }

  function openIDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined' || !indexedDB) { reject(new Error('no indexedDB')); return; }
      let req;
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('indexedDB timeout'));
      }, 2000);
      try { req = indexedDB.open(DB_NAME, 1); } catch (e) {
        clearTimeout(timer);
        reject(e);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const os = db.createObjectStore(STORE, { keyPath: 'id' });
          os.createIndex('byPerson', 'personIds', { multiEntry: true });
          os.createIndex('byWitness', 'witnesses', { multiEntry: true });
          os.createIndex('byPlace', 'place');
          os.createIndex('byType', 'type');
          os.createIndex('byTime', 't');
          os.createIndex('byTag', 'tag', { multiEntry: true });
        }
      };
      req.onsuccess = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(req.result);
      };
      req.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(req.error || new Error('indexedDB open failed'));
      };
    });
  }

  function idbAdapter(db) {
    return {
      name: 'indexedDB',
      all() {
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, 'readonly');
          const req = tx.objectStore(STORE).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
      },
      putAll(cards) {
        return new Promise((resolve, reject) => {
          if (!cards || !cards.length) { resolve(); return; }
          const tx = db.transaction(STORE, 'readwrite');
          const os = tx.objectStore(STORE);
          (cards || []).forEach(card => { if (card && card.id) os.put(card); });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      },
      clear() {
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }
    };
  }

  async function detectStore() {
    try {
      const db = await openIDB();
      store = idbAdapter(db);
      storeMode = 'indexedDB';
      return;
    } catch (e) {
      store = localAdapter();
      storeMode = 'localStorage';
    }
  }

  function setState(state) {
    if (state && typeof state === 'object') {
      ctxState = state;
      ctxRun = String(state.run || '');
    }
  }

  async function init(opts) {
    opts = opts || {};
    setState(opts.state);
    if (opts.run) ctxRun = String(opts.run);
    if (!store) await detectStore();
    let cards = [];
    try { cards = await store.all(); } catch (e) { cards = []; }
    const rows = Array.isArray(opts.rows) ? opts.rows : null;
    const wrongRun = cards.length && ctxRun && String(cards[0].run || '') !== ctxRun;
    if (rows && (opts.force || !cards.length || wrongRun)) {
      const built = buildIndex(rows, { state: ctxState, run: ctxRun });
      cards = Object.keys(built.events).map(id => built.events[id]);
      try { await store.clear(); await store.putAll(cards); } catch (e) { /* каталог, не библиотека */ }
    }
    events = {};
    cards.forEach(card => {
      const migrated = migrateCardV1(card);
      if (migrated && migrated.id) events[migrated.id] = migrated;
    });
    capEvents(events);
    eventCount = Object.keys(events).length;
    current = makeIndex(events);
    return stats();
  }

  async function rebuild(rows, opts) {
    opts = opts || {};
    setState(opts.state);
    if (opts.run) ctxRun = String(opts.run);
    if (!store) await detectStore();
    const built = buildIndex(rows, { state: ctxState, run: ctxRun });
    events = built.events;
    eventCount = Object.keys(events).length;
    current = makeIndex(events);
    const cards = Object.keys(events).map(id => events[id]);
    try { await store.clear(); await store.putAll(cards); } catch (e) { /* без диска индекс живёт в памяти */ }
    return stats();
  }

  async function add(record, state) {
    if (state) setState(state);
    if (!store) await detectStore();
    const copy = Object.assign({}, record);
    if (!copy.run && ctxRun) copy.run = ctxRun;
    const card = cardOf(copy, { state: ctxState });
    if (!card) return null;
    const old = events[card.id];
    if (old) {
      detach(old);
      mergeCards(old, card);
      attach(old);
    } else {
      events[card.id] = card;
      eventCount += 1;
      attach(card);
    }
    if (eventCount > EVENTS_CAP) {
      const ids = Object.keys(events);
      const drop = ids.length - EVENTS_CAP;
      sortedIds(events, ids).slice(0, drop).forEach(tid => {
        detach(events[tid]);
        delete events[tid];
        eventCount -= 1;
      });
    }
    try { await store.putAll([card]); } catch (e) { /* каталог, не библиотека */ }
    return card;
  }

  function recallFor(packet) {
    packet = packet || {};
    const state = packet.full || ctxState || {};
    const allowIds = {};
    (state.log || []).forEach(entry => {
      if (entry && entry.turnId) allowIds[String(entry.turnId)] = true;
    });
    const ids = [];
    (packet.people || []).forEach(person => {
      const pid = person && (person.id || person.personId);
      if (pid && ids.indexOf(String(pid)) < 0) ids.push(String(pid));
    });
    personIdsFromState(state, packet.action, packet.text).forEach(pid => {
      if (ids.indexOf(pid) < 0) ids.push(pid);
    });
    const place = packet.placeId || state.place;
    return query(current, {
      people: ids, place: place, run: state.run || ctxRun,
      allowIds: Object.keys(allowIds).length ? allowIds : null,
      visibilityFor: 'hero', limit: 6
    });
  }

  function recallForMenu(state, t) {
    const local = state || ctxState || {};
    return query(current, {
      run: local.run || ctxRun, since: asInt(t, 0) - 2 * 1440, until: asInt(t, 0),
      minImportance: 0.3, visibilityFor: 'hero', limit: 12
    }).map(compact);
  }

  function recallForPerson(personId, opts) {
    opts = opts || {};
    return query(current, {
      people: [personId], run: opts.run || ctxRun,
      visibilityFor: String(personId), limit: opts.limit || 8
    });
  }

  function recallForElsewhere(place, tFrom, tTo, opts) {
    opts = opts || {};
    return query(current, {
      run: opts.run || ctxRun, since: tFrom, until: tTo, excludePlace: place,
      visibilityFor: 'hero', limit: opts.limit || 20
    }).map(compact);
  }

  function stats() {
    return {
      mode: storeMode, v: VERSION, events: Object.keys(events).length,
      people: Object.keys(current.byPerson || {}).length,
      places: Object.keys(current.byPlace || {}).length,
      types: Object.keys(current.byType || {}).length,
      cap: EVENTS_CAP, localCap: LOCAL_CAP
    };
  }

  function reset() {
    store = null; storeMode = 'none'; ready = null;
    events = {}; eventCount = 0; current = makeIndex(events); ctxState = null; ctxRun = '';
  }

  function __setStore(adapter) {
    store = adapter || localAdapter();
    storeMode = adapter ? (adapter.name || 'test') : 'localStorage';
  }

  function __snapshot() {
    return { v: current.v, events: current.events, byPerson: current.byPerson,
      byPlace: current.byPlace, byType: current.byType, byTime: current.byTime,
      byTag: current.byTag, runs: current.runs,
      people: current.people, places: current.places };
  }

  return {
    VERSION, EVENTS_CAP, LOCAL_CAP, DB_NAME, STORE,
    cardOf, migrateCardV1, mergeCards, buildIndex, eventTime, eventType,
    personIdsFromState, query, compact,
    init, rebuild, add, stats, reset, setState,
    recallFor, recallForMenu, recallForPerson, recallForElsewhere,
    get ready() { return ready; },
    __setStore, __snapshot
  };
})();

if (typeof window !== 'undefined') window.INDEX = INDEX;
