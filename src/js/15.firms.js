/* 15. ЭКОНОМИКА ПРЕДПРИЯТИЙ (первый вертикальный срез).
   Самостоятельные субъекты: мельница, пекарня, казна, внешний продавец.
   Деньги принадлежат субъекту; зарплату платит работодатель.
   Есть кредиты казны, торговый кредит, задолженность по зарплате,
   стадии неплатёжеспособности. Деньги после старта не печатаются.
   Старый хлебный контур 13.econ.js остаётся эталоном для economy30.mjs. */
const ECON2 = (() => {
  const VERSION = 1;
  const DAY = 1440;
  const BREAD_BASE = 2;
  const FLOUR_PRICE = 1.2;
  const GRAIN_PRICE = 0.5;
  const TOWN_START = 200000;
  const FIRM_START = 12000;
  const AGENT_MONEY = 8379; // endowment, не эмиссия: сумма сохраняется

  function ensure(state) {
    if (!state || typeof state !== 'object') return null;
    if (state.econ2 && state.econ2.v === VERSION) return state.econ2;
    state.econ2 = {
      v: VERSION,
      town: { money: TOWN_START - FIRM_START * 2, loans: 0, wageArrears: 0, paid: 0 },
      foreign: { money: 0, grainLeft: 6000 * 60, grainPerDay: 6000, stopped: false, receivable: 0 },
      firms: {
        mill: {
          id: 'mill', money: FIRM_START, grain: 56000, flour: 2000,
          capacity: 1800, workers: 0,
          debt: { loan: 0, trade: 0 }, receivable: { trade: 0 },
          wageArrears: 0, stage: 'ok', producedFlour: 0, soldFlour: 0
        },
        bakery: {
          id: 'bakery', money: FIRM_START, flour: 2000, bread: 2400,
          capacity: 1800, workers: 0,
          debt: { loan: 0, trade: 0 }, receivable: { trade: 0 },
          wageArrears: 0, stage: 'ok', producedBread: 0, soldBread: 0
        }
      },
      price: { bread: BREAD_BASE, flour: FLOUR_PRICE, grain: GRAIN_PRICE },
      noWages: false, unpaid: 0,
      soldBread: 0, consumedBread: 0, producedBread: 0,
      lastStep: null
    };
    // Страховка от случайной эмиссии при миграции: endowment жителей уже
    // создан AGENTS.ensure; здесь только перекладываем казну в фирмы.
    return state.econ2;
  }

  function aliveAgents(state) {
    if (typeof AGENTS === 'undefined' || !AGENTS) return [];
    return AGENTS.ids(state).map(id => state.agents.list[id]).filter(a => a && a.alive);
  }
  function workersAt(state, place) {
    return aliveAgents(state).filter(a => a.work === place);
  }
  function employerOf(state, a) {
    const e = ensure(state);
    if (a.work === 'weavers') return e.firms.mill;
    if (a.work === 'fullers') return e.firms.bakery;
    return e.town;
  }
  function stageFactor(f) {
    if (!f) return 1;
    if (f.stage === 'halted') return 0;
    if (f.stage === 'insolvent') return 0.6;
    if (f.stage === 'arrears') return 0.8;
    if (f.stage === 'strained') return 0.9;
    return 1;
  }
  function emit(state, type, place, actors, resources, note) {
    if (typeof AGENTS === 'undefined' || !AGENTS || typeof AGENTS.event !== 'function') return null;
    return AGENTS.event(state, {
      type: type, place: place, actors: actors || [],
      resources: resources || {}, note: note || ''
    });
  }
  function people(state, place) {
    return workersAt(state, place).slice(0, 8).map(a => a.id);
  }

  function priceOf(state) { return ensure(state).price.bread; }
  function money(state) {
    const e = ensure(state);
    const agents = (typeof AGENTS !== 'undefined' && AGENTS)
      ? AGENTS.ids(state).map(id => state.agents.list[id]) : [];
    return e.town.money + e.foreign.money + e.firms.mill.money + e.firms.bakery.money +
      agents.reduce((s, a) => s + (a ? (a.money || 0) : 0), 0);
  }

  function loan(state, firmId, amount, note) {
    const e = ensure(state);
    const f = e.firms[firmId];
    const n = Math.floor(Math.max(0, amount || 0));
    if (!f || n <= 0) return 0;
    const take = Math.min(n, Math.max(0, Math.floor(e.town.money)));
    if (take <= 0) {
      f.stage = 'strained';
      return 0;
    }
    e.town.money -= take;
    f.money += take;
    e.town.loans += take;
    f.debt.loan += take;
    emit(state, 'loan', firmId, [firmId], { deniers: take }, note || 'town credit');
    return take;
  }

  function repay(state, firmId, amount) {
    const e = ensure(state);
    const f = e.firms[firmId];
    if (!f) return 0;
    const n = Math.min(Math.floor(amount || 0), Math.floor(f.money), Math.floor(f.debt.loan));
    if (n <= 0) return 0;
    f.money -= n;
    f.debt.loan -= n;
    e.town.money += n;
    e.town.loans = Math.max(0, e.town.loans - n);
    emit(state, 'loan-repay', firmId, [firmId], { deniers: -n }, '');
    return n;
  }

  function payWage(state, a, hours) {
    const e = ensure(state);
    const h = Math.max(1, Math.round(hours || 1));
    const amount = Math.max(1, Math.round(h * 0.75));
    const emp = employerOf(state, a);
    if (!e.noWages && emp.money >= amount) {
      emp.money -= amount;
      a.money += amount;
      a.earned += amount;
      if (emp === e.town) { e.town.paid += amount; }
      emit(state, 'wage', a.work, [a.id], { deniers: amount }, emp === e.town ? 'town payroll' : emp.id + ' payroll');
      return amount;
    }
    emp.wageArrears = (emp.wageArrears || 0) + amount;
    e.unpaid += amount;
    a.unpaid = (a.unpaid || 0) + amount;
    emit(state, 'wage-arrears', a.work, [a.id], { deniers: -amount }, (emp.id || 'town') + ' cannot pay');
    return 0;
  }

  function buyBread(state, a, venue, count) {
    const e = ensure(state);
    const n = Math.max(1, count || 1);
    const f = e.firms.bakery;
    const price = e.price.bread;
    const total = Math.round(price * n * 100) / 100;
    if (f.bread < n) {
      emit(state, 'food-shortage', venue, [a.id], { bread: -n }, 'bakery out of bread');
      return { ok: false, reason: 'stock' };
    }
    if (a.money < total) {
      emit(state, 'food-unaffordable', venue, [a.id], { deniers: -total }, 'not enough money');
      return { ok: false, reason: 'money' };
    }
    a.money -= total;
    a.spent += total;
    f.money += total;
    f.bread -= n;
    f.soldBread += n;
    e.soldBread += n;
    e.consumedBread += n;
    a.breadBought = (a.breadBought || 0) + n;
    const seller = people(state, venue)[0] || null;
    const actors = [a.id].concat(seller && seller !== a.id ? [seller] : []);
    emit(state, 'trade-bread', venue, actors, { bread: -n, deniers: total }, 'paid to bakery');
    return { ok: true, paid: total };
  }

  // Торговая закупка: сначала деньги, остаток — торговый долг.
  function trade(state, buyerId, sellerId, qty, price, good) {
    const e = ensure(state);
    const b = e.firms[buyerId], s = e.firms[sellerId];
    if (!b || !s || qty <= 0) return 0;
    const total = Math.round(qty * price * 100) / 100;
    const cash = Math.min(b.money, total);
    b.money -= cash;
    s.money += cash;
    const credit = Math.round((total - cash) * 100) / 100;
    if (credit > 0) {
      b.debt.trade += credit;
      s.receivable.trade += credit;
      emit(state, 'trade-credit', sellerId, [buyerId, sellerId], { [good]: qty, deniers: 0 }, credit + ' on credit');
    }
    emit(state, 'flour-trade', sellerId, [buyerId, sellerId], { flour: -qty, deniers: cash }, credit ? 'part credit' : '');
    return qty;
  }

  function buyGrain(state, wanted) {
    const e = ensure(state);
    const mill = e.firms.mill;
    if (e.foreign.stopped || e.foreign.grainLeft <= 0 || wanted <= 0) return 0;
    let n = Math.min(wanted, e.foreign.grainLeft, e.foreign.grainPerDay);
    let cost = Math.round(n * e.price.grain * 100) / 100;
    if (mill.money < cost) {
      const need = Math.ceil(cost - mill.money);
      loan(state, 'mill', need + 50, 'working capital for grain');
    }
    const cash = Math.min(mill.money, cost);
    mill.money -= cash;
    e.foreign.money += cash;
    const credit = Math.round((cost - cash) * 100) / 100;
    if (credit > 0) {
      mill.debt.trade += credit;
      e.foreign.receivable += credit;
      emit(state, 'trade-credit', 'wharf', ['mill'], { grain: n, deniers: 0 }, 'foreign grain on credit');
    }
    e.foreign.grainLeft -= n;
    mill.grain += n;
    emit(state, 'grain-delivery', 'wharf', people(state, 'wharf'), { grain: n, deniers: -cash }, 'mill buys grain');
    return n;
  }

  function updateStages(state) {
    const e = ensure(state);
    ['mill', 'bakery'].forEach(id => {
      const f = e.firms[id];
      const debt = f.debt.loan + f.debt.trade;
      let stage = 'ok';
      if (f.wageArrears > 0 || (debt > 0 && f.money < 200)) stage = 'strained';
      if (f.wageArrears > 50 || debt > 5000) stage = 'arrears';
      if (debt > 20000 || (f.wageArrears > 500 && f.money < 100)) stage = 'insolvent';
      if (f.money <= 0 && f.wageArrears > 1000 && debt > 30000) stage = 'halted';
      if (stage !== f.stage) {
        f.stage = stage;
        emit(state, 'firm-stage', id, [id], { deniers: f.money }, stage);
      }
    });
  }

  function step(state, T) {
    const e = ensure(state);
    if (e.lastStep === T) return e;
    e.lastStep = T;
    if (T % DAY !== 0) return e;

    const alive = aliveAgents(state);
    const demand = Math.max(0, alive.length * 3);
    const mill = e.firms.mill, bakery = e.firms.bakery;
    mill.workers = workersAt(state, 'weavers').length;
    bakery.workers = workersAt(state, 'fullers').length;
    mill.capacity = Math.max(120, mill.workers * 900);
    bakery.capacity = Math.max(120, bakery.workers * 900);

    // 1. Мельница закупает зерно под дневную мощность.
    const grainNeed = Math.max(0, Math.min(mill.capacity * 2, e.foreign.grainPerDay));
    buyGrain(state, grainNeed);

    // 2. Мельница производит муку (2 зерна → 1 мука).
    const flourCan = Math.min(Math.floor(mill.grain / 2), Math.floor(mill.capacity * stageFactor(mill)));
    if (flourCan > 0) {
      mill.grain -= flourCan * 2;
      mill.flour += flourCan;
      mill.producedFlour += flourCan;
      emit(state, 'mill-flour', 'weavers', people(state, 'weavers'), { grain: -flourCan * 2, flour: flourCan }, '');
    }

    // 3. Пекарня покупает муку у мельницы (деньги/торговый кредит).
    const flourNeed = Math.max(0, Math.min(Math.floor(bakery.capacity * stageFactor(bakery)), demand * 2 - bakery.bread));
    const flourBought = Math.min(flourNeed, mill.flour);
    if (flourBought > 0) {
      trade(state, 'bakery', 'mill', flourBought, e.price.flour, 'flour');
      mill.flour -= flourBought;
      bakery.flour += flourBought;
      mill.soldFlour += flourBought;
    }

    // 4. Пекарня печёт хлеб (1 мука → 1 хлеб).
    const breadCan = Math.min(Math.floor(bakery.flour), Math.floor(bakery.capacity * stageFactor(bakery)));
    if (breadCan > 0) {
      bakery.flour -= breadCan;
      bakery.bread += breadCan;
      bakery.producedBread += breadCan;
      e.producedBread += breadCan;
      emit(state, 'bake-bread', 'fullers', people(state, 'fullers'), { flour: -breadCan, bread: breadCan }, '');
    }

    // 5. Погашение кредитов и торговых долгов из остатка.
    repay(state, 'mill', Math.min(mill.money, mill.debt.loan));
    repay(state, 'bakery', Math.min(bakery.money, bakery.debt.loan));
    ['mill', 'bakery'].forEach(id => {
      const f = e.firms[id];
      const pay = Math.min(f.money, f.debt.trade);
      if (pay > 0) {
        f.money -= pay;
        f.debt.trade -= pay;
        if (id === 'mill') e.foreign.receivable = Math.max(0, e.foreign.receivable - pay);
        else e.firms.mill.receivable.trade = Math.max(0, e.firms.mill.receivable.trade - pay);
        emit(state, 'trade-repay', id, [id], { deniers: -pay }, '');
      }
    });

    // 6. Цена хлеба от запаса и спрятанного спроса.
    const target = Math.max(200, alive.length * 3);
    e.price.bread = Math.min(8, Math.max(0.5, Math.round(BREAD_BASE * target / Math.max(1, bakery.bread) * 100) / 100));
    updateStages(state);
    return e;
  }

  function scenario(state, opts) {
    const e = ensure(state);
    opts = opts || {};
    if (opts.grain != null) e.firms.mill.grain = opts.grain;
    if (opts.bread != null) e.firms.bakery.bread = opts.bread;
    if (opts.millMoney != null) e.firms.mill.money = opts.millMoney;
    if (opts.bakeryMoney != null) e.firms.bakery.money = opts.bakeryMoney;
    if (opts.flour != null) { e.firms.mill.flour = opts.flour; e.firms.bakery.flour = opts.flour; }
    if (opts.supply != null) { e.foreign.grainPerDay = opts.supply; e.foreign.grainLeft = opts.supply * 60; }
    if (opts.stopSupply) e.foreign.stopped = true;
    if (opts.noWages) e.noWages = true;
    return e;
  }

  function ledger(state) {
    const e = ensure(state);
    const agents = (typeof AGENTS !== 'undefined' && AGENTS)
      ? AGENTS.ids(state).map(id => state.agents.list[id]) : [];
    const agentMoney = agents.reduce((s, a) => s + (a ? (a.money || 0) : 0), 0);
    const mill = e.firms.mill, bakery = e.firms.bakery;
    return {
      money: Math.round((e.town.money + e.foreign.money + mill.money + bakery.money + agentMoney) * 100) / 100,
      town: e.town.money, foreign: e.foreign.money,
      mill: mill.money, bakery: bakery.money, agents: agentMoney,
      loans: e.town.loans,
      debtLoan: mill.debt.loan + bakery.debt.loan,
      debtTrade: mill.debt.trade + bakery.debt.trade,
      wageArrears: mill.wageArrears + bakery.wageArrears + e.town.wageArrears,
      stock: {
        grain: mill.grain,
        flour: mill.flour + bakery.flour,
        bread: bakery.bread
      },
      bread: bakery.bread,
      price: e.price.bread,
      producedBread: e.producedBread,
      soldBread: e.soldBread,
      consumedBread: e.consumedBread,
      unpaid: e.unpaid,
      stages: { mill: mill.stage, bakery: bakery.stage }
    };
  }

  function validate(state) {
    const e = ensure(state);
    const issues = [];
    if (!e) return { ok: false, issues: ['нет экономики предприятий'] };
    const m = e.firms.mill, b = e.firms.bakery;
    if (m.grain < 0 || m.flour < 0 || b.flour < 0 || b.bread < 0) issues.push('отрицательный запас');
    if (Math.abs(e.town.loans - (m.debt.loan + b.debt.loan)) > 0.01) issues.push('кредиты казны не равны долгам');
    if (Math.abs(m.receivable.trade - b.debt.trade) > 0.01) issues.push('торговый долг не согласован');
    if (m.money < 0 || b.money < 0 || e.town.money < 0) issues.push('отрицательные деньги');
    return { ok: issues.length === 0, issues: issues };
  }

  return {
    VERSION: VERSION,
    ensure: ensure, step: step, priceOf: priceOf, payWage: payWage,
    buyBread: buyBread, loan: loan, repay: repay, trade: trade,
    scenario: scenario, ledger: ledger, validate: validate
  };
})();
