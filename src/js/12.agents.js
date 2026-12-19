/* 12. АГЕНТЫ: автономные жители (Phase 2, первый эксперимент).
   20 NPC, у каждого дом, работа, деньги, потребности и отношения.
   Шаг — час мира; решение — простое utility-правило, без сложной
   экономики и без ИИ-режиссёра.

   Детерминизм: только потоки `npc` и `economy`; все обходы — по
   отсортированным id. Модуль не вызывается игровым циклом Phase 1:
   сначала доказываем поведение headless, потом подключаем к сцене. */
const AGENTS = (() => {
  const VERSION = 1;
  const HOUR = 60;
  const DAY = 1440;
  const EVENT_CAP = 400;
  const DAILY_CAP = 40;

  const GENERATED = [
    { id: 'n14', name: 'Maarten', role: 'baker', work: 'market', home: 'begijnhof', pay: 22 },
    { id: 'n15', name: 'Sander', role: 'smith', work: 'market', home: 'gates', pay: 26 },
    { id: 'n16', name: 'Lotte', role: 'maid', work: 'tavern', home: 'tavern', pay: 14 },
    { id: 'n17', name: 'Willemijn', role: 'apprentice', work: 'weavers', home: 'begijnhof', pay: 18 },
    { id: 'n18', name: 'Dirk', role: 'fisherman', work: 'wharf', home: 'wharf', pay: 24 },
    { id: 'n19', name: 'Aeltje', role: 'carter', work: 'gates', home: 'gates', pay: 20 },
    { id: 'n20', name: 'Mette', role: 'washerwoman', work: 'fullers', home: 'begijnhof', pay: 16 }
  ];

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
    if (/weaver|apprentice/i.test(role)) return 'weavers';
    if (/fuller|washer/i.test(role)) return 'fullers';
    if (/dyer/i.test(role)) return 'dyeworks';
    if (/porter|foreman|fisher/i.test(role)) return 'wharf';
    if (/baker|market/i.test(role)) return 'market';
    return 'market';
  }

  function payFor(work, fallback) {
    const p = (typeof DATA !== 'undefined' && DATA.places) ? DATA.places[work] : null;
    const pay = p && p.work && p.work.pay;
    return Math.max(12, Number(pay) || Number(fallback) || 20);
  }

  function addEvent(a, type, data) {
    a.events.push(Object.assign({ t: a.T, type: type }, data || {}));
    if (a.events.length > EVENT_CAP) a.events.splice(0, a.events.length - EVENT_CAP);
  }

  function makeAgent(state, id, name, role, work, home, seed) {
    const rng = SIM.rng(state, 'npc');
    const pay = payFor(work, seed.pay);
    const schedule = ROLE_SCHEDULE[role] || DEFAULT_SCHEDULE;
    return {
      id: id,
      name: name,
      role: role,
      work: work,
      home: home,
      place: home,
      level: 1,
      alive: true,
      money: 8 + rng.int(13),
      wage: Math.max(1, Math.round(pay / 8)),
      earned: 0,
      spent: 0,
      needs: {
        satiety: 55 + rng.int(30),
        hydration: 50 + rng.int(35),
        rest: 55 + rng.int(35),
        warmth: 45 + rng.int(30),
        health: 85 + rng.int(15),
        morale: 45 + rng.int(30)
      },
      schedule: schedule,
      sleeping: false,
      relations: {},
      workHours: 0,
      meals: 0,
      drinks: 0,
      sleepHours: 0,
      socials: 0,
      moves: 0,
      days: 0,
      actions: { sleep: 0, eat: 0, drink: 0, work: 0, social: 0, idle: 0 },
      events: [],
      lastAction: ''
    };
  }

  function ensure(state) {
    if (!state || typeof state !== 'object') return null;
    if (state.agents && state.agents.v === VERSION) return state.agents;
    const npcs = (typeof DATA !== 'undefined' && DATA.npcs) ? DATA.npcs : {};
    const list = {};
    Object.keys(npcs).sort().forEach(id => {
      const n = npcs[id];
      const work = workFor(id, n.role, n.place);
      list[id] = makeAgent(state, id, n.name, n.role, work, homeFor(id, n.role, n.place), { pay: n.pay });
    });
    GENERATED.forEach(g => {
      list[g.id] = makeAgent(state, g.id, g.name, g.role, g.work, g.home, { pay: g.pay });
    });
    state.agents = {
      v: VERSION,
      list: list,
      T: state.sim ? state.sim.T : 0,
      lastStep: null,
      events: [],
      daily: [],
      totals: { work: 0, eat: 0, drink: 0, sleep: 0, social: 0 }
    };
    return state.agents;
  }

  function ids(state) { return Object.keys(ensure(state).list).sort(); }

  function setLevel(state, id, level) {
    const a = ensure(state).list[id];
    if (!a) return false;
    a.level = level;
    return true;
  }

  function payTo(state, buyer, venue, amount) {
    // Деньги еды переходят хозяину таверны/рынка, а не исчезают.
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
    addEvent(a, 'move', { to: place });
  }

  function eat(state, a, venue) {
    const cost = venue === 'tavern' ? 4 : 3;
    moveTo(state, a, venue);
    if (a.money >= cost) {
      a.money -= cost;
      payTo(state, a, venue, cost);
    } else {
      a.money = 0;
      a.needs.morale = clamp(a.needs.morale - 1, 0, 100);
      addEvent(a, 'free-meal', { venue: venue });
    }
    a.needs.satiety = clamp(a.needs.satiety + 42, 0, 100);
    a.needs.hydration = clamp(a.needs.hydration + 12, 0, 100);
    a.needs.morale = clamp(a.needs.morale + 2, 0, 100);
    a.meals++;
    a.actions.eat++;
    a.lastAction = 'eat';
    addEvent(a, 'eat', { venue: venue, cost: cost });
  }

  function drink(state, a) {
    moveTo(state, a, 'tavern');
    const cost = 1;
    if (a.money >= cost) { a.money -= cost; payTo(state, a, 'tavern', cost); }
    a.needs.hydration = clamp(a.needs.hydration + 45, 0, 100);
    a.drinks++;
    a.actions.drink++;
    a.lastAction = 'drink';
    addEvent(a, 'drink', { cost: cost });
  }

  function sleep(state, a, hour) {
    moveTo(state, a, a.home);
    a.sleeping = true;
    a.lastAction = 'sleep';
    addEvent(a, 'sleep', {});
  }

  function work(state, a) {
    moveTo(state, a, a.work);
    a.money += a.wage;
    a.earned += a.wage;
    a.workHours++;
    a.actions.work++;
    a.needs.morale = clamp(a.needs.morale + 0.5, 0, 100);
    a.lastAction = 'work';
    addEvent(a, 'work', { pay: a.wage });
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
    addEvent(a, 'social', { with: other.id, delta: delta });
  }

  function decayNeeds(a, sleeping) {
    const n = a.needs;
    n.satiety = clamp(n.satiety - 2.8, 0, 100);
    n.hydration = clamp(n.hydration - 4.2, 0, 100);
    if (sleeping) n.rest = clamp(n.rest + 10, 0, 100);
    else n.rest = clamp(n.rest - 2.2, 0, 100);
    if (sleeping || a.place === a.home) n.warmth = clamp(n.warmth + 1.5, 0, 100);
    else n.warmth = clamp(n.warmth - 0.15, 0, 100);
    if (n.satiety > 30 && n.hydration > 30 && n.rest > 20 && n.warmth > 20) {
      n.health = clamp(n.health + 0.2, 0, 100);
    }
    if (n.satiety <= 0) { n.health = clamp(n.health - 2.5, 0, 100); n.morale = clamp(n.morale - 1, 0, 100); }
    if (n.hydration <= 0) n.health = clamp(n.health - 4, 0, 100);
    if (n.rest <= 0) n.morale = clamp(n.morale - 1, 0, 100);
    if (n.warmth <= 0) n.health = clamp(n.health - 1, 0, 100);
  }

  function summary(state) {
    const ag = ensure(state);
    const list = ids(state).map(id => ag.list[id]);
    const alive = list.filter(a => a.alive);
    const sums = {};
    ['satiety', 'hydration', 'rest', 'warmth', 'health', 'morale'].forEach(k => {
      sums[k] = alive.length ? alive.reduce((s, a) => s + a.needs[k], 0) / alive.length : 0;
    });
    const money = alive.reduce((s, a) => s + a.money, 0);
    const earnings = alive.reduce((s, a) => s + a.earned, 0);
    const spending = alive.reduce((s, a) => s + a.spent, 0);
    let pairs = 0;
    let relSum = 0;
    const seen = {};
    list.forEach(a => Object.keys(a.relations).sort().forEach(other => {
      const key = a.id < other ? a.id + '|' + other : other + '|' + a.id;
      if (seen[key]) return;
      seen[key] = true;
      pairs++;
      relSum += a.relations[other];
    }));
    return {
      days: Math.floor((SIM.ensure(state).T - (state.agents && state.agents.T || 0)) / DAY),
      T: SIM.ensure(state).T,
      agents: list.length,
      alive: alive.length,
      dead: list.length - alive.length,
      needsAvg: sums,
      money: { total: money, min: alive.length ? Math.min.apply(null, alive.map(a => a.money)) : 0, max: alive.length ? Math.max.apply(null, alive.map(a => a.money)) : 0 },
      economy: { earned: earnings, spent: spending },
      workHours: alive.reduce((s, a) => s + a.workHours, 0),
      meals: alive.reduce((s, a) => s + a.meals, 0),
      drinks: alive.reduce((s, a) => s + a.drinks, 0),
      sleepHours: alive.reduce((s, a) => s + a.sleepHours, 0),
      socials: alive.reduce((s, a) => s + a.socials, 0),
      relations: { pairs: pairs, average: pairs ? relSum / pairs : 0 },
      maxNeedDeficit: alive.length ? Math.max.apply(null, alive.map(a => 100 - Math.min(a.needs.satiety, a.needs.hydration, a.needs.rest, a.needs.health))) : 100,
      daily: ag.daily.slice(),
      events: list.reduce((s, a) => s + a.events.length, 0),
      hash: SIM.stateHash(state)
    };
  }

  function step(state, T) {
    const ag = ensure(state);
    if (ag.lastStep === T) return ag;      // шаг ровно один раз
    ag.lastStep = T;
    if (ag.T == null) ag.T = T;
    const hour = hourOf(T);
    const all = ag.list;

    ids(state).forEach(id => {
      const a = all[id];
      a.T = T;
      if (!a.alive) return;
      const sleeping = a.sleeping && inWindow(hour, a.schedule.sleepStart, a.schedule.sleepEnd);
      decayNeeds(a, sleeping);

      // Смерть только от нужд, не случайная.
      if (a.needs.health <= 0) {
        a.alive = false;
        a.deathT = T;
        addEvent(a, 'die', {});
        return;
      }

      // Экстренная еда/вода важнее сна.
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
          a.sleepHours++;
          a.actions.sleep++;
          a.lastAction = 'sleep';
          return;
        }
      }

      if (inWindow(hour, a.schedule.sleepStart, a.schedule.sleepEnd) && a.needs.rest < 92) {
        sleep(state, a, hour);
        return;
      }

      const mealHour = (hour === 7 || hour === 12 || hour === 19);
      if (mealHour && a.needs.satiety < 78) { eat(state, a, a.money >= 4 ? 'tavern' : a.home); return; }
      if (a.needs.hydration < 55) { drink(state, a); return; }

      if (inWindow(hour, a.schedule.workStart, a.schedule.workEnd)) {
        work(state, a);
        return;
      }

      socialize(state, a, hour);
    });

    // Дневной срез — на границе суток, после шага.
    if (T % DAY === 0) {
      ids(state).forEach(id => { if (all[id].alive) all[id].days++; });
      const snap = {
        day: Math.floor(T / DAY) + 1,
        alive: ids(state).filter(id => all[id].alive).length,
        needs: {},
        money: ids(state).reduce((s, id) => s + (all[id].alive ? all[id].money : 0), 0),
        worked: ids(state).reduce((s, id) => s + all[id].workHours, 0),
        socials: ids(state).reduce((s, id) => s + all[id].socials, 0)
      };
      ['satiety', 'hydration', 'rest', 'health', 'morale'].forEach(k => {
        const alive = ids(state).map(id => all[id]).filter(a => a.alive);
        snap.needs[k] = alive.length ? Math.round(alive.reduce((s, a) => s + a.needs[k], 0) / alive.length * 10) / 10 : 0;
      });
      ag.daily.push(snap);
      if (ag.daily.length > DAILY_CAP) ag.daily.splice(0, ag.daily.length - DAILY_CAP);
    }
    return ag;
  }

  return {
    VERSION: VERSION,
    ensure: ensure,
    ids: ids,
    step: step,
    summary: summary,
    setLevel: setLevel,
    count: function (state) { return ids(state).length; }
  };
})();
