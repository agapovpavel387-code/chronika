/* 13. ЭКОНОМИКА: замкнутый контур зерно → мука → хлеб → жители.
   Деньги не печатаются: зарплата идёт из городской казны, еда — из
   запасов; продажи возвращают деньги в казну. Зерно конечно и приходит
   поставками, которые можно остановить. Это первый слой, не полная
   модель предприятий/долгов/цен.

   События (сделка, зарплата, производство) пишутся в журнал AGENTS с
   участниками, местом, временем, ресурсами и свидетелями. */
const ECON = (() => {
  const VERSION = 1;
  const DAY = 1440;
  const BREAD_BASE = 2;
  const GRAIN_PRICE = 0.5;
  const TOWN_START = 200000;
  const GRAIN_START = 60000;
  const FLOUR_START = 4000;
  const BREAD_START = 2400;

  function ensure(state) {
    if (!state || typeof state !== 'object') return null;
    if (state.econ && state.econ.v === VERSION) return state.econ;
    state.econ = {
      v: VERSION,
      town: { money: TOWN_START, income: 0, paid: 0, debt: 0 },
      foreign: { money: 0 },
      price: { bread: BREAD_BASE },
      stock: { grain: GRAIN_START, flour: FLOUR_START, bread: BREAD_START },
      shipments: { grainPerDay: 6000, left: 6000 * 60, stopped: false },
      noWages: false,
      producedBread: 0, consumedBread: 0, soldBread: 0,
      unpaid: 0, seq: 0
    };
    return state.econ;
  }

  function aliveAgents(state) {
    if (typeof AGENTS === 'undefined' || !AGENTS) return [];
    return AGENTS.ids(state).map(id => state.agents.list[id]).filter(a => a && a.alive);
  }

  function workersAt(state, place) {
    return aliveAgents(state).filter(a => a.work === place);
  }

  function sellerAt(state, venue) {
    const w = workersAt(state, venue)[0];
    return w ? w.id : null;
  }

  function emit(state, type, place, actors, resources, note) {
    if (typeof AGENTS === 'undefined' || !AGENTS || typeof AGENTS.event !== 'function') return null;
    return AGENTS.event(state, {
      type: type, place: place, actors: actors || [],
      resources: resources || {}, note: note || ''
    });
  }

  function priceOf(state) {
    const e = ensure(state);
    return e.price.bread;
  }

  function payWage(state, a, hours) {
    const e = ensure(state);
    const h = Math.max(1, Math.round(hours || 1));
    const amount = Math.max(1, Math.round(h * 0.75)); // 8 ч = 6 денье, 3 хлеба по 2
    if (e.noWages) {
      e.unpaid += amount;
      a.unpaid = (a.unpaid || 0) + amount;
      emit(state, 'wage-unpaid', a.work, [a.id], { deniers: -amount }, 'wages stopped');
      return 0;
    }
    if (e.town.money < amount) {
      e.town.debt += amount;
      e.unpaid += amount;
      a.unpaid = (a.unpaid || 0) + amount;
      emit(state, 'wage-debt', a.work, [a.id], { deniers: -amount }, 'town cannot pay');
      return 0;
    }
    e.town.money -= amount;
    e.town.paid += amount;
    a.money += amount;
    a.earned += amount;
    emit(state, 'wage', a.work, [a.id], { deniers: amount }, '');
    return amount;
  }

  function buyBread(state, a, venue, count) {
    const e = ensure(state);
    const n = Math.max(1, count || 1);
    const price = e.price.bread;
    const total = Math.round(price * n * 100) / 100;
    if (e.stock.bread < n) {
      emit(state, 'food-shortage', venue, [a.id], { bread: -n }, 'no bread');
      return { ok: false, reason: 'stock' };
    }
    if (a.money < total) {
      emit(state, 'food-unaffordable', venue, [a.id], { deniers: -total }, 'not enough money');
      return { ok: false, reason: 'money' };
    }
    a.money -= total;
    a.spent += total;
    e.town.money += total;
    e.town.income += total;
    e.stock.bread -= n;
    e.soldBread += n;
    e.consumedBread += n;
    a.breadBought = (a.breadBought || 0) + n;
    const seller = sellerAt(state, venue);
    const actors = [a.id].concat(seller && seller !== a.id ? [seller] : []);
    emit(state, 'trade-bread', venue, actors, { bread: -n, deniers: total }, '');
    return { ok: true, paid: total };
  }

  function step(state, T) {
    const e = ensure(state);
    if (e.lastStep === T) return e;
    e.lastStep = T;
    if (T % DAY !== 0) return e;

    const alive = aliveAgents(state);
    const demand = Math.max(0, alive.length * 3); // до трёх приёмов пищи в день
    let grainIn = 0;
    if (!e.shipments.stopped && e.shipments.left > 0) {
      const wanted = Math.min(e.shipments.grainPerDay, e.shipments.left);
      const affordable = Math.floor(Math.min(e.town.money, wanted * GRAIN_PRICE) / GRAIN_PRICE);
      grainIn = Math.max(0, Math.min(wanted, affordable));
      if (grainIn > 0) {
        const cost = Math.round(grainIn * GRAIN_PRICE * 100) / 100;
        e.town.money -= cost;
        e.foreign.money += cost;
        e.shipments.left -= grainIn;
        e.stock.grain += grainIn;
        const porters = workersAt(state, 'wharf').slice(0, 8).map(a => a.id);
        emit(state, 'grain-delivery', 'wharf', porters, { grain: grainIn, deniers: -cost }, 'bought from foreign merchant');
      }
    }

    const millWorkers = workersAt(state, 'weavers').length;
    const bakeWorkers = workersAt(state, 'fullers').length;
    const millCapacity = Math.max(120, millWorkers * 900);
    const bakeCapacity = Math.max(120, bakeWorkers * 900);
    const flourNeeded = Math.min(demand, bakeCapacity);
    const flourMade = Math.min(Math.floor(e.stock.grain / 2), millCapacity, flourNeeded + Math.max(0, demand - e.stock.flour));
    const grainUsed = flourMade * 2;
    if (flourMade > 0) {
      e.stock.grain -= grainUsed;
      e.stock.flour += flourMade;
      emit(state, 'mill-flour', 'weavers', workersAt(state, 'weavers').slice(0, 8).map(a => a.id), { grain: -grainUsed, flour: flourMade }, '');
    }
    const breadMade = Math.min(e.stock.flour, Math.max(0, demand * 2 - e.stock.bread));
    if (breadMade > 0) {
      e.stock.flour -= breadMade;
      e.stock.bread += breadMade;
      e.producedBread += breadMade;
      emit(state, 'bake-bread', 'fullers', workersAt(state, 'fullers').slice(0, 8).map(a => a.id), { flour: -breadMade, bread: breadMade }, '');
    }

    const stock = e.stock.bread;
    const target = Math.max(200, alive.length * 3);
    e.price.bread = Math.min(8, Math.max(0.5, Math.round(BREAD_BASE * target / Math.max(1, stock) * 100) / 100));
    e.supply = stock;
    return e;
  }

  function scenario(state, opts) {
    const e = ensure(state);
    opts = opts || {};
    if (opts.grain != null) e.stock.grain = opts.grain;
    if (opts.supply != null) { e.shipments.grainPerDay = opts.supply; e.shipments.left = opts.supply * 60; }
    if (opts.stopSupply) e.shipments.stopped = true;
    if (opts.noWages) e.noWages = true;
    if (opts.bread != null) e.stock.bread = opts.bread;
    return e;
  }

  function ledger(state) {
    const e = ensure(state);
    const agents = (typeof AGENTS !== 'undefined' && AGENTS)
      ? AGENTS.ids(state).map(id => state.agents.list[id]).filter(a => a)
      : [];
    const agentMoney = agents.reduce((s, a) => s + (a.money || 0), 0);
    return {
      money: Math.round((e.town.money + e.foreign.money + agentMoney) * 100) / 100,
      town: e.town.money,
      foreign: e.foreign.money,
      agents: agentMoney,
      debt: e.town.debt,
      stock: Object.assign({}, e.stock),
      bread: e.stock.bread,
      price: e.price.bread,
      producedBread: e.producedBread,
      consumedBread: e.consumedBread,
      soldBread: e.soldBread,
      unpaid: e.unpaid
    };
  }

  return {
    VERSION: VERSION,
    ensure: ensure, step: step, priceOf: priceOf,
    payWage: payWage, buyBread: buyBread, scenario: scenario, ledger: ledger
  };
})();
