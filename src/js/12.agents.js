/* 12. АГЕНТЫ: население города и LOD (Phase 2, интеграция).
   600 жителей существуют в одном состоянии; расчёт идёт по уровням:
   L0 20 (сцена), L1 +40 (детально), L2 +140 (тёплый, шаг 3 ч),
   L3 остальные (фон, суточный шаг).  Уровень меняет только частоту
   расчёта, но не стирает состояние персонажа.

   Детерминизм: только потоки `npc`/`economy`; обходы — по id.
   События уровня — личная память (8 записей), а не общая хроника. */
const AGENTS = (() => {
  const VERSION = 2;
  const HOUR = 60;
  const DAY = 1440;
  const POP_DEFAULT = 20;
  const POP_MAX = 600;
  const L0_MAX = 20;
  const L1_MAX = 60;
  const L2_MAX = 200;
  const MEMORY_CAP = 8;
  const DAILY_CAP = 40;

  const BASE_GENERATED = [
    { id: 'n14', name: 'Maarten', role: 'baker', work: 'market', home: 'begijnhof', pay: 22 },
    { id: 'n15', name: 'Sander', role: 'smith', work: 'market', home: 'gates', pay: 26 },
    { id: 'n16', name: 'Lotte', role: 'maid', work: 'tavern', home: 'tavern', pay: 14 },
    { id: 'n17', name: 'Willemijn', role: 'apprentice', work: 'weavers', home: 'begijnhof', pay: 18 },
    { id: 'n18', name: 'Dirk', role: 'fisherman', work: 'wharf', home: 'wharf', pay: 24 },
    { id: 'n19', name: 'Aeltje', role: 'carter', work: 'gates', home: 'gates', pay: 20 },
    { id: 'n20', name: 'Mette', role: 'washerwoman', work: 'fullers', home: 'begijnhof', pay: 16 }
  ];
  const NAMES = ['Jan', 'Bram', 'Dirk', 'Willem', 'Pieter', 'Claas', 'Hendrik', 'Rutger',
    'Aeltje', 'Mette', 'Lotte', 'Willemijn', 'Griet', 'Katelijne', 'Aleid', 'Sofie'];
  const ROLES = ['weaver', 'fuller', 'dyer', 'porter', 'baker', 'fisher', 'carter',
    'maid', 'apprentice', 'cloth worker', 'brewer', 'cooper', 'mason', 'gardener', 'cook', 'servant'];

  const DEFAULT_SCHEDULE = { workStart: 8, workEnd: 18, sleepStart: 22, sleepEnd: 6 };
  const ROLE_SCHEDULE = {
    'tavern keeper': { workStart: 10, workEnd: 22, sleepStart: 23, sleepEnd: 7 },
    maid: { workStart: 8, workEnd: 20, sleepStart: 22, sleepEnd: 6 },
    'toll collector': { workStart: 8, workEnd: 20, sleepStart: 22, sleepEnd: 6 },
    'member of the town council': { workStart: 9, workEnd: 17, sleepStart: 23, sleepEnd: 7 }
  };

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function hourOf(T) { return Math.floor((((T % DAY) + DAY) % DAY) / HOUR); }
  function inWindow(h, start, end) {
    if (start === end) return true;
    return start < end ? (h >= start && h < end) : (h >= start || h < end);
  }

  function homeFor(id, role, place) {
    if (role === 'tavern keeper' || role === 'maid') return 'tavern';
    if (role === 'member of the town council') return 'belfry';
    if (/toll|guard/i.test(role)) return 'gates';
    if (/begijn|beguine/i.test(role)) return 'begijnhof';
    if (place === 'church') return 'church';
    return 'begijnhof';
  }

  function workFor(id, role, place) {
    const p = (typeof DATA !== 'undefined' && DATA.places) ? DATA.places[place] : null;
    if (p && p.work) return place;
    if (role === 'tavern keeper' || role === 'maid') return 'tavern';
    if (role === 'cloth broker' || role === 'English merchant') return 'clothhall';
    if (role === 'member of the town council') return 'belfry';
    if (/toll|guard/i.test(role)) return 'gates';
    if (/weaver|apprentice|cloth/i.test(role)) return 'weavers';
    if (/fuller|washer/i.test(role)) return 'fullers';
    if (/dyer/i.test(role)) return 'dyeworks';
    if (/porter|foreman|fisher/i.test(role)) return 'wharf';
    if (/baker|market|brewer|cooper|mason|gardener|cook|servant/i.test(role)) return 'market';
    return 'market';
  }

  function payFor(work, fallback) {
    const p = (typeof DATA !== 'undefined' && DATA.places) ? DATA.places[work] : null;
    const pay = p && p.work && p.work.pay;
    return Math.max(12, Number(pay) || Number(fallback) || 20);
  }

  function generatedAt(i) {
    const base = BASE_GENERATED[i];
    if (base) return Object.assign({}, base);
    const role = ROLES[i % ROLES.length];
    const work = workFor('', role, 'market');
    return {
      id: 'n' + (14 + i),
      name: NAMES[i % NAMES.length] + ' ' + (14 + i),
      role: role,
      work: work,
      home: homeFor('', role, work),
      pay: 14 + (i % 5) * 3
    };
  }

  function addEvent(a, type, data) {
    if (!a.memory) a.memory = [];
    a.memory.push(Object.assign({ t: a.T, type: type }, data || {}));
    if (a.memory.length > MEMORY_CAP) a.memory.splice(0, a.memory.length - MEMORY_CAP);
  }

  // Общий журнал событий: кто, что, где, когда, какие ресурсы и кто видел.
  // Память жителя получают только участники и свидетели этого места.
  function remember(a, rec) {
    if (!a || !a.alive) return;
    if (!a.memory) a.memory = [];
    a.memory.push({ t: rec.t, type: rec.type, eventId: rec.id, place: rec.place });
    if (a.memory.length > MEMORY_CAP) a.memory.splice(0, a.memory.length - MEMORY_CAP);
  }

  function event(state, data) {
    const ag = ensure(state);
    if (!ag.journal) ag.journal = [];
    if (ag.eventSeq == null) ag.eventSeq = 0;
    const all = ids(state).map(id => ag.list[id]);
    const actors = (data.actors || []).slice();
    const atPlace = all.filter(a => a.alive && a.place === data.place).sort((a, b) => a.id < b.id ? -1 : 1);
    const witnesses = [];
    const seen = {};
    atPlace.forEach(a => {
      if (witnesses.length >= 20) return;
      if (seen[a.id]) return;
      seen[a.id] = true;
      witnesses.push(a.id);
    });
    const rec = {
      id: 'ev' + (++ag.eventSeq),
      t: SIM.ensure(state).T,
      type: data.type,
      place: data.place,
      actors: actors,
      resources: data.resources || {},
      witnesses: witnesses,
      note: data.note || ''
    };
    // Архив — первоисточник; журнал можно резать, архив — нет.
    if (typeof ARCHIVE !== 'undefined' && ARCHIVE && typeof ARCHIVE.append === 'function') {
      try {
        const ar = ARCHIVE.append(state, rec);
        if (!ar || ar.ok === false) ag.archiveIssue = { id: rec.id, reason: (ar && ar.error) || 'append failed' };
      } catch (err) {
        ag.archiveIssue = { id: rec.id, reason: (err && err.message) || 'append failed' };
      }
    }
    ag.journal.push(rec);
    if (ag.journal.length > 1200) ag.journal.splice(0, ag.journal.length - 1200);
    const touched = {};
    actors.concat(witnesses).forEach(id => {
      if (touched[id]) return;
      touched[id] = true;
      remember(ag.list[id], rec);
    });
    // Общий индекс — проекция события, а не второй источник правды.
    // В headless-проверках INDEX не загружен; тогда работает только журнал.
    try {
      if (typeof INDEX !== 'undefined' && INDEX && typeof INDEX.add === 'function' && state.run) {
        const names = actors.map(id => ag.list[id] && ag.list[id].name).filter(Boolean);
        INDEX.add({
          id: 'ag-' + rec.id,
          run: state.run,
          t: rec.t,
          type: rec.type,
          place: rec.place,
          action: rec.type + (rec.place ? ' · ' + rec.place : ''),
          personIds: actors.slice(),
          peopleRu: names,
          witnesses: witnesses.slice(),
          visibility: witnesses.length ? 'witness' : 'public',
          source: 'agent',
          truth: 'true'
        }, state).catch(function () { });
      }
    } catch (err) { /* индекс — каталог, не библиотека */ }
    return rec;
  }

  function makeAgent(state, id, name, role, work, home, seed) {
    const rng = SIM.rng(state, 'npc');
    const schedule = ROLE_SCHEDULE[role] || DEFAULT_SCHEDULE;
    return {
      id: id, name: name, role: role, work: work, home: home, place: home,
      level: 1, alive: true,
      money: 8 + rng.int(13),
      wage: Math.max(1, Math.round(payFor(work, seed.pay) / 8)),
      earned: 0, spent: 0,
      needs: {
        satiety: 55 + rng.int(30), hydration: 50 + rng.int(35),
        rest: 55 + rng.int(35), warmth: 45 + rng.int(30),
        health: 85 + rng.int(15), morale: 45 + rng.int(30)
      },
      schedule: schedule, sleeping: false,
      relations: {},
      workHours: 0, meals: 0, drinks: 0, sleepHours: 0, socials: 0, moves: 0, days: 0,
      actions: { sleep: 0, eat: 0, drink: 0, work: 0, social: 0, idle: 0 },
      memory: [], lastAction: '', intent: 'idle',
      lastStepT: state.sim ? state.sim.T : 0,
      lastSeen: state.sim ? state.sim.T : 0,
      importance: 0
    };
  }

  function ensure(state, count) {
    if (!state || typeof state !== 'object') return null;
    const desired = clamp(Number(count) || (state.agents && state.agents.population) || POP_DEFAULT, 1, POP_MAX);
    if (state.agents && state.agents.v === VERSION) {
      const ag = state.agents;
      if (ag.population < desired) {
        const npcs = (typeof DATA !== 'undefined' && DATA.npcs) ? DATA.npcs : {};
        for (let i = 0; i < desired - 13; i++) {
          const g = generatedAt(i);
          if (!ag.list[g.id]) ag.list[g.id] = makeAgent(state, g.id, g.name, g.role, g.work, g.home, { pay: g.pay });
        }
        ag.population = desired;
      }
      return ag;
    }

    // Первый запуск (или старый v1 без LOD-полей): строим реестр заново.
    const npcs = (typeof DATA !== 'undefined' && DATA.npcs) ? DATA.npcs : {};
    const list = {};
    Object.keys(npcs).sort().forEach(id => {
      const n = npcs[id];
      const work = workFor(id, n.role, n.place);
      list[id] = makeAgent(state, id, n.name, n.role, work, homeFor(id, n.role, n.place), { pay: n.pay });
    });
    for (let i = 0; i < desired - 13; i++) {
      const g = generatedAt(i);
      list[g.id] = makeAgent(state, g.id, g.name, g.role, g.work, g.home, { pay: g.pay });
    }
    state.agents = {
      v: VERSION, population: desired, list: list,
      T: state.sim ? state.sim.T : 0, lastStep: null, lastLod: null, focus: null,
      lod: { focus: null, levels: { 0: 0, 1: 0, 2: 0, 3: 0 }, transitions: 0, promotions: 0, demotions: 0 },
      daily: []
    };
    return state.agents;
  }

  function ids(state) { return Object.keys(ensure(state).list).sort(); }

  // Новая экономика предприятий (15.firms.js) имеет приоритет; старый
  // хлебный контур 13.econ.js остаётся для эталонного economy30.mjs.
  function economyFor(state) {
    if (typeof ECON2 !== 'undefined' && ECON2) return ECON2;
    if (typeof ECON !== 'undefined' && ECON) return ECON;
    return null;
  }

  function setLevel(state, id, level) {
    const a = ensure(state).list[id];
    if (!a) return false;
    a.level = level;
    return true;
  }

  function lodTick(state, focus) {
    const ag = ensure(state);
    const f = focus || state.place || ag.focus || 'market';
    const all = ids(state).map(id => ag.list[id]);
    const ordered = all.slice().sort((a, b) => {
      const an = a.place === f ? 0 : 1;
      const bn = b.place === f ? 0 : 1;
      if (an !== bn) return an - bn;
      if (b.lastSeen !== a.lastSeen) return b.lastSeen - a.lastSeen;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
    let transitions = 0, promotions = 0, demotions = 0;
    const levels = { 0: 0, 1: 0, 2: 0, 3: 0 };
    ordered.forEach((a, i) => {
      const next = i < L0_MAX ? 0 : (i < L1_MAX ? 1 : (i < L2_MAX ? 2 : 3));
      if (a.level !== next) {
        transitions++;
        if (next < a.level) promotions++; else demotions++;
      }
      a.level = next;
      levels[next]++;
    });
    ag.focus = f;
    ag.lastLod = state.sim ? state.sim.T : 0;
    const prev = ag.lod || {};
    ag.lod = {
      focus: f, levels: levels, transitions: transitions,
      promotions: promotions, demotions: demotions,
      totalTransitions: (prev.totalTransitions || 0) + transitions,
      totalPromotions: (prev.totalPromotions || 0) + promotions,
      totalDemotions: (prev.totalDemotions || 0) + demotions
    };
    return ag.lod;
  }

  function payTo(state, buyer, venue, amount) {
    const sellerId = venue === 'tavern' ? 'katelijne' : 'griet';
    const seller = ensure(state).list[sellerId];
    if (seller && seller.id !== buyer.id && seller.alive && seller.place === venue) {
      seller.money += amount;
      seller.earned += amount;
    }
    buyer.spent += amount;
  }

  function moveTo(state, a, place) {
    if (!place || a.place === place) return;
    a.place = place;
    a.moves++;
  }

  function eat(state, a, venue) {
    const econ = economyFor(state);
    const cost = venue === 'tavern' ? 4 : 3;
    moveTo(state, a, venue);
    if (econ) {
      const sale = econ.buyBread(state, a, venue, 1);
      if (!sale.ok) {
        a.needs.morale = clamp(a.needs.morale - 1, 0, 100);
        a.actions.idle++;
        a.lastAction = 'hungry';
        a.intent = 'eat';
        addEvent(a, 'no-food', { venue: venue, reason: sale.reason });
        return;
      }
    } else if (a.money >= cost) {
      a.money -= cost;
      payTo(state, a, venue, cost);
    } else {
      a.money = 0;
      a.needs.morale = clamp(a.needs.morale - 1, 0, 100);
    }
    a.needs.satiety = clamp(a.needs.satiety + 42, 0, 100);
    a.needs.hydration = clamp(a.needs.hydration + 12, 0, 100);
    a.needs.morale = clamp(a.needs.morale + 2, 0, 100);
    a.meals++;
    a.actions.eat++;
    a.lastAction = 'eat';
    a.intent = 'eat';
    addEvent(a, 'eat', { venue: venue, cost: cost });
  }

  function drink(state, a) {
    moveTo(state, a, 'tavern');
    const econ = economyFor(state);
    if (!econ && a.money >= 1) { a.money -= 1; payTo(state, a, 'tavern', 1); }
    a.needs.hydration = clamp(a.needs.hydration + 45, 0, 100);
    a.drinks++;
    a.actions.drink++;
    a.lastAction = 'drink';
    a.intent = 'drink';
    addEvent(a, 'drink', {});
  }

  function sleep(state, a) {
    moveTo(state, a, a.home);
    a.sleeping = true;
    a.lastAction = 'sleep';
    a.intent = 'sleep';
  }

  function work(state, a, dt) {
    const h = Math.max(1, Math.round(dt || 1));
    const econ = economyFor(state);
    moveTo(state, a, a.work);
    let paid;
    if (econ) {
      paid = econ.payWage(state, a, h);
    } else {
      paid = a.wage * h;
      a.money += paid;
      a.earned += paid;
    }
    a.workHours += h;
    a.actions.work += h;
    a.needs.morale = clamp(a.needs.morale + (econ ? (paid > 0 ? 0.5 : -1) : 0.5) * h, 0, 100);
    a.lastAction = 'work';
    a.intent = 'work';
    addEvent(a, 'work', { pay: paid });
  }

  function socialize(state, a, hour) {
    const ag = ensure(state);
    const place = hour >= 17 || hour < 3 ? 'tavern' : 'market';
    moveTo(state, a, place);
    const others = ids(state).filter(id => id !== a.id && ag.list[id].alive && !ag.list[id].sleeping && ag.list[id].place === place);
    if (!others.length) {
      a.needs.morale = clamp(a.needs.morale - 0.5, 0, 100);
      a.actions.idle++;
      a.lastAction = 'idle';
      a.intent = 'idle';
      return;
    }
    const rng = SIM.rng(state, 'npc');
    const other = ag.list[others[rng.int(others.length)]];
    const delta = 1 + rng.int(2);
    a.relations[other.id] = clamp((a.relations[other.id] || 0) + delta, -100, 100);
    other.relations[a.id] = clamp((other.relations[a.id] || 0) + delta, -100, 100);
    a.needs.morale = clamp(a.needs.morale + 1, 0, 100);
    other.needs.morale = clamp(other.needs.morale + 1, 0, 100);
    a.socials++;
    a.actions.social++;
    a.lastAction = 'social';
    a.intent = 'social';
    addEvent(a, 'social', { with: other.id, delta: delta });
  }

  function advanceNeeds(a, sleeping, dt) {
    const n = a.needs;
    n.satiety = clamp(n.satiety - 2.8 * dt, 0, 100);
    n.hydration = clamp(n.hydration - 4.2 * dt, 0, 100);
    if (sleeping) n.rest = clamp(n.rest + 10 * dt, 0, 100);
    else n.rest = clamp(n.rest - 2.2 * dt, 0, 100);
    if (sleeping || a.place === a.home) n.warmth = clamp(n.warmth + 1.5 * dt, 0, 100);
    else n.warmth = clamp(n.warmth - 0.15 * dt, 0, 100);
    if (n.satiety > 30 && n.hydration > 30 && n.rest > 20 && n.warmth > 20) {
      n.health = clamp(n.health + 0.2 * dt, 0, 100);
    }
    if (n.satiety <= 0) { n.health = clamp(n.health - 2.5 * dt, 0, 100); n.morale = clamp(n.morale - 1 * dt, 0, 100); }
    if (n.hydration <= 0) n.health = clamp(n.health - 4 * dt, 0, 100);
    if (n.rest <= 0) n.morale = clamp(n.morale - 1 * dt, 0, 100);
    if (n.warmth <= 0) n.health = clamp(n.health - 1 * dt, 0, 100);
  }

  function stepOne(state, a, hour, dt) {
    dt = dt || 1;
    const wasSleeping = a.sleeping && inWindow(hour, a.schedule.sleepStart, a.schedule.sleepEnd);
    advanceNeeds(a, wasSleeping, dt);

    if (a.needs.health <= 0) {
      a.alive = false;
      a.deathT = a.T;
      addEvent(a, 'die', {});
      return;
    }

    if (a.needs.satiety < 12 || a.needs.hydration < 10) {
      a.sleeping = false;
      if (a.needs.satiety < 12) eat(state, a, a.money >= 4 ? 'tavern' : a.home);
      if (a.needs.hydration < 10) drink(state, a);
      return;
    }

    if (a.sleeping) {
      if (!inWindow(hour, a.schedule.sleepStart, a.schedule.sleepEnd)) {
        a.sleeping = false;
      } else {
        a.sleepHours += dt;
        a.actions.sleep += dt;
        a.lastAction = 'sleep';
        a.intent = 'sleep';
        return;
      }
    }

    if (inWindow(hour, a.schedule.sleepStart, a.schedule.sleepEnd) && a.needs.rest < 92) {
      sleep(state, a);
      return;
    }

    const mealHour = (hour === 7 || hour === 12 || hour === 19);
    if (mealHour && a.needs.satiety < 78) { eat(state, a, a.money >= 4 ? 'tavern' : a.home); return; }
    if (a.needs.hydration < 55) { drink(state, a); return; }

    if (inWindow(hour, a.schedule.workStart, a.schedule.workEnd)) {
      work(state, a, dt);
      return;
    }
    socialize(state, a, hour);
  }

  // L2/L3: один агрегированный блок вместо почасового решения.
  function coarseStep(state, a, hour, T, hours) {
    const h = clamp(Math.round(hours || 1), 1, 24);
    const econ = economyFor(state);
    a.T = T;
    // Дробим крупный блок: нельзя вычесть суточный голод до того, как
    // персонаж успел поесть. Внутри блока — те же правила, но крупным шагом.
    const blocks = Math.max(1, Math.ceil(h / 8));
    const per = h / blocks;
    const mealCost = 4;
    for (let b = 0; b < blocks; b++) {
      advanceNeeds(a, false, per);
      if (a.needs.health <= 0) {
        a.alive = false;
        a.deathT = T;
        addEvent(a, 'die', {});
        return;
      }
      let fed = true;
      if (econ) {
        fed = econ.buyBread(state, a, 'tavern', 1).ok;
      } else if (a.money >= mealCost) {
        a.money -= mealCost;
        payTo(state, a, 'tavern', mealCost);
      } else {
        a.money = 0;
        a.needs.morale = clamp(a.needs.morale - 1, 0, 100);
        // старый офлайн-режим: еда всё равно считается, иначе 20-агентный
        // эксперимент менял бы эталон; в экономике сытость только за хлеб.
      }
      if (!econ || fed) {
        a.needs.satiety = clamp(a.needs.satiety + 42, 0, 100);
        a.meals++;
      }
      if (econ && !fed) {
        a.actions.idle++;
        addEvent(a, 'no-food', { venue: 'tavern' });
      }
      a.needs.hydration = clamp(a.needs.hydration + 45, 0, 100);
      a.drinks++;
    }

    const slept = clamp(Math.round(h / 3), 1, 10);
    a.sleepHours += slept;
    a.needs.rest = clamp(a.needs.rest + 10 * slept, 0, 100);

    const worked = clamp(Math.round(h / 3), 1, 10);
    a.workHours += worked;
    if (econ) {
      econ.payWage(state, a, worked);
    } else {
      a.money += a.wage * worked;
      a.earned += a.wage * worked;
    }
    a.place = worked >= 4 ? a.work : a.home;
    a.sleeping = false;
    a.lastAction = 'coarse';
    a.intent = 'coarse';
    a.importance = (a.importance || 0) + 1;
    a.lastSeen = T;
    addEvent(a, 'coarse', { hours: h, meals: blocks });
  }

  function step(state, T, opts) {
    opts = opts || {};
    const ag = ensure(state, opts.population);
    if (ag.lastStep === T) return ag;
    ag.lastStep = T;
    if (ag.T == null) ag.T = T;
    const hour = hourOf(T);

    ids(state).forEach(id => {
      const a = ag.list[id];
      a.T = T;
      if (!a.alive) return;
      const due = a.level <= 1 ||
        (a.level === 2 && T % 180 === 0) ||
        (a.level === 3 && T % 1440 === 0);
      if (!due) return;

      const gap = Math.max(1, Math.round((T - (a.lastStepT == null ? T : a.lastStepT)) / HOUR));
      if (a.level >= 2 || gap > 1) {
        coarseStep(state, a, hour, T, Math.min(gap, 24));
      } else {
        stepOne(state, a, hour, 1);
        a.importance = (a.importance || 0) + 1;
        a.lastSeen = T;
      }
      a.lastStepT = T;
    });

    if (T % DAY === 0) {
      const alive = ids(state).map(id => ag.list[id]).filter(a => a.alive);
      alive.forEach(a => a.days++);
      const snap = {
        day: Math.floor(T / DAY) + 1, alive: alive.length,
        byLevel: {}, needs: {},
        money: alive.reduce((s, a) => s + a.money, 0),
        worked: alive.reduce((s, a) => s + a.workHours, 0),
        socials: alive.reduce((s, a) => s + a.socials, 0)
      };
      [0, 1, 2, 3].forEach(l => { snap.byLevel[l] = alive.filter(a => a.level === l).length; });
      ['satiety', 'hydration', 'rest', 'health', 'morale'].forEach(k => {
        snap.needs[k] = alive.length ? Math.round(alive.reduce((s, a) => s + a.needs[k], 0) / alive.length * 10) / 10 : 0;
      });
      ag.daily.push(snap);
      if (ag.daily.length > DAILY_CAP) ag.daily.splice(0, ag.daily.length - DAILY_CAP);
    }
    return ag;
  }

  function ledger(state) {
    const ag = ensure(state);
    const list = ids(state).map(id => ag.list[id]);
    const alive = list.filter(a => a.alive);
    const sums = { satiety: 0, hydration: 0, rest: 0, warmth: 0, health: 0, morale: 0 };
    alive.forEach(a => Object.keys(sums).forEach(k => { sums[k] += a.needs[k]; }));
    return {
      agents: list.length, alive: alive.length,
      money: alive.reduce((s, a) => s + a.money, 0),
      needs: sums,
      meals: alive.reduce((s, a) => s + a.meals, 0),
      workHours: alive.reduce((s, a) => s + a.workHours, 0)
    };
  }

  function summary(state) {
    const ag = ensure(state);
    const list = ids(state).map(id => ag.list[id]);
    const alive = list.filter(a => a.alive);
    const sums = {};
    ['satiety', 'hydration', 'rest', 'warmth', 'health', 'morale'].forEach(k => {
      sums[k] = alive.length ? alive.reduce((s, a) => s + a.needs[k], 0) / alive.length : 0;
    });
    let pairs = 0, relSum = 0;
    const seen = {};
    list.forEach(a => Object.keys(a.relations).sort().forEach(other => {
      const key = a.id < other ? a.id + '|' + other : other + '|' + a.id;
      if (seen[key]) return;
      seen[key] = true;
      pairs++;
      relSum += a.relations[other];
    }));
    return {
      days: Math.floor((SIM.ensure(state).T - (ag.T || 0)) / DAY),
      T: SIM.ensure(state).T,
      agents: list.length, alive: alive.length, dead: list.length - alive.length,
      levels: { 0: alive.filter(a => a.level === 0).length, 1: alive.filter(a => a.level === 1).length, 2: alive.filter(a => a.level === 2).length, 3: alive.filter(a => a.level === 3).length },
      lod: ag.lod,
      needsAvg: sums,
      money: { total: alive.reduce((s, a) => s + a.money, 0), min: alive.length ? Math.min.apply(null, alive.map(a => a.money)) : 0, max: alive.length ? Math.max.apply(null, alive.map(a => a.money)) : 0 },
      economy: { earned: alive.reduce((s, a) => s + a.earned, 0), spent: alive.reduce((s, a) => s + a.spent, 0) },
      workHours: alive.reduce((s, a) => s + a.workHours, 0),
      meals: alive.reduce((s, a) => s + a.meals, 0),
      drinks: alive.reduce((s, a) => s + a.drinks, 0),
      sleepHours: alive.reduce((s, a) => s + a.sleepHours, 0),
      socials: alive.reduce((s, a) => s + a.socials, 0),
      relations: { pairs: pairs, average: pairs ? relSum / pairs : 0 },
      memoryEvents: list.reduce((s, a) => s + (a.memory ? a.memory.length : 0), 0),
      maxNeedDeficit: alive.length ? Math.max.apply(null, alive.map(a => 100 - Math.min(a.needs.satiety, a.needs.hydration, a.needs.rest, a.needs.health))) : 100,
      daily: ag.daily.slice(),
      hash: SIM.stateHash(state)
    };
  }

  return {
    VERSION: VERSION,
    POP_MAX: POP_MAX,
    L0_MAX: L0_MAX, L1_MAX: L1_MAX, L2_MAX: L2_MAX,
    ensure: ensure, ids: ids, step: step, lodTick: lodTick,
    setLevel: setLevel, summary: summary, ledger: ledger, event: event,
    count: function (state) { return ids(state).length; }
  };
})();
