/* 16. МОСТ МЕЖДУ ЭКОНОМИКОЙ И РЕЕСТРОМ ИМУЩЕСТВА.
   Покупка у существующего предприятия: реальный склад продавца, деньги
   покупателя/продавца и ItemLot входят в одну транзакцию KERNEL.run.
   Каталог FIRM_GOODS связывает товар с конкретным предприятием и его полями;
   добавление второго товара не требует второй копии buyBread.
   Товары без складского источника идут через buyMarket как внешний рынок. */
const TRADE = (() => {
  // goodId -> источник. Поля stockKey/priceKey/soldKey — имена в ECON2.
  const FIRM_GOODS = {
    bread: {
      goodId: 'bread', sellerId: 'bakery',
      stockKey: 'bread', priceKey: 'bread', soldKey: 'soldBread',
      totalSoldKey: 'soldBread', totalConsumedKey: 'consumedBread'
    },
    flour: {
      goodId: 'flour', sellerId: 'mill',
      stockKey: 'flour', priceKey: 'flour', soldKey: 'soldFlour'
    }
  };

  function round2(n) { return Math.round(Number(n) * 100) / 100; }

  function fail(code, message, extra) {
    return Object.assign({ ok: false, code: code, error: message }, extra || {});
  }

  function labelFor(goodId) {
    if (typeof I18N !== 'undefined' && I18N && I18N.has) {
      const keys = ['engine.item.' + goodId + '.name', 'engine.buy.' + goodId, 'db.inv.' + goodId + '.name'];
      for (const key of keys) if (I18N.has(key)) return I18N.t(key);
    }
    return goodId;
  }
  function noteFor(goodId) {
    if (typeof I18N !== 'undefined' && I18N && I18N.has && I18N.has('engine.item.' + goodId + '.note')) {
      return I18N.t('engine.item.' + goodId + '.note');
    }
    return '';
  }

  // Публичное описание источника: doBuy по нему решает, идти ли в buyFromFirm.
  function firmSource(goodId) {
    const s = FIRM_GOODS[goodId];
    if (!s) return null;
    return {
      goodId: s.goodId, sellerId: s.sellerId,
      stockKey: s.stockKey, priceKey: s.priceKey
    };
  }

  function resolveSource(goodId, sellerId) {
    if (!goodId || !Object.prototype.hasOwnProperty.call(FIRM_GOODS, goodId)) {
      return { ok: false, code: 'E_NO_SOURCE', error: 'у товара нет складского источника' };
    }
    const source = FIRM_GOODS[goodId];
    if (sellerId && sellerId !== source.sellerId) {
      return {
        ok: false, code: 'E_SOURCE',
        error: 'товар ' + goodId + ' продаётся не на ' + sellerId
      };
    }
    return { ok: true, source: source };
  }

  // Универсальная покупка из моделируемого склада предприятия.
  // API: buyFromFirm(state, operationId, { sellerId, goodId, qty|quantity }).
  function buyFromFirm(state, operationId, opts) {
    opts = opts || {};
    const rawQty = opts.qty != null ? opts.qty : opts.quantity;
    const qty = Number(rawQty == null ? 1 : rawQty);
    if (!isFinite(qty) || qty <= 0 || Math.floor(qty) !== qty) {
      return fail('E_QUANTITY', 'количество товара должно быть целым и > 0', { goodId: opts.goodId || null });
    }
    const resolved = resolveSource(opts.goodId, opts.sellerId);
    if (!resolved.ok) return fail(resolved.code, resolved.error, { goodId: opts.goodId || null });
    const source = resolved.source;
    if (typeof ECON2 === 'undefined' || !ECON2) {
      return fail('E_NO_ECONOMY', 'экономика предприятий не загружена', { goodId: source.goodId });
    }

    // Цену и наличие читаем через лёгкий зонд, не создавая econ2 в state до
    // транзакции. Если экономики ещё нет, draft создаст её сам.
    const probe = { econ2: state.econ2 || null };
    const pe = ECON2.ensure(probe);
    const probeFirm = pe && pe.firms && pe.firms[source.sellerId];
    if (!probeFirm) return fail('E_NO_FIRM', 'в экономике нет предприятия ' + source.sellerId);
    const price = round2(pe.price[source.priceKey]);
    if (!isFinite(price) || price <= 0) {
      return fail('E_PRICE', 'у предприятия нет корректной цены на ' + source.goodId);
    }

    const seller = { kind: 'firm', id: source.sellerId };
    const payload = {
      action: 'buy', goodId: source.goodId, qty: qty, price: price,
      seller: seller, place: state.place
    };
    return KERNEL.run(state, operationId, payload, draft => {
      const eco = draft.econ2 || ECON2.ensure(draft);
      const firm = eco && eco.firms && eco.firms[source.sellerId];
      if (!firm) return fail('E_NO_FIRM', 'в состоянии нет предприятия ' + source.sellerId);

      const stock = Number(firm[source.stockKey] || 0);
      const total = round2(price * qty);
      if (stock < qty) {
        return fail('E_STOCK', 'у продавца не хватает товара', {
          goodId: source.goodId, sellerId: source.sellerId,
          stock: stock, qty: qty, price: price, have: draft.hero.money.deniers
        });
      }
      if (Number(draft.hero.money.deniers) < total) {
        return fail('E_MONEY', 'не хватает денег', {
          goodId: source.goodId, sellerId: source.sellerId,
          price: total, have: draft.hero.money.deniers, stock: stock
        });
      }

      const made = KERNEL.receive(draft, {
        goodId: source.goodId, qty: qty, holder: { kind: 'person', id: 'hero' },
        source: { kind: 'purchase', ref: source.sellerId },
        place: draft.place, label: labelFor(source.goodId), note: noteFor(source.goodId)
      });
      if (!made.ok) return made;

      draft.hero.money.deniers = round2(Number(draft.hero.money.deniers) - total);
      firm.money = round2(Number(firm.money) + total);
      firm[source.stockKey] = stock - qty;
      if (source.soldKey) firm[source.soldKey] = Number(firm[source.soldKey] || 0) + qty;
      if (source.totalSoldKey && eco[source.totalSoldKey] != null) {
        eco[source.totalSoldKey] = Number(eco[source.totalSoldKey]) + qty;
      }
      if (source.totalConsumedKey && eco[source.totalConsumedKey] != null) {
        eco[source.totalConsumedKey] = Number(eco[source.totalConsumedKey]) + qty;
      }

      const ecoCheck = ECON2.validate(draft);
      if (!ecoCheck.ok) {
        return fail('E_ECONOMY', 'покупка нарушает баланс экономики', { issues: ecoCheck.issues });
      }
      return {
        ok: true, goodId: source.goodId, sellerId: source.sellerId,
        lotId: made.lotId, qty: qty, paid: total, price: price,
        seller: seller, source: { kind: 'purchase', ref: source.sellerId },
        effects: [made.lotId]
      };
    });
  }

  // Совместимый вход этапа B: хлеб — частный случай общего моста.
  function buyBread(state, operationId, opts) {
    opts = opts || {};
    return buyFromFirm(state, operationId, {
      sellerId: 'bakery', goodId: 'bread',
      qty: opts.qty != null ? opts.qty : opts.quantity
    });
  }

  // Общий адаптер для товаров без складского источника предприятия.
  // Это явно внешний рынок, а не движение с существующего склада.
  function buyMarket(state, operationId, opts) {
    opts = opts || {};
    const goodId = opts.goodId;
    const qty = Number(opts.qty == null ? 1 : opts.qty);
    const price = round2(opts.price);
    if (!goodId || !isFinite(qty) || qty <= 0 || Math.floor(qty) !== qty) {
      return fail('E_QUANTITY', 'некорректное количество товара');
    }
    if (!isFinite(price) || price <= 0) return fail('E_PRICE', 'некорректная цена товара');
    const payload = { action: 'buy', goodId: goodId, qty: qty, price: price, place: state.place };
    return KERNEL.run(state, operationId, payload, draft => {
      const total = round2(price * qty);
      if (Number(draft.hero.money.deniers) < total) {
        return fail('E_MONEY', 'не хватает денег', {
          price: total, have: draft.hero.money.deniers
        });
      }
      const made = KERNEL.receive(draft, {
        goodId: goodId, qty: qty, holder: { kind: 'person', id: 'hero' },
        source: { kind: 'purchase', ref: 'market' },
        place: draft.place, label: opts.label || labelFor(goodId), note: opts.note || noteFor(goodId)
      });
      if (!made.ok) return made;
      draft.hero.money.deniers = round2(Number(draft.hero.money.deniers) - total);
      return {
        ok: true, lotId: made.lotId, qty: qty, paid: total, price: price,
        source: { kind: 'purchase', ref: 'market' }, effects: [made.lotId]
      };
    });
  }

  return {
    buyFromFirm: buyFromFirm,
    buyBread: buyBread,
    buyMarket: buyMarket,
    firmSource: firmSource,
    labelFor: labelFor
  };
})();
