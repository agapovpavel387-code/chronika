/* ============================================================
   04. РЕЖИМЫ МАСШТАБА
   Производство: сырьё, труд, качество, порча, спрос, накладные.
   Государство: провинции, казна, налог, легитимность, смута, войско.
   ============================================================ */
const MODES = (() => {
  const S = () => DB.state;

  const TYPES = {
    bakery: {
      name: 'Пекарня', out: 'bread', inKey: 'flour', inQty: 2, batch: 10,
      basePrice: 4, demand: 22, rent: 8, wage: 20, spoilage: 0.18, skill: 'craft'
    },
    clothshop: {
      name: 'Ткацкая мастерская', out: 'cloth', inKey: 'wool', inQty: 2, batch: 1,
      basePrice: 140, demand: 6, rent: 10, wage: 24, spoilage: 0, skill: 'craft'
    }
  };

  /* ---------------- Производство ---------------- */

  function startBusiness(type, res) {
    const st = S();
    const t = TYPES[type];
    if (!t) return;
    if (st.hero.money.deniers < 60) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Нужно хотя бы 60 денье на залог и первый товар. У вас ' + st.hero.money.deniers + '.' });
      return;
    }
    st.hero.money.deniers -= 60;
    st.business = {
      type, name: t.name, workers: 1, wage: t.wage,
      stock: {}, price: t.basePrice, quality: 1,
      cash: 0, ledger: [], started: st.clock.day, rent: t.rent
    };
    st.business.stock[t.inKey] = 4;
    st.business.stock[t.out] = 0;
    res.tier = 'ok';
    res.facts.push({ t: 'note', text: 'С этого дня у вас есть дело: ' + t.name.toLowerCase() + '. Шестьдесят денье ушли в залог и первый товар.' });
    res.facts.push({ t: 'note', text: 'Теперь считается не только хлеб на ужин: сырьё, плата работнику, порча, спрос.' });
  }

  function manage(text, res) {
    const st = S();
    if (!st.business) {
      if (/(пекарн|печь|хлеб)/.test(text)) return startBusiness('bakery', res);
      if (/(тк[аа]|сукн|станок|шерст|мастерск)/.test(text)) return startBusiness('clothshop', res);
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Сначала нужно дело: мастерская, пекарня, снасть. Без дела управлять нечем.' });
      return;
    }
    const b = st.business;
    const t = TYPES[b.type];

    if (/(нанять|работник|помощник)/.test(text)) {
      b.workers++;
      res.facts.push({ t: 'note', text: 'Наёмный человек стоит ' + b.wage + ' денье в день. Теперь их ' + b.workers + '.' });
      return;
    }
    if (/(уволить|рассчитать)/.test(text) && b.workers > 1) {
      b.workers--;
      res.facts.push({ t: 'note', text: 'Один работник ушёл, ворча про расчёт. Осталось ' + b.workers + '.' });
      return;
    }
    const priceMatch = text.match(/цен[ауы]\s*(\d+(?:[.,]\d+)?)/);
    if (priceMatch) {
      b.price = Math.max(0.5, parseFloat(priceMatch[1].replace(',', '.')));
      res.facts.push({ t: 'note', text: 'Цена на ' + nameOf(t.out) + ' теперь ' + b.price + ' денье. Каждый денье выше базы отнимает покупателей.' });
      return;
    }
    const buyMatch = text.match(/(закуп|купи)\D*(\d+)?/);
    if (buyMatch) {
      const qty = Math.max(1, parseInt(buyMatch[2] || '4', 10));
      const cost = qty * wholesale(t.inKey);
      if (st.hero.money.deniers + b.cash < cost) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: 'Сырьё стоит ' + cost + ' денье. Денег нет.' });
        return;
      }
      payFrom(b, cost);
      b.stock[t.inKey] = (b.stock[t.inKey] || 0) + qty;
      res.facts.push({ t: 'spend', text: cost + ' денье' });
      res.facts.push({ t: 'note', text: 'Привезли ' + qty + ' ' + nameOf(t.inKey) + '. Склад: ' + Math.round(b.stock[t.inKey]) + '.' });
      return;
    }
    if (/(производ|сделай|выпеки|испеч|пеки|работай)/.test(text)) {
      const made = produce(b, t);
      res.facts.push({ t: 'note', text: made ? 'За смену вышло ' + made + ' ' + nameOf(t.out) + '.' : 'Сырья нет. Производство стоит.' });
      return;
    }
    if (/(прода|сбыт)/.test(text)) {
      const sold = sell(b, t, true);
      res.facts.push({ t: 'gain', text: sold.money + ' денье' });
      res.facts.push({ t: 'note', text: 'Продано ' + sold.qty + ' ' + nameOf(t.out) + ' по ' + b.price + '.' });
      return;
    }
    res.facts.push({ t: 'note', text: 'Дело идёт само: ' + t.name.toLowerCase() + ', работников ' + b.workers + ', цена ' + b.price + '. Склад: ' + stockLine(b) + '.' });
  }

  function wholesale(key) {
    return { flour: 14, cord: 6, fuel: 8, wool: 40, bread: 4, cloth: 60 }[key] || 6;
  }
  function nameOf(key) {
    return { flour: 'муки', cord: 'верёвки', fuel: 'топлива', wool: 'шерсти', bread: 'хлеба', cloth: 'сукна' }[key] || key;
  }
  function stockLine(b) {
    return Object.keys(b.stock).filter(k => b.stock[k] > 0).map(k => nameOf(k) + ': ' + Math.round(b.stock[k])).join(', ') || 'пусто';
  }
  function payFrom(b, cost) {
    const st = S();
    if (b.cash >= cost) { b.cash -= cost; return; }
    const rest = cost - b.cash;
    b.cash = 0;
    st.hero.money.deniers -= rest;
  }

  function produce(b, t) {
    const st = S();
    const need = t.inQty;
    const have = b.stock[t.inKey] || 0;
    const batches = Math.min(b.workers, Math.floor(have / need));
    if (batches <= 0) return 0;
    b.stock[t.inKey] = have - batches * need;
    // качество: ремесло героя против нормы, усталость бьёт по выходу
    const q = Math.max(0.5, Math.min(1.2, 0.7 + st.hero.skills.craft / 10 - (st.hero.needs.fatigue < 25 ? 0.1 : 0)));
    const made = Math.round(t.batch * batches * q);
    b.stock[t.out] = (b.stock[t.out] || 0) + made;
    b.quality = q;
    return made;
  }

  function sell(b, t, all) {
    const st = S();
    const stock = b.stock[t.out] || 0;
    const base = st.world.prices[t.out] || t.basePrice;
    const ratio = b.price / base;
    // спрос падает, если цена выше базы; рыночный день поднимает спрос
    const elasticity = Math.max(0.25, Math.min(1.7, 1 / Math.pow(ratio, 1.6)));
    const demand = Math.round(t.demand * elasticity * (st.world.marketDay ? 1.5 : 1) * (1 + st.hero.repute.port / 200));
    const qty = Math.floor(Math.min(stock, all ? stock : demand));
    const money = Math.round(qty * b.price * 100) / 100;
    b.stock[t.out] = stock - qty;
    b.cash += money;
    return { qty, money };
  }

  function businessDay() {
    const st = S();
    if (!st.business) return;
    const b = st.business;
    const t = TYPES[b.type];
    const made = produce(b, t);
    // порча
    if (t.spoilage) b.stock[t.out] = Math.max(0, (b.stock[t.out] || 0) * (1 - t.spoilage));
    const sold = sell(b, t, false);
    const wages = b.workers * b.wage;
    const rent = b.rent;
    b.cash += 0;
    let money = b.cash;
    money -= wages + rent;
    // убыток уходит в карман героя
    if (money < 0) {
      const debt = -money;
      if (st.hero.money.deniers >= debt) {
        st.hero.money.deniers -= debt;
        money = 0;
      } else {
        money = 0;
        b.warnDebt = true;
      }
    }
    b.cash = money;
    b.ledger.unshift({
      day: st.clock.day, made: Math.round(made), sold: Math.round(sold.qty), income: Math.round(sold.money * 100) / 100,
      costs: wages + rent, cash: Math.round(b.cash)
    });
    if (b.ledger.length > 30) b.ledger.pop();
    if (sold.qty === 0 && made === 0 && st.clock.day > b.started + 2) {
      st.hero.needs.mood = ENG.clamp(st.hero.needs.mood - 2, 0, 100);
    }
  }

  function businessHour() { /* задел на почасовую модель смен */ }

  /* ---------------- Государство ---------------- */

  function seize(res, text) {
    const st = S();
    const ready = st.hero.money.deniers >= 400 || st.hero.repute.wharf >= 40 || st.hero.repute.street >= 40;
    if (!ready) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Власть не берут руками в таверне. Нужны деньги, люди или имя. Сейчас нет ни того, ни другого, ни третьего.' });
      return;
    }
    const tpl = JSON.parse(JSON.stringify(DATA.realmTemplate));
    st.realm = tpl;
    st.realm.treasury = Math.max(0, Math.floor(st.hero.money.deniers / 2));
    st.realm.provinces = tpl.provinces.slice(0, 2);
    st.realm.month = 1;
    st.hero.money.deniers = Math.max(0, st.hero.money.deniers - st.realm.treasury);
    res.tier = 'ok';
    res.facts.push({ t: 'note', text: 'С этого дня у вас под рукой не мастерская, а земля: люди, дороги, поборы и чужие обиды.' });
    res.facts.push({ t: 'note', text: 'Считается уже не дневная выручка, а казна, налог, смута и войско.' });
  }

  function govern(text, res) {
    const st = S();
    if (!st.realm) return seize(res, text);
    const r = st.realm;

    const tax = text.match(/налог\D*(\d+)/);
    if (tax) {
      r.taxRate = Math.max(0, Math.min(40, parseInt(tax[1], 10)));
      res.facts.push({ t: 'note', text: 'Налог теперь ' + r.taxRate + ' с сотни. Каждый лишний пункт — деньги сейчас и злоба потом.' });
      return;
    }
    const army = text.match(/(набра|нанять|собра)\D*(\d+)?/);
    if (army) {
      const n = Math.max(10, parseInt(army[2] || '50', 10));
      const cost = n * 2;
      if (r.treasury < cost) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: 'На ' + n + ' воинов нужно ' + cost + ' денье. В казне ' + Math.round(r.treasury) + '.' });
        return;
      }
      r.treasury -= cost;
      r.army += n;
      r.legitimacy = ENG.clamp(r.legitimacy + 2, 0, 100);
      res.facts.push({ t: 'note', text: 'Воинов теперь ' + r.army + '. Каждый десятый съедает по денье в месяц.' });
      return;
    }
    const road = /(дорог|мост)/.test(text);
    if (road) {
      const target = r.provinces.find(p => text.includes(p.name.toLowerCase())) || r.provinces[0];
      const cost = 40;
      if (r.treasury < cost) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'Дорога стоит 40 денье. В казне ' + Math.round(r.treasury) + '.' }); return; }
      r.treasury -= cost;
      target.roads++;
      target.unrest = ENG.clamp(target.unrest - 6, 0, 100);
      res.facts.push({ t: 'note', text: 'Дорога в ' + target.name + ' готова. Подвоз быстрее, недовольства меньше.' });
      return;
    }
    if (/(наместник|назнач)/.test(text)) {
      const target = r.provinces.find(p => text.includes(p.name.toLowerCase())) || r.provinces[0];
      const cost = 25;
      if (r.treasury < cost) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'Наместнику нужно жалованье: 25 денье.' }); return; }
      r.treasury -= cost;
      target.unrest = ENG.clamp(target.unrest - 10, 0, 100);
      r.legitimacy = ENG.clamp(r.legitimacy + 3, 0, 100);
      res.facts.push({ t: 'note', text: 'В ' + target.name + ' сидит ваш человек. Он ворует умеренно и держит порядок.' });
      return;
    }
    if (/(поход|войн|взять|присоедин)/.test(text)) {
      const untaken = DATA.realmTemplate.provinces.filter(p => !r.provinces.find(x => x.id === p.id));
      if (!untaken.length) { res.facts.push({ t: 'note', text: 'Все окрестные земли и так под вами. Дальше — только чужие царства.' }); return; }
      const target = untaken[0];
      const need = target.garrison * 2;
      if (r.army < need) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: 'У ' + target.name + ' гарнизон ' + target.garrison + '. Нужно хотя бы ' + need + ' воинов, у вас ' + r.army + '.' });
        return;
      }
      r.army -= Math.round(target.garrison * 0.6);
      r.provinces.push(Object.assign({}, target));
      r.legitimacy = ENG.clamp(r.legitimacy - 4, 0, 100);
      r.unrest = ENG.clamp(r.unrest + 8, 0, 100);
      res.facts.push({ t: 'note', text: target.name + ' взято. Потери: ' + Math.round(target.garrison * 0.6) + ' воинов. Новые люди не любят новых хозяев.' });
      return;
    }
    res.facts.push({ t: 'note', text: 'Казна ' + Math.round(r.treasury) + ', налог ' + r.taxRate + ', смута ' + Math.round(r.unrest) + ', легитимность ' + Math.round(r.legitimacy) + '.' });
  }

  function realmMonth() {
    const st = S();
    const r = st.realm;
    if (!r) return;
    r.month++;
    let income = 0, upkeep = 0;
    r.provinces.forEach(p => {
      const t = Math.round(p.pop * (r.taxRate / 100) * 0.02);
      income += t;
      upkeep += Math.round(p.garrison * 0.4);
      p.unrest = ENG.clamp(p.unrest + r.taxRate * 0.35 - p.roads * 0.8 - (p.garrison > 15 ? 0.6 : 0), 0, 100);
      if (p.unrest > 70) {
        r.legitimacy = ENG.clamp(r.legitimacy - 6, 0, 100);
        r.treasury -= 20;
        p.unrest = ENG.clamp(p.unrest - 12, 0, 100);
        st.world.news.unshift({ day: st.clock.day, text: 'В ' + p.name + ' волнения: жгли налоговый дом.' });
      }
      if (p.unrest < 20) r.legitimacy = ENG.clamp(r.legitimacy + 0.5, 0, 100);
    });
    upkeep += Math.round(r.army * 0.1);
    r.treasury += income - upkeep;
    r.unrest = ENG.clamp(
      r.provinces.reduce((a, p) => a + p.unrest, 0) / r.provinces.length,
      0, 100
    );
    if (r.treasury < 0) {
      r.treasury = 0;
      r.legitimacy = ENG.clamp(r.legitimacy - 4, 0, 100);
    }
    r.lastMonth = { income, upkeep, delta: income - upkeep, month: r.month };
  }

  /* ---------------- Сводка для интерфейса ---------------- */
  function snapshotPanel() {
    const st = S();
    if (st.business) {
      const b = st.business, t = TYPES[b.type];
      return {
        kind: 'business', name: b.name,
        rows: [
          ['Работников', b.workers],
          ['Цена', b.price + ' денье'],
          ['Склад', stockLine(b)],
          ['Касса', Math.round(b.cash) + ' денье'],
          ['Спрос', Math.round(t.demand * Math.max(0.25, Math.min(1.7, 1 / Math.pow(b.price / (st.world.prices[t.out] || t.basePrice), 1.6)))) + ' в день']
        ],
        ledger: b.ledger.slice(0, 6)
      };
    }
    return null;
  }

  return { manage, govern, businessDay, businessHour, realmMonth, snapshotPanel, TYPES };
})();
