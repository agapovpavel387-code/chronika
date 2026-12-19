/* 11. СИМУЛЯЦИЯ: время, LOD, PRNG-потоки, канонический хэш.
   Фаза 1 (T1.1–T1.5, T1.7–T1.8). Ядро не читает Date/Math.random:
   время идёт только явными шагами, случайность — из seed-потоков.

   Единица времени — игровая минута:
     T = (day - 1) * 1440 + hour * 60 + minute.
   Локальный шаг 15 минут, шаг мира 60 минут. Шаг выполняется один раз,
   только когда T пересекает границу; назад время не идёт.

   LOD: 0 — сцена героя, 1 — детальная зона, 2 — тёплый/когорта,
   3 — фон. Промоушен — сразу, демоушен — через 2 игровых суток без
   контакта. Леджер считает агентов по уровням и ресурсы; сверка
   подтверждает, что промоушен/демоушен не теряет людей. */
const SIM = (() => {
  const VERSION = 1;
  const DAY = 1440;
  const WORLD_STEP = 60;
  const LOCAL_STEP = 15;
  const DEMOTE_AFTER = 2 * DAY;
  const HASH_CAP = 4096;
  const STREAMS = ['world', 'npc', 'events', 'economy', 'narrate'];

  function tOf(clock) {
    const c = clock || {};
    const day = Math.max(1, Math.floor(Number(c.day) || 1));
    const hour = Math.min(23, Math.max(0, Math.floor(Number(c.hour) || 0)));
    const minute = Math.min(59, Math.max(0, Math.floor(Number(c.minute) || 0)));
    return (day - 1) * DAY + hour * 60 + minute;
  }

  function clockOf(t) {
    const T = Math.max(0, Math.floor(Number(t) || 0));
    return { day: Math.floor(T / DAY) + 1, hour: Math.floor((T % DAY) / 60), minute: T % 60 };
  }

  function syncClock(s) {
    const c = clockOf(s.sim.T);
    s.clock = { day: c.day, hour: c.hour, minute: c.minute };
  }

  function hash64(value) {
    const str = String(value == null ? '' : value);
    let a = 0x811c9dc5 | 0;
    let b = 0x9e3779b9 | 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      a ^= c;
      a = Math.imul(a, 16777619);
      b ^= (c + i);
      b = Math.imul(b, 2246822519);
      b ^= b >>> 13;
    }
    return ('00000000' + (a >>> 0).toString(16)).slice(-8) +
      ('00000000' + (b >>> 0).toString(16)).slice(-8);
  }

  function stable(value) {
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === 'object') {
      const out = {};
      Object.keys(value).sort().forEach(k => { out[k] = stable(value[k]); });
      return out;
    }
    return value;
  }

  function seedState(seed, name) {
    const h = hash64(String(seed) + ':' + name);
    const x = parseInt(h.slice(0, 8), 16) >>> 0;
    const y = parseInt(h.slice(8, 16), 16) >>> 0;
    const z = Math.imul(x ^ y, 2654435761) >>> 0;
    const w = (x + y + 0x9e3779b9) >>> 0;
    return [x || 1, y || 2, z || 3, w || 4];
  }

  function rngFrom(state) {
    let a = state[0] >>> 0;
    let b = state[1] >>> 0;
    let c = state[2] >>> 0;
    let d = state[3] >>> 0;
    function next() {
      const t = (a + b) >>> 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) >>> 0;
      c = (c << 21) | (c >>> 11);
      d = (d + 1) >>> 0;
      const r = (t + d) >>> 0;
      c = (c + r) >>> 0;
      state[0] = a; state[1] = b; state[2] = c; state[3] = d;
      return r / 4294967296;
    }
    return {
      next: next,
      int: function (n) { return Math.floor(next() * Math.max(1, Math.floor(n) || 1)); },
      pick: function (arr) { return arr.length ? arr[Math.floor(next() * arr.length)] : undefined; },
      state: state
    };
  }

  function ensure(s) {
    if (!s || typeof s !== 'object') return null;
    if (!s.sim || s.sim.v !== VERSION) {
      s.sim = {
        v: VERSION,
        T: tOf(s.clock),
        seed: Number(s.seed) || 10715,
        streams: {},
        lod: { levels: {}, lastSeen: {}, ledger: {} },
        hashChain: [],
        lastHash: '',
        pauseReasons: {}
      };
      STREAMS.forEach(name => { s.sim.streams[name] = seedState(s.sim.seed, name); });
    }
    const sim = s.sim;
    if (!sim.streams || typeof sim.streams !== 'object') sim.streams = {};
    STREAMS.forEach(name => {
      if (!Array.isArray(sim.streams[name]) || sim.streams[name].length !== 4) {
        sim.streams[name] = seedState(sim.seed, name);
      } else {
        sim.streams[name] = sim.streams[name].map(x => (Number(x) || 0) >>> 0);
      }
    });
    if (!Number.isFinite(Number(sim.T))) sim.T = tOf(s.clock);
    sim.T = Math.max(0, Math.floor(Number(sim.T)));
    sim.seed = Number(sim.seed) || 10715;
    s.seed = sim.seed;
    if (!sim.lod || typeof sim.lod !== 'object') sim.lod = { levels: {}, lastSeen: {}, ledger: {} };
    if (!sim.lod.levels || typeof sim.lod.levels !== 'object') sim.lod.levels = {};
    if (!sim.lod.lastSeen || typeof sim.lod.lastSeen !== 'object') sim.lod.lastSeen = {};
    if (!Array.isArray(sim.hashChain)) sim.hashChain = [];
    if (!sim.pauseReasons || typeof sim.pauseReasons !== 'object') sim.pauseReasons = {};
    syncClock(s);
    return sim;
  }

  function rng(s, name) {
    const sim = ensure(s);
    const key = STREAMS.indexOf(name) >= 0 ? name : 'events';
    if (!Array.isArray(sim.streams[key])) sim.streams[key] = seedState(sim.seed, key);
    return rngFrom(sim.streams[key]);
  }

  function fork(s, parent, name) {
    const p = parent || rng(s, 'world');
    const seed = [
      Math.floor(p.next() * 4294967296) >>> 0,
      Math.floor(p.next() * 4294967296) >>> 0,
      Math.floor(p.next() * 4294967296) >>> 0,
      Math.floor(p.next() * 4294967296) >>> 0
    ];
    const sim = ensure(s);
    const key = STREAMS.indexOf(name) >= 0 ? name : 'events';
    sim.streams[key] = seed;
    return rngFrom(sim.streams[key]);
  }

  function canonicalState(s) {
    const copy = JSON.parse(JSON.stringify(s));
    delete copy.startedAt;
    delete copy.run;
    delete copy.snapshots;
    if (copy.mem) { delete copy.mem.lastPersist; copy.mem.violations = []; }
    if (copy.sim) {
      delete copy.sim.hashChain;
      delete copy.sim.lastHash;
      delete copy.sim.pauseReasons;
      delete copy.sim.paused;
      delete copy.sim.pauseT;
    }
    return copy;
  }

  function stateHash(s) {
    return hash64(JSON.stringify(stable(canonicalState(s))));
  }

  function lastHash(s) {
    const sim = ensure(s);
    return sim.hashChain.length ? sim.hashChain[sim.hashChain.length - 1].hash : '';
  }

  // Канонический хэш фиксируется на границе суток (T1.4).
  function recordHash(s) {
    const sim = ensure(s);
    const hash = stateHash(s);
    const t = sim.T;
    const last = sim.hashChain[sim.hashChain.length - 1];
    if (last && last.t === t && last.hash === hash) return hash;
    sim.hashChain.push({ t: t, hash: hash });
    if (sim.hashChain.length > HASH_CAP) sim.hashChain.splice(0, sim.hashChain.length - HASH_CAP);
    sim.lastHash = hash;
    return hash;
  }

  function pause(s, reason) {
    const sim = ensure(s);
    sim.pauseReasons[reason || 'manual'] = true;
    sim.paused = true;
    if (sim.pauseT == null) sim.pauseT = sim.T;
    return sim.T;
  }

  function resume(s, reason) {
    const sim = ensure(s);
    if (reason) delete sim.pauseReasons[reason]; else sim.pauseReasons = {};
    sim.paused = Object.keys(sim.pauseReasons).length > 0;
    if (!sim.paused) delete sim.pauseT;
    return sim.T;
  }

  function isPaused(s) {
    return !!(s && s.sim && s.sim.paused);
  }

  // Шаг мира/локальной зоны. Ровно один вызов хука на пересечённую границу.
  // Хуки: local(dtMinutes, prevClock) — до смены часов; world(T), day(T).
  function advance(s, minutes, hooks) {
    const sim = ensure(s);
    let left = Math.max(0, Math.floor(Number(minutes) || 0));
    if (!left) return sim.T;
    if (sim.paused || sim.timeScale === 0) return sim.T;
    let guard = 0;
    while (left > 0 && guard++ < 20000) {
      const t = sim.T;
      const nextLocal = Math.floor(t / LOCAL_STEP + 1) * LOCAL_STEP;
      const nextWorld = Math.floor(t / WORLD_STEP + 1) * WORLD_STEP;
      const next = Math.min(t + left, nextLocal, nextWorld);
      const dt = next - t;
      if (dt <= 0) break;
      const prevClock = clockOf(t);
      sim.T = next;
      left -= dt;
      if (hooks && typeof hooks.local === 'function') hooks.local(dt, prevClock);
      syncClock(s);
      if (sim.T % LOCAL_STEP === 0 && hooks && typeof hooks.localBoundary === 'function') hooks.localBoundary(sim.T);
      if (sim.T % WORLD_STEP === 0) {
        sim.worldSteps = (sim.worldSteps || 0) + 1;
        lodTick(s);
        if (hooks && typeof hooks.world === 'function') hooks.world(sim.T);
      }
      if (sim.T % DAY === 0) {
        sim.daySteps = (sim.daySteps || 0) + 1;
        if (hooks && typeof hooks.day === 'function') hooks.day(sim.T);
        recordHash(s);
      }
    }
    return sim.T;
  }

  /* ---------------- LOD ---------------- */
  function lodEnsure(s) {
    const sim = ensure(s);
    const levels = sim.lod.levels;
    const seen = sim.lod.lastSeen;
    Object.keys(s.people || {}).forEach(id => {
      if (levels[id] == null) levels[id] = 1;
      if (seen[id] == null) seen[id] = sim.T;
    });
    Object.keys(levels).forEach(id => {
      if (!s.people || !s.people[id]) { delete levels[id]; delete seen[id]; }
    });
    lodLedger(s);
  }

  function touchPerson(s, id) {
    const sim = ensure(s);
    if (!s.people || !s.people[id]) return false;
    const p = s.people[id];
    let level = p.place === s.place ? 0 : 1;
    if (level === 0) {
      let inScene = 0;
      Object.keys(s.people).forEach(other => {
        if (other !== id && s.people[other].place === s.place && sim.lod.levels[other] === 0) inScene++;
      });
      if (inScene >= 20) level = 1;
    }
    sim.lod.levels[id] = level;
    sim.lod.lastSeen[id] = sim.T;
    lodLedger(s);
    return true;
  }

  function touchPlace(s, place) {
    const sim = ensure(s);
    let n = 0;
    Object.keys(s.people || {}).forEach(id => {
      if (s.people[id].place === place) { touchPerson(s, id); n++; }
    });
    return n;
  }

  function lodTick(s) {
    const sim = ensure(s);
    const levels = sim.lod.levels;
    const seen = sim.lod.lastSeen;
    const ids = Object.keys(s.people || {}).sort();
    // Бюджет LOD: 20 в сцене, не больше 60 детальных всего; остальные —
    // тёплые/когорты. Порядок обхода стабилен, поэтому решение повторяемо.
    let l0 = 0;
    let detailed = 0;
    ids.forEach(id => {
      const p = s.people[id];
      const last = seen[id] == null ? sim.T : Number(seen[id]);
      if (seen[id] == null) seen[id] = last;
      let level;
      if (p.place === s.place && l0 < 20) level = 0;
      else if (sim.T - last < DEMOTE_AFTER && detailed < 60) level = 1;
      else level = 2;
      if (level === 0) l0++;
      if (level <= 1) detailed++;
      levels[id] = level;
    });
    lodLedger(s);
    return levels;
  }

  function ledger(s) {
    const sim = ensure(s);
    const levels = sim.lod.levels;
    const counts = { 0: 0, 1: 0, 2: 0, 3: 0 };
    let agents = 0;
    Object.keys(s.people || {}).forEach(id => {
      const lvl = levels[id] == null ? 1 : levels[id];
      counts[lvl] = (counts[lvl] || 0) + 1;
      agents++;
    });
    const goods = {};
    (s.hero && Array.isArray(s.hero.inv) ? s.hero.inv : []).forEach(it => {
      if (!it || !it.id) return;
      goods[it.id] = (goods[it.id] || 0) + (Number(it.qty) || 0);
    });
    const resources = {
      deniers: Number((s.hero && s.hero.money && s.hero.money.deniers) || 0),
      goods: goods
    };
    sim.lod.ledger = {
      agents: agents,
      levels: counts,
      resources: resources,
      checksum: hash64(JSON.stringify(stable({ agents: agents, levels: counts, resources: resources })))
    };
    return sim.lod.ledger;
  }

  function lodLedger(s) { return ledger(s); }

  function reconcile(s) {
    const l = ledger(s);
    const total = Object.keys(s.people || {}).length;
    const sum = Object.keys(l.levels).reduce((acc, k) => acc + l.levels[k], 0);
    return {
      ok: l.agents === total && sum === total,
      agents: l.agents,
      total: total,
      sum: sum,
      drift: total ? Math.abs(l.agents - total) / total : 0,
      levels: l.levels,
      resources: l.resources,
      checksum: l.checksum
    };
  }

  function ledgerBeforeAfter(s, fn) {
    const before = JSON.parse(JSON.stringify(reconcile(s)));
    fn();
    const after = reconcile(s);
    return { before: before, after: after };
  }

  /* ---------------- офлайн-поведение ---------------- */
  let boundDoc = null;
  function bindVisibility(doc) {
    if (!doc || boundDoc === doc || typeof doc.addEventListener !== 'function') return false;
    boundDoc = doc;
    doc.addEventListener('visibilitychange', function () {
      const st = (typeof DB !== 'undefined' && DB && DB.state) ? DB.state : null;
      if (!st) return;
      if (doc.hidden) pause(st, 'hidden');
      else resume(st, 'hidden');
    });
    // Закрытие/уход со страницы: T_sim фиксируется, догона нет.
    doc.addEventListener('pagehide', function () {
      const st = (typeof DB !== 'undefined' && DB && DB.state) ? DB.state : null;
      if (st) pause(st, 'pagehide');
    });
    doc.addEventListener('pageshow', function () {
      const st = (typeof DB !== 'undefined' && DB && DB.state) ? DB.state : null;
      if (st) resume(st, 'pagehide');
    });
    return true;
  }

  function setTimeScale(s, value) {
    const sim = ensure(s);
    const v = Number(value);
    sim.timeScale = [0, 1, 4, 16].indexOf(v) >= 0 ? v : 1;
    return sim.timeScale;
  }

  // Ускорение применяется только к драйверу реального времени, не к
  // длительности действий игрока. 1 реальная секунда = 1 игровая минута
  // при timeScale=1. Игровой UI пока пошаговый; драйвер — отдельная задача.
  function wallAdvance(s, wallMs, hooks) {
    const sim = ensure(s);
    const scale = sim.timeScale == null ? 1 : sim.timeScale;
    const minutes = Math.floor(Math.max(0, Number(wallMs) || 0) / 1000 * scale);
    return advance(s, minutes, hooks);
  }

  return {
    VERSION: VERSION,
    DAY: DAY,
    WORLD_STEP: WORLD_STEP,
    LOCAL_STEP: LOCAL_STEP,
    DEMOTE_AFTER: DEMOTE_AFTER,
    tOf: tOf,
    clockOf: clockOf,
    ensure: ensure,
    advance: advance,
    stateHash: stateHash,
    recordHash: recordHash,
    lastHash: lastHash,
    hash64: hash64,
    stable: stable,
    rng: rng,
    fork: fork,
    pause: pause,
    resume: resume,
    isPaused: isPaused,
    bindVisibility: bindVisibility,
    setTimeScale: setTimeScale,
    wallAdvance: wallAdvance,
    touchPerson: touchPerson,
    touchPlace: touchPlace,
    lodTick: lodTick,
    ledger: ledger,
    reconcile: reconcile,
    ledgerBeforeAfter: ledgerBeforeAfter,
    reset: function (s) { s.sim = null; return ensure(s); }
  };
})();
