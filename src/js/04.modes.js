/* ============================================================
   04. РЕЖИМЫ МАСШТАБА
   Производство: сырьё, труд, качество, порча, спрос, накладные.
   Государство: провинции, казна, налог, легитимность, смута, войско.
   Все сообщения — через I18N (docs/I18N.md §5); команды принимаются
   на EN и RU, ответы идут на I18N.lang().
   ============================================================ */
const MODES = (() => {
  I18N.add({
    en: {
      'mode.biz.bakery.name': 'Bakery',
      'mode.biz.clothshop.name': 'Weaving workshop',
      'mode.money.one': '{n} denier',
      'mode.money.many': '{n} deniers',
      'mode.goods.flour': 'flour',
      'mode.goods.cord': 'cord',
      'mode.goods.fuel': 'fuel',
      'mode.goods.wool': 'wool',
      'mode.goods.bread': 'bread',
      'mode.goods.cloth': 'cloth',
      'mode.goodsQty.flour': 'sacks of flour',
      'mode.goodsQty.cord': 'coils of cord',
      'mode.goodsQty.fuel': 'bundles of fuel',
      'mode.goodsQty.wool': 'bales of wool',
      'mode.goodsQty.bread': 'loaves',
      'mode.goodsQty.cloth': 'bolts of cloth',
      'mode.stock.empty': 'empty',
      'mode.err.deposit': 'You need at least 60 deniers for the deposit and the first goods. You have {have}.',
      'mode.start.first': 'From this day you have a business: {name}. Sixty deniers went into the deposit and the first goods.',
      'mode.start.second': 'Now it is not only bread for supper that counts: raw stuff, wages, spoilage, demand.',
      'mode.manage.none': 'First you need a business: a workshop, a bakery, a rig. Without one there is nothing to manage.',
      'mode.hire': 'A hired hand costs {wage} a day. Now there are {workers}.',
      'mode.fire': 'One worker left, grumbling about his pay. {workers} remain.',
      'mode.fire.last': 'There is no one to dismiss: you are working alone.',
      'mode.price': 'The price of {item} is now {price}. Every denier above the base costs you customers.',
      'mode.raw.poor': 'The raw stuff costs {cost}. There is no money.',
      'mode.raw.bought': 'Brought in {qty} {item}. Stock: {stock}.',
      'mode.produce.ok': 'The shift produced {made} {item}.',
      'mode.produce.none': 'No raw stuff. The workshop stands idle.',
      'mode.sold': 'Sold {qty} {item} at {priceMoney}.',
      'mode.summary': 'The business runs itself: {name}, {workers} workers, price {priceMoney}. Stock: {stock}.',
      'mode.seize.notready': 'Power is not taken bare-handed in a tavern. You need money, men, or a name. Right now you have none of the three.',
      'mode.seize.first': 'From this day what lies under your hand is not a workshop but land: people, roads, levies and other men\'s grudges.',
      'mode.seize.second': 'What counts now is not the day\'s takings but the treasury, the tax, the unrest and the army.',
      'mode.tax': 'The tax is now {rate} in the hundred. Each point more is money now and anger later.',
      'mode.army.poor': 'For {n} soldiers you need {cost}. The treasury holds {treasury}.',
      'mode.army.ok': 'There are now {n} soldiers. Every tenth man eats a denier a month.',
      'mode.road.poor': 'A road costs 40 deniers. The treasury holds {treasury}.',
      'mode.road.ok': 'The road to {name} is finished. Goods move faster, discontent is less.',
      'mode.gov.poor': 'A governor needs a salary: 25 deniers.',
      'mode.gov.ok': 'Your man sits in {name}. He steals in moderation and keeps order.',
      'mode.conquer.all': 'All the lands around are already under you. Beyond that lie only other men\'s kingdoms.',
      'mode.conquer.poor': '{name} has a garrison of {garrison}. You need at least {need} soldiers; you have {army}.',
      'mode.conquer.ok': '{name} is taken. Losses: {loss} soldiers. New people do not love new masters.',
      'mode.gov.summary': 'Treasury {treasury}, tax {tax}, unrest {unrest}, legitimacy {legitimacy}.',
      'mode.news.unrest': 'Unrest in {name}: they burned the tax house.',
      'mode.panel.workers': 'Workers',
      'mode.panel.price': 'Price',
      'mode.panel.priceValue': '{price} deniers',
      'mode.panel.stock': 'Stock',
      'mode.panel.cash': 'Cash',
      'mode.panel.cashValue': '{cash} deniers',
      'mode.panel.demand': 'Demand',
      'mode.panel.demandValue': '{n} a day'
    },
    ru: {
      'mode.biz.bakery.name': 'Пекарня',
      'mode.biz.clothshop.name': 'Ткацкая мастерская',
      'mode.money.one': '{n} денье',
      'mode.money.many': '{n} денье',
      'mode.goods.flour': 'муки',
      'mode.goods.cord': 'верёвки',
      'mode.goods.fuel': 'топлива',
      'mode.goods.wool': 'шерсти',
      'mode.goods.bread': 'хлеба',
      'mode.goods.cloth': 'сукна',
      'mode.goodsQty.flour': 'муки',
      'mode.goodsQty.cord': 'верёвки',
      'mode.goodsQty.fuel': 'топлива',
      'mode.goodsQty.wool': 'шерсти',
      'mode.goodsQty.bread': 'хлеба',
      'mode.goodsQty.cloth': 'сукна',
      'mode.stock.empty': 'пусто',
      'mode.err.deposit': 'Нужно хотя бы 60 денье на залог и первый товар. У вас {have}.',
      'mode.start.first': 'С этого дня у вас есть дело: {name}. Шестьдесят денье ушли в залог и первый товар.',
      'mode.start.second': 'Теперь считается не только хлеб на ужин: сырьё, плата работнику, порча, спрос.',
      'mode.manage.none': 'Сначала нужно дело: мастерская, пекарня, снасть. Без дела управлять нечем.',
      'mode.hire': 'Наёмный человек стоит {wage} в день. Теперь их {workers}.',
      'mode.fire': 'Один работник ушёл, ворча про расчёт. Осталось {workers}.',
      'mode.fire.last': 'Некого увольнять: вы работаете один.',
      'mode.price': 'Цена на {item} теперь {price}. Каждый денье выше базы отнимает покупателей.',
      'mode.raw.poor': 'Сырьё стоит {cost}. Денег нет.',
      'mode.raw.bought': 'Привезли {qty} {item}. Склад: {stock}.',
      'mode.produce.ok': 'За смену вышло {made} {item}.',
      'mode.produce.none': 'Сырья нет. Производство стоит.',
      'mode.sold': 'Продано {qty} {item} по {price}.',
      'mode.summary': 'Дело идёт само: {name}, работников {workers}, цена {price}. Склад: {stock}.',
      'mode.seize.notready': 'Власть не берут руками в таверне. Нужны деньги, люди или имя. Сейчас нет ни того, ни другого, ни третьего.',
      'mode.seize.first': 'С этого дня у вас под рукой не мастерская, а земля: люди, дороги, поборы и чужие обиды.',
      'mode.seize.second': 'Считается уже не дневная выручка, а казна, налог, смута и войско.',
      'mode.tax': 'Налог теперь {rate} с сотни. Каждый лишний пункт — деньги сейчас и злоба потом.',
      'mode.army.poor': 'На {n} воинов нужно {cost}. В казне {treasury}.',
      'mode.army.ok': 'Воинов теперь {n}. Каждый десятый съедает по денье в месяц.',
      'mode.road.poor': 'Дорога стоит 40 денье. В казне {treasury}.',
      'mode.road.ok': 'Дорога в {name} готова. Подвоз быстрее, недовольства меньше.',
      'mode.gov.poor': 'Наместнику нужно жалованье: 25 денье.',
      'mode.gov.ok': 'В {name} сидит ваш человек. Он ворует умеренно и держит порядок.',
      'mode.conquer.all': 'Все окрестные земли и так под вами. Дальше — только чужие царства.',
      'mode.conquer.poor': 'У {name} гарнизон {garrison}. Нужно хотя бы {need} воинов, у вас {army}.',
      'mode.conquer.ok': '{name} взято. Потери: {loss} воинов. Новые люди не любят новых хозяев.',
      'mode.gov.summary': 'Казна {treasury}, налог {tax}, смута {unrest}, легитимность {legitimacy}.',
      'mode.news.unrest': 'В {name} волнения: жгли налоговый дом.',
      'mode.panel.workers': 'Работников',
      'mode.panel.price': 'Цена',
      'mode.panel.priceValue': '{price} денье',
      'mode.panel.stock': 'Склад',
      'mode.panel.cash': 'Касса',
      'mode.panel.cashValue': '{cash} денье',
      'mode.panel.demand': 'Спрос',
      'mode.panel.demandValue': '{n} в день'
    }
  });

  const S = () => DB.state;
  const t = (k, v) => I18N.t(k, v);
  function money(n) { return I18N.t(Number(n) === 1 ? 'mode.money.one' : 'mode.money.many', { n: n }); }
  function goods(key, qty) { return t((qty ? 'mode.goodsQty.' : 'mode.goods.') + key); }

  // Название дела берём из словаря при каждом обращении: смена языка
  // не должна оставлять в панели старое название.
  const TYPES = {
    bakery: {
      get name() { return t('mode.biz.bakery.name'); }, out: 'bread', inKey: 'flour', inQty: 2, batch: 10,
      basePrice: 4, demand: 22, rent: 8, wage: 20, spoilage: 0.18, skill: 'craft'
    },
    clothshop: {
      get name() { return t('mode.biz.clothshop.name'); }, out: 'cloth', inKey: 'wool', inQty: 2, batch: 1,
      basePrice: 140, demand: 6, rent: 10, wage: 24, spoilage: 0, skill: 'craft'
    }
  };

  function bizName(b) {
    return (b && TYPES[b.type]) ? TYPES[b.type].name : ((b && (b.name || b.type)) || '?');
  }

  /* ---------------- Производство ---------------- */

  function startBusiness(type, res) {
    const st = S();
    const t = TYPES[type];
    if (!t) return;
    if (st.hero.money.deniers < 60) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: I18N.t('mode.err.deposit', { have: st.hero.money.deniers }) });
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
    res.facts.push({ t: 'note', text: I18N.t('mode.start.first', { name: t.name.toLowerCase() }) });
    res.facts.push({ t: 'note', text: I18N.t('mode.start.second') });
  }

  function manage(text, res) {
    const st = S();
    if (!st.business) {
      if (/(пекарн|печь|хлеб)|\b(bakery|bake|baker|bread)\b/.test(text)) return startBusiness('bakery', res);
      if (/(тк[аа]|сукн|станок|шерст|мастерск)|\b(cloth|weav|weaver|loom|workshop|mill)\b/.test(text)) return startBusiness('clothshop', res);
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: I18N.t('mode.manage.none') });
      return;
    }
    const b = st.business;
    const t = TYPES[b.type];

    // Увольнение проверяется раньше найма: «fire a worker» и «уволить работника»
    // содержат слово worker/работник и иначе попадали в ветку найма (аудит §2.5).
    if (/(уволить|рассчитать)|\b(fire|dismiss|lay off|let go)\b/.test(text)) {
      if (b.workers > 1) {
        b.workers--;
        res.facts.push({ t: 'note', text: I18N.t('mode.fire', { workers: b.workers }) });
      } else {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: I18N.t('mode.fire.last') });
      }
      return;
    }
    if (/(нанять|работник|помощник)|\b(hire|worker|workers|apprentice|hand)\b/.test(text)) {
      b.workers++;
      res.facts.push({ t: 'note', text: I18N.t('mode.hire', { wage: money(b.wage), workers: b.workers }) });
      return;
    }
    const priceMatch = text.match(/цен[ауы]\s*(\d+(?:[.,]\d+)?)/) || text.match(/\bprice\s*(\d+(?:[.,]\d+)?)/);
    if (priceMatch) {
      b.price = Math.max(0.5, parseFloat(priceMatch[1].replace(',', '.')));
      res.facts.push({
        t: 'note',
        text: I18N.t('mode.price', { item: goods(t.out), price: money(b.price) })
      });
      return;
    }
    const buyMatch = text.match(/(закуп|купи|закупи)\D*(\d+)?/) || text.match(/\b(?:buy|stock|supply)\b\D*(\d+)?/);
    if (buyMatch) {
      // RU-шаблон даёт номер во второй группе, EN — в первой.
      const qty = Math.max(1, parseInt(buyMatch[2] || buyMatch[1] || '4', 10));
      const cost = qty * wholesale(t.inKey);
      if (st.hero.money.deniers + b.cash < cost) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: I18N.t('mode.raw.poor', { cost: money(cost) }) });
        return;
      }
      payFrom(b, cost);
      b.stock[t.inKey] = (b.stock[t.inKey] || 0) + qty;
      res.facts.push({ t: 'spend', text: money(cost) });
      res.facts.push({
        t: 'note',
        text: I18N.t('mode.raw.bought', { qty: qty, item: goods(t.inKey, true), stock: Math.round(b.stock[t.inKey]) })
      });
      return;
    }
    if (/(производ|произв|сделай|выпеки|испеч|пеки|работай)|\b(produce|production|make|bake|work the shop)\b/.test(text)) {
      const made = produce(b, t);
      res.facts.push({
        t: 'note',
        text: made ? I18N.t('mode.produce.ok', { made: made, item: goods(t.out, true) }) : I18N.t('mode.produce.none')
      });
      return;
    }
    if (/(прода|сбыт)|\b(sell|sale)\b/.test(text)) {
      const sold = sell(b, t, true);
      res.facts.push({ t: 'gain', text: money(sold.money) });
      res.facts.push({ t: 'note', text: I18N.t('mode.sold', { qty: sold.qty, item: goods(t.out, true), price: b.price, priceMoney: money(b.price) }) });
      return;
    }
    res.facts.push({
      t: 'note',
      text: I18N.t('mode.summary', {
        name: bizName(b).toLowerCase(), workers: b.workers, price: b.price, priceMoney: money(b.price), stock: stockLine(b)
      })
    });
  }

  function wholesale(key) {
    return { flour: 14, cord: 6, fuel: 8, wool: 40, bread: 4, cloth: 60 }[key] || 6;
  }
  function stockLine(b) {
    return Object.keys(b.stock).filter(k => b.stock[k] > 0)
      .map(k => goods(k) + ': ' + Math.round(b.stock[k])).join(', ') || t('mode.stock.empty');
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
    const demand = Math.round(t.demand * elasticity * (st.world.marketDay ? 1.5 : 1) * (1 + (st.hero.repute.port || 0) / 200));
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
      res.facts.push({ t: 'note', text: I18N.t('mode.seize.notready') });
      return;
    }
    const tpl = JSON.parse(JSON.stringify(DATA.realmTemplate));
    st.realm = tpl;
    st.realm.treasury = Math.max(0, Math.floor(st.hero.money.deniers / 2));
    st.realm.provinces = tpl.provinces.slice(0, 2);
    st.realm.month = 1;
    st.hero.money.deniers = Math.max(0, st.hero.money.deniers - st.realm.treasury);
    res.tier = 'ok';
    res.facts.push({ t: 'note', text: I18N.t('mode.seize.first') });
    res.facts.push({ t: 'note', text: I18N.t('mode.seize.second') });
  }

  function govern(text, res) {
    const st = S();
    if (!st.realm) return seize(res, text);
    const r = st.realm;

    const tax = text.match(/налог\D*(\d+)/) || text.match(/\btax\D*(\d+)/);
    if (tax) {
      r.taxRate = Math.max(0, Math.min(40, parseInt(tax[1], 10)));
      res.facts.push({ t: 'note', text: I18N.t('mode.tax', { rate: r.taxRate }) });
      return;
    }
    const army = text.match(/(набра|нанять|собра)\D*(\d+)?/) || text.match(/\b(recruit|raise|muster|hire)\b\D*(\d+)?/);
    if (army) {
      const n = Math.max(10, parseInt(army[2] || army[1] || '50', 10));
      const cost = n * 2;
      if (r.treasury < cost) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: I18N.t('mode.army.poor', { n: n, cost: money(cost), treasury: Math.round(r.treasury) }) });
        return;
      }
      r.treasury -= cost;
      r.army += n;
      r.legitimacy = ENG.clamp(r.legitimacy + 2, 0, 100);
      res.facts.push({ t: 'note', text: I18N.t('mode.army.ok', { n: r.army }) });
      return;
    }
    const road = /(дорог|мост)|\b(road|bridge)\b/.test(text);
    if (road) {
      const target = r.provinces.find(p => text.includes(p.name.toLowerCase())) || r.provinces[0];
      const cost = 40;
      if (r.treasury < cost) { res.tier = 'fail'; res.facts.push({ t: 'note', text: I18N.t('mode.road.poor', { treasury: Math.round(r.treasury) }) }); return; }
      r.treasury -= cost;
      target.roads++;
      target.unrest = ENG.clamp(target.unrest - 6, 0, 100);
      res.facts.push({ t: 'note', text: I18N.t('mode.road.ok', { name: target.name }) });
      return;
    }
    if (/(наместник|назнач)|\b(governor|appoint)\b/.test(text)) {
      const target = r.provinces.find(p => text.includes(p.name.toLowerCase())) || r.provinces[0];
      const cost = 25;
      if (r.treasury < cost) { res.tier = 'fail'; res.facts.push({ t: 'note', text: I18N.t('mode.gov.poor') }); return; }
      r.treasury -= cost;
      target.unrest = ENG.clamp(target.unrest - 10, 0, 100);
      r.legitimacy = ENG.clamp(r.legitimacy + 3, 0, 100);
      res.facts.push({ t: 'note', text: I18N.t('mode.gov.ok', { name: target.name }) });
      return;
    }
    if (/(поход|войн|взять|присоедин)|\b(campaign|conquer|invade|annex)\b/.test(text)) {
      const untaken = DATA.realmTemplate.provinces.filter(p => !r.provinces.find(x => x.id === p.id));
      if (!untaken.length) { res.facts.push({ t: 'note', text: I18N.t('mode.conquer.all') }); return; }
      const target = untaken[0];
      const need = target.garrison * 2;
      if (r.army < need) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: I18N.t('mode.conquer.poor', { name: target.name, garrison: target.garrison, need: need, army: r.army }) });
        return;
      }
      r.army -= Math.round(target.garrison * 0.6);
      r.provinces.push(Object.assign({}, target));
      r.legitimacy = ENG.clamp(r.legitimacy - 4, 0, 100);
      r.unrest = ENG.clamp(r.unrest + 8, 0, 100);
      res.facts.push({ t: 'note', text: I18N.t('mode.conquer.ok', { name: target.name, loss: Math.round(target.garrison * 0.6) }) });
      return;
    }
    res.facts.push({
      t: 'note',
      text: I18N.t('mode.gov.summary', {
        treasury: Math.round(r.treasury), tax: r.taxRate, unrest: Math.round(r.unrest), legitimacy: Math.round(r.legitimacy)
      })
    });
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
        st.world.news.unshift({ day: st.clock.day, text: I18N.t('mode.news.unrest', { name: p.name }) });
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
        kind: 'business', name: bizName(b),
        rows: [
          [I18N.t('mode.panel.workers'), b.workers],
          [I18N.t('mode.panel.price'), I18N.t('mode.panel.priceValue', { price: b.price })],
          [I18N.t('mode.panel.stock'), stockLine(b)],
          [I18N.t('mode.panel.cash'), I18N.t('mode.panel.cashValue', { cash: Math.round(b.cash) })],
          [I18N.t('mode.panel.demand'), I18N.t('mode.panel.demandValue', {
            n: Math.round(t.demand * Math.max(0.25, Math.min(1.7, 1 / Math.pow(b.price / (st.world.prices[t.out] || t.basePrice), 1.6))))
          })]
        ],
        ledger: b.ledger.slice(0, 6)
      };
    }
    return null;
  }

  return { manage, govern, businessDay, businessHour, realmMonth, snapshotPanel, TYPES };
})();
