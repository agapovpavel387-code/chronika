/* ---- 02z.kernel.js — Interaction Kernel A: ItemLot Registry, rights and operations ----
   Авторитетное хранилище физического имущества. До A4 hero.inv остаётся
   отдельным legacy-списком; после A4 он становится read-only проекцией этого
   реестра. Контракт схемы — contracts/kernel/kernel.contracts.json. */
const KERNEL = (() => {
  const VERSION = 1;
  const MIGRATION_VERSION = 1;

  const UNIQUE_GOODS = new Set(['phone', 'lighter', 'jacket', 'sword', 'book', 'tool', 'ring', 'amulet']);
  const GOODS = new Set([
    'phone', 'lighter', 'wipes', 'jacket',
    'stick', 'rope', 'shard', 'rag', 'cloth', 'cord',
    'bread', 'ale', 'stew', 'cheese', 'salt', 'fish', 'grain', 'flour', 'wool', 'fuel', 'water',
    'cloak', 'shoes', 'lodging', 'sword', 'book', 'tool', 'ring', 'amulet'
  ]);
  const UNITS = {
    grain: 'kg', flour: 'kg', salt: 'kg', wool: 'kg',
    water: 'liter', cloth: 'meter',
    bread: 'piece', ale: 'piece', stew: 'piece', cheese: 'piece', fish: 'piece',
    fuel: 'bundle'
  };
  const SOURCE_KINDS = new Set(['migration', 'genesis', 'production', 'resource', 'purchase', 'gift']);
  const ACTIONS = {
    use: ['use', 'consume', 'access', 'possession'],
    consume: ['consume', 'use', 'access'],
    transfer: ['transfer', 'title'],
    title: ['title', 'transfer']
  };

  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const stable = value => {
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === 'object') {
      const out = {};
      Object.keys(value).sort().forEach(k => { out[k] = stable(value[k]); });
      return out;
    }
    return value;
  };
  const hash = value => {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.hash64 === 'function') return SIM.hash64(JSON.stringify(stable(value)));
    const str = JSON.stringify(stable(value));
    let a = 0x811c9dc5 | 0;
    let b = 0x9e3779b9 | 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      a ^= c; a = Math.imul(a, 16777619);
      b ^= (c + i); b = Math.imul(b, 2246822519); b ^= b >>> 13;
    }
    return ('00000000' + (a >>> 0).toString(16)).slice(-8) + ('00000000' + (b >>> 0).toString(16)).slice(-8);
  };
  const nowT = state => (state && state.sim && Number.isFinite(Number(state.sim.T))) ? Number(state.sim.T) : 0;
  const failure = (code, message, extra) => Object.assign({ ok: false, code: code, error: message || code }, extra || {});
  const id = v => typeof v === 'string' && /^[a-z][a-z0-9_-]{1,63}$/.test(v);
  const ref = v => !!(v && id(v.id) && typeof v.kind === 'string');

  function emptyKernel() {
    return {
      schema: VERSION,
      itemLots: {},
      rights: {},
      accounts: {},
      entities: {},
      households: {},
      deals: {},
      contracts: {},
      obligations: {},
      postings: {},
      events: {},
      operations: {},
      labels: {},
      opSeq: 0,
      eventSeq: 0,
      lotSeq: 0,
      migration: null,
      projection: false
    };
  }

  function ensureState(state) {
    if (!state || typeof state !== 'object') return null;
    if (!state.kernel || typeof state.kernel !== 'object' || Array.isArray(state.kernel)) state.kernel = emptyKernel();
    const k = state.kernel;
    if (k.schema == null) k.schema = VERSION;
    ['itemLots', 'rights', 'accounts', 'entities', 'households', 'deals', 'contracts', 'obligations', 'postings', 'events', 'operations', 'labels'].forEach(key => {
      if (!k[key] || typeof k[key] !== 'object' || Array.isArray(k[key])) k[key] = {};
    });
    if (!Number.isFinite(Number(k.opSeq))) k.opSeq = 0;
    if (!Number.isFinite(Number(k.eventSeq))) k.eventSeq = 0;
    if (!Number.isFinite(Number(k.lotSeq))) k.lotSeq = 0;
    if (k.projection !== true) k.projection = false;
    return k;
  }

  function knownGood(goodId) {
    if (!id(goodId)) return false;
    if (GOODS.has(goodId)) return true;
    try {
      if (typeof DATA !== 'undefined' && DATA) {
        if (DATA.prices && Object.prototype.hasOwnProperty.call(DATA.prices, goodId)) return true;
        if (DATA.recipes) {
          for (const key of Object.keys(DATA.recipes)) {
            const r = DATA.recipes[key] || {};
            if (r.inputs && Object.prototype.hasOwnProperty.call(r.inputs, goodId)) return true;
            if (r.out && Object.prototype.hasOwnProperty.call(r.out, goodId)) return true;
          }
        }
        if (DATA.start && Array.isArray(DATA.start.inv) && DATA.start.inv.some(x => x && x.id === goodId)) return true;
      }
    } catch (e) { /* DATA может быть ещё не загружен в отдельных тестах */ }
    return false;
  }

  function unitFor(goodId) { return UNITS[goodId] || 'piece'; }

  function subjectKnown(state, sref) {
    if (!state) return true; // структурная проверка без контекста мира
    if (!ref(sref)) return false;
    if (sref.kind === 'foreign' || sref.kind === 'none') return true;
    if (sref.id === 'hero') return true;
    if (state.hero && state.hero.id && state.hero.id === sref.id) return true;
    if (state.people && state.people[sref.id]) return true;
    if (state.agents && state.agents.list && state.agents.list[sref.id]) return true;
    if (state.kernel && state.kernel.entities && state.kernel.entities[sref.id]) return true;
    if (state.kernel && state.kernel.households && state.kernel.households[sref.id]) return true;
    return false;
  }

  function titleErrors(state, title, at) {
    const errs = [];
    if (!title || typeof title !== 'object') return [at + ': title отсутствует'];
    if (!Array.isArray(title.claims)) return [at + ': title.claims не список'];
    const claims = title.claims;
    const seen = new Set();
    claims.forEach((claim, i) => {
      if (!claim || !ref(claim.subject)) errs.push(at + '.claims[' + i + ']: некорректный субъект');
      else if (!subjectKnown(state, claim.subject)) errs.push(at + '.claims[' + i + ']: неизвестный субъект ' + claim.subject.id);
      if (claim && claim.subject && claim.subject.id) {
        if (seen.has(claim.subject.id)) errs.push(at + '.claims[' + i + ']: повтор субъекта');
        seen.add(claim.subject.id);
      }
      if (claim && claim.share != null) {
        if (typeof claim.share !== 'number' || claim.share < 0 || claim.share > 1) errs.push(at + '.claims[' + i + ']: доля вне 0..1');
      }
    });
    if (title.status === 'clear') {
      if (title.regime === 'private') {
        if (claims.length !== 1 || claims[0].share !== 1) errs.push(at + ': private/clear требует один claim с долей 1');
      } else if (title.regime === 'joint') {
        if (!claims.length) errs.push(at + ': joint/clear требует claims');
        const sum = claims.reduce((n, c) => n + (c && typeof c.share === 'number' ? c.share : 0), 0);
        if (Math.abs(sum - 1) > 1e-9) errs.push(at + ': joint/clear: сумма долей не равна 1');
      } else if (title.regime === 'unowned') {
        if (claims.length) errs.push(at + ': unowned не может иметь claims');
      } else if ((title.regime === 'communal' || title.regime === 'public') && !claims.length) {
        errs.push(at + ': ' + title.regime + ' требует субъекта-собственника');
      }
    } else if (title.status === 'disputed') {
      if (!claims.length) errs.push(at + ': disputed требует конкурирующие claims');
    }
    return errs;
  }

  function validateLot(state, lot, at, key) {
    at = at || '$.lot';
    const errs = [];
    if (!lot || typeof lot !== 'object') return [at + ': не объект'];
    if (typeof KERNEL_VALIDATE !== 'undefined' && KERNEL_VALIDATE) {
      try { errs.push.apply(errs, KERNEL_VALIDATE.def('ItemLot', lot).map(x => x.replace(/^\$/, at))); }
      catch (e) { errs.push(at + ': ' + e.message); }
    }
    if (key && lot.id !== key) errs.push(at + ': id не совпадает с ключом ' + key);
    if (!knownGood(lot.goodId)) errs.push(at + ': неизвестный goodId ' + lot.goodId);
    if (!subjectKnown(state, lot.holder)) errs.push(at + ': неизвестный holder ' + (lot.holder && lot.holder.id));
    if (!lot.place || !id(lot.place)) errs.push(at + ': некорректное место');
    else if (typeof DATA !== 'undefined' && DATA && DATA.places && !DATA.places[lot.place] && (!state || lot.place !== state.place)) {
      errs.push(at + ': неизвестное место ' + lot.place);
    }
    errs.push.apply(errs, titleErrors(state, lot.title, at + '.title'));
    if (lot.tracking === 'individual') {
      if (!lot.instanceId) errs.push(at + ': individual требует instanceId');
      if (lot.qty !== 1) errs.push(at + ': individual qty должен быть 1');
    } else if (lot.tracking === 'bulk' && lot.instanceId) {
      errs.push(at + ': bulk не должен иметь instanceId');
    }
    return errs;
  }

  function validateRight(state, right, at, key) {
    at = at || '$.right';
    const errs = [];
    if (!right || typeof right !== 'object') return [at + ': не объект'];
    if (typeof KERNEL_VALIDATE !== 'undefined' && KERNEL_VALIDATE) {
      try { errs.push.apply(errs, KERNEL_VALIDATE.def('Right', right).map(x => x.replace(/^\$/, at))); }
      catch (e) { errs.push(at + ': ' + e.message); }
    }
    if (key && right.id !== key) errs.push(at + ': id не совпадает с ключом ' + key);
    if (!subjectKnown(state, right.subject)) errs.push(at + ': неизвестный субъект права');
    if (right.object && right.object.kind === 'itemLot' && state && state.kernel && !state.kernel.itemLots[right.object.id]) {
      errs.push(at + ': неизвестная партия ' + right.object.id);
    }
    if (right.validToT != null && right.validToT < right.validFromT) errs.push(at + ': срок права перевёрнут');
    return errs;
  }

  function validateKernel(state) {
    const report = { schema: [], semantic: [], compatibility: [] };
    if (typeof KERNEL_VALIDATE === 'undefined' || !KERNEL_VALIDATE) {
      report.compatibility.push('контракты ядра не подключены');
      return report;
    }
    if (!state || !state.kernel) {
      report.compatibility.push('ядро не создано: сохранение использует старую модель инвентаря');
      return report;
    }
    const k = state.kernel;
    if (k.schema !== VERSION) report.compatibility.push('kernel.schema ' + k.schema + ' вместо ' + VERSION);
    if (!k.migration) report.compatibility.push('kernel.migration не записан');
    Object.keys(k.itemLots || {}).sort().forEach(lotId => {
      const errs = validateLot(state, k.itemLots[lotId], 'kernel.itemLots[' + lotId + ']', lotId);
      errs.forEach(x => (x.indexOf('неизвестный') >= 0 || x.indexOf('id не совпадает') >= 0 || x.indexOf('требует') >= 0 || x.indexOf('не должен') >= 0 || x.indexOf('должен') >= 0 ? report.semantic : report.schema).push(x));
    });
    Object.keys(k.rights || {}).sort().forEach(rightId => {
      validateRight(state, k.rights[rightId], 'kernel.rights[' + rightId + ']', rightId).forEach(x => report.semantic.push(x));
    });
    // Остальные коллекции ядра проверяются теми же контрактами. ItemLot и
    // Right имеют собственные семантические проверки выше.
    const COLLECTIONS = {
      deals: 'Deal', contracts: 'Contract', obligations: 'Obligation',
      entities: 'EntityRecord', accounts: 'Account', households: 'Household', postings: 'Posting',
      events: 'Event'
    };
    Object.keys(COLLECTIONS).forEach(key => {
      Object.keys(k[key] || {}).sort().forEach(rowId => {
        const label = 'kernel.' + key + '[' + rowId + ']';
        try {
          KERNEL_VALIDATE.def(COLLECTIONS[key], k[key][rowId]).forEach(x => report.schema.push(x.replace(/^\$/, label)));
        } catch (e) {
          report.schema.push(label + ': ' + e.message);
        }
      });
    });
    // Уникальность индивидуальных экземпляров.
    const instances = new Set();
    Object.keys(k.itemLots || {}).forEach(lotId => {
      const lot = k.itemLots[lotId];
      if (lot && lot.tracking === 'individual' && lot.instanceId) {
        if (instances.has(lot.instanceId)) report.semantic.push('kernel.itemLots[' + lotId + ']: повтор instanceId ' + lot.instanceId);
        instances.add(lot.instanceId);
      }
    });
    return report;
  }

  function get(state, lotId) { return state && state.kernel && state.kernel.itemLots ? state.kernel.itemLots[lotId] || null : null; }
  function getRight(state, rightId) { return state && state.kernel && state.kernel.rights ? state.kernel.rights[rightId] || null : null; }
  function list(state, filters) {
    filters = filters || {};
    const rows = Object.keys(state && state.kernel && state.kernel.itemLots || {})
      .sort()
      .map(id => state.kernel.itemLots[id]);
    return rows.filter(lot => {
      if (filters.holder && (!lot.holder || lot.holder.id !== filters.holder)) return false;
      if (filters.goodId && lot.goodId !== filters.goodId) return false;
      if (filters.tracking && lot.tracking !== filters.tracking) return false;
      return true;
    });
  }

  function labelFor(state, lot) {
    const k = state && state.kernel;
    const label = k && k.labels && k.labels[lot.id];
    if (label && label.name) return label.name;
    const keys = ['db.inv.' + lot.goodId + '.name', 'engine.item.' + lot.goodId + '.name', 'engine.buy.' + lot.goodId, 'engine.goods.' + lot.goodId];
    for (const key of keys) {
      if (typeof I18N !== 'undefined' && I18N && typeof I18N.has === 'function' && I18N.has(key)) return I18N.t(key);
    }
    return lot.goodId;
  }

  function noteFor(state, lot) {
    const k = state && state.kernel;
    const label = k && k.labels && k.labels[lot.id];
    if (label && typeof label.note === 'string') return label.note;
    const keys = ['db.inv.' + lot.goodId + '.note', 'engine.item.' + lot.goodId + '.note'];
    for (const key of keys) {
      if (typeof I18N !== 'undefined' && I18N && typeof I18N.has === 'function' && I18N.has(key)) return I18N.t(key);
    }
    return '';
  }

  function projectInventory(state, holderId) {
    if (!state || !state.kernel) return Object.freeze([]);
    const who = holderId || 'hero';
    const orderOf = lot => {
      const label = state.kernel.labels && state.kernel.labels[lot.id];
      return label && Number.isFinite(Number(label.order)) ? Number(label.order) : 1e9;
    };
    const rows = list(state, { holder: who }).sort((a, b) => (orderOf(a) - orderOf(b)) || a.id.localeCompare(b.id)).map(lot => {
      const item = {
        id: lot.goodId,
        name: labelFor(state, lot),
        qty: lot.qty,
        note: noteFor(state, lot)
      };
      // lotId нужен legacy-адаптерам, но не является частью старой формы inv:
      // non-enumerable, чтобы не попадать в JSON и golden-сравнения.
      Object.defineProperty(item, 'lotId', { value: lot.id, enumerable: false, configurable: false, writable: false });
      return Object.freeze(item);
    });
    return Object.freeze(rows);
  }

  function installProjection(state) {
    if (!state || !state.hero || !state.kernel || !state.kernel.projection) return false;
    const hero = state.hero;
    const getter = function () { return projectInventory(state, 'hero'); };
    getter.__kernelProjection = true;
    try {
      Object.defineProperty(hero, 'inv', {
        configurable: true,
        enumerable: false,
        get: getter,
        set: function () {
          const e = new Error('E_PROJECTION_WRITE: hero.inv доступен только для чтения');
          e.code = 'E_PROJECTION_WRITE';
          throw e;
        }
      });
    } catch (e) {
      return false;
    }
    return true;
  }

  function isProjectionInstalled(state) {
    if (!state || !state.hero) return false;
    const desc = Object.getOwnPropertyDescriptor(state.hero, 'inv');
    return !!(desc && desc.get && desc.get.__kernelProjection);
  }

  function makeTitle(subject, basis) {
    return { regime: 'private', status: 'clear', claims: [{ subject: clone(subject), share: 1, basis: basis || 'ownership' }] };
  }

  function nextLotId(state, sourceKey) {
    ensureState(state);
    const k = state.kernel;
    k.lotSeq = Number(k.lotSeq || 0) + 1;
    return 'lot_' + hash({ source: sourceKey, seq: k.lotSeq });
  }

  function prepareLot(state, input) {
    input = input || {};
    const source = input.source;
    if (!source || !SOURCE_KINDS.has(source.kind)) return { ok: false, code: 'E_SOURCE_MISSING', error: 'нет допустимого источника партии' };
    if (!knownGood(input.goodId)) return { ok: false, code: 'E_UNKNOWN_GOOD', error: 'неизвестный товар ' + input.goodId };
    const holder = input.holder || { kind: 'person', id: 'hero' };
    if (!subjectKnown(state, holder)) return { ok: false, code: 'E_UNKNOWN_SUBJECT', error: 'неизвестный держатель ' + holder.id };
    const qty = Number(input.qty);
    if (!isFinite(qty) || qty <= 0) return { ok: false, code: 'E_QUANTITY', error: 'количество должно быть > 0' };
    const tracking = input.tracking || (UNIQUE_GOODS.has(input.goodId) && qty === 1 ? 'individual' : 'bulk');
    if (tracking === 'individual' && (qty !== 1 || !UNIQUE_GOODS.has(input.goodId))) return { ok: false, code: 'E_INVALID_LOT', error: 'individual допустим только для уникального предмета в количестве 1' };
    const lotId = input.id || nextLotId(state, { goodId: input.goodId, source: source, holder: holder, qty: qty, at: nowT(state) });
    if (!id(lotId)) return { ok: false, code: 'E_INVALID_LOT', error: 'некорректный id партии' };
    if (state.kernel.itemLots[lotId]) return { ok: false, code: 'E_DUPLICATE', error: 'партия уже существует: ' + lotId };
    const at = input.atT != null ? Number(input.atT) : nowT(state);
    const lot = {
      id: lotId,
      goodId: input.goodId,
      tracking: tracking,
      qty: qty,
      unit: input.unit || unitFor(input.goodId),
      title: input.title || makeTitle(holder, source.kind === 'migration' ? 'ownership' : 'ownership'),
      holder: clone(holder),
      place: input.place || state.place || 'wharf',
      quality: input.quality == null ? 100 : Number(input.quality),
      condition: input.condition == null ? 100 : Number(input.condition),
      flags: Array.isArray(input.flags) ? input.flags.slice() : [],
      provenance: Array.isArray(input.provenance) && input.provenance.length
        ? clone(input.provenance)
        : [{ cause: source.kind === 'migration' ? 'migration' : (source.kind === 'genesis' ? 'genesis' : (source.kind === 'purchase' ? 'purchase' : (source.kind === 'gift' ? 'gift' : 'production'))), ref: source.ref == null ? null : source.ref, atT: at }],
      createdAtT: input.createdAtT != null ? Number(input.createdAtT) : at,
      updatedAtT: at,
      rev: input.rev != null ? Number(input.rev) : 1
    };
    if (tracking === 'individual') lot.instanceId = input.instanceId || ('inst_' + hash({ lot: lotId, goodId: input.goodId }));
    if (input.container) lot.container = input.container;
    if (input.rights) lot.rights = input.rights.slice();
    if (input.label || input.note) state.kernel.labels[lotId] = { name: input.label || '', note: input.note || '', order: Number((state.kernel.migration && state.kernel.migration.count) || 0) + Number(state.kernel.lotSeq || 0) };
    const errs = validateLot(state, lot, '$.lot', lot.id);
    if (errs.length) return { ok: false, code: 'E_INVALID_LOT', error: errs.join('; '), issues: errs };
    return { ok: true, lot: lot };
  }

  function createLot(state, input) {
    ensureState(state);
    const prep = prepareLot(state, input);
    if (!prep.ok) return prep;
    state.kernel.itemLots[prep.lot.id] = prep.lot;
    return { ok: true, lot: clone(prep.lot), lotId: prep.lot.id, source: input && input.source ? clone(input.source) : null };
  }

  // Легальное получение товара (покупка, добыча, выпуск): сначала
  // пополняем существующий bulk-стек, иначе создаём source-bound партию.
  // Мутация ItemLot остаётся внутри Kernel, а не в игровом модуле.
  function receive(state, req) {
    ensureState(state);
    req = req || {};
    const qty = Number(req.qty);
    if (!isFinite(qty) || qty <= 0) return failure('E_QUANTITY', 'количество должно быть > 0');
    const holder = req.holder || { kind: 'person', id: 'hero' };
    if (!knownGood(req.goodId)) return failure('E_UNKNOWN_GOOD', 'неизвестный товар ' + req.goodId);
    if (!sourceOk(req.source)) return failure('E_SOURCE_MISSING', 'нет допустимого источника партии');
    const existing = list(state, { holder: holder.id, goodId: req.goodId }).find(l => {
      if (l.tracking !== 'bulk') return false;
      if (!l.title || l.title.status !== 'clear' || !Array.isArray(l.title.claims)) return false;
      return l.title.claims.some(c => c.subject && c.subject.id === holder.id && (c.share == null || c.share > 0));
    });
    if (existing) {
      existing.qty += qty;
      existing.rev += 1;
      existing.updatedAtT = nowT(state);
      return { ok: true, lot: clone(existing), lotId: existing.id, created: false, source: clone(req.source) };
    }
    const made = createLot(state, {
      goodId: req.goodId, qty: qty, holder: holder, source: req.source, place: req.place || state.place,
      label: req.label, note: req.note, quality: req.quality, condition: req.condition
    });
    if (!made.ok) return made;
    return { ok: true, lot: made.lot, lotId: made.lotId, created: true };
  }

  function sourceOk(source) {
    return !!(source && SOURCE_KINDS.has(source.kind));
  }

  function destroyLot(state, lotId, qty, reason) {
    const lot = get(state, lotId);
    if (!lot) return failure('E_NOT_FOUND', 'партия не найдена: ' + lotId);
    const n = Number(qty);
    if (!isFinite(n) || n <= 0 || n > lot.qty) return failure('E_INSUFFICIENT_QTY', 'недостаточно количества');
    if (n === lot.qty) {
      delete state.kernel.itemLots[lotId];
      delete state.kernel.labels[lotId];
    } else {
      lot.qty -= n;
      lot.rev += 1;
      lot.updatedAtT = nowT(state);
    }
    return { ok: true, lotId: lotId, qty: n, reason: reason || 'destroy' };
  }

  function split(state, lotId, qty) {
    const lot = get(state, lotId);
    if (!lot) return failure('E_NOT_FOUND', 'партия не найдена: ' + lotId);
    if (lot.tracking !== 'bulk') return failure('E_INVALID_TRACKING', 'individual-партию нельзя разделить');
    const n = Number(qty);
    if (!isFinite(n) || n <= 0 || n >= lot.qty) return failure('E_QUANTITY', 'разделение должно быть > 0 и меньше исходного');
    const newId = 'lot_' + hash({ parent: lot.id, qty: n, rev: lot.rev, at: nowT(state) });
    if (state.kernel.itemLots[newId]) return failure('E_DUPLICATE', 'id разделённой партии уже существует');
    const child = clone(lot);
    child.id = newId;
    child.qty = n;
    child.rev = 1;
    child.createdAtT = nowT(state);
    child.updatedAtT = nowT(state);
    child.provenance = (child.provenance || []).concat([{ cause: 'production', ref: 'split', atT: nowT(state) }]);
    lot.qty -= n;
    lot.rev += 1;
    lot.updatedAtT = nowT(state);
    state.kernel.itemLots[newId] = child;
    if (state.kernel.labels[lot.id]) state.kernel.labels[newId] = clone(state.kernel.labels[lot.id]);
    return { ok: true, sourceLotId: lot.id, lotId: newId, qty: n };
  }

  function transferPossession(state, req) {
    const lot = get(state, req.lotId);
    if (!lot) return failure('E_NOT_FOUND', 'партия не найдена: ' + req.lotId);
    if (!subjectKnown(state, req.to)) return failure('E_UNKNOWN_SUBJECT', 'неизвестный получатель');
    if (req.from && (!lot.holder || lot.holder.id !== req.from.id)) return failure('E_STATE', 'держатель не совпадает');
    const auth = req.authorization || { mode: 'right' };
    if (auth.mode !== 'none') {
      const actor = req.actor || { kind: 'person', id: 'hero' };
      const right = resolveRight(state, { subject: actor, action: 'transfer', lotId: lot.id });
      if (!right.ok) return failure('E_RIGHTS', 'нет права на передачу владения', { violation: { code: 'no_right', subject: actor, object: lot.id } });
    }
    const qty = Number(req.qty == null ? lot.qty : req.qty);
    if (!isFinite(qty) || qty <= 0 || qty > lot.qty) return failure('E_INSUFFICIENT_QTY', 'недостаточно количества');
    const from = clone(lot.holder);
    let moved = lot;
    if (qty < lot.qty) {
      const sp = split(state, lot.id, qty);
      if (!sp.ok) return sp;
      moved = get(state, sp.lotId);
    }
    moved.holder = clone(req.to);
    if (req.place) moved.place = req.place;
    moved.rev += 1;
    moved.updatedAtT = nowT(state);
    return { ok: true, lotId: moved.id, qty: qty, from: from, to: clone(req.to), split: moved.id !== lot.id };
  }

  function transferTitle(state, req) {
    const lot = get(state, req.lotId);
    if (!lot) return failure('E_NOT_FOUND', 'партия не найдена: ' + req.lotId);
    if (lot.title && lot.title.status === 'disputed') return failure('E_TITLE_DISPUTED', 'спорная собственность: передача запрещена');
    if (!subjectKnown(state, req.to)) return failure('E_UNKNOWN_SUBJECT', 'неизвестный получатель');
    const actor = req.actor || { kind: 'person', id: 'hero' };
    const auth = req.authorization || { mode: 'right' };
    if (auth.mode !== 'none') {
      const right = resolveRight(state, { subject: actor, action: 'title', lotId: lot.id });
      if (!right.ok) return failure('E_RIGHTS', 'нет права распоряжаться собственностью', { violation: { code: 'no_right', subject: actor, object: lot.id } });
    }
    const qty = Number(req.qty == null ? lot.qty : req.qty);
    if (!isFinite(qty) || qty <= 0 || qty > lot.qty) return failure('E_INSUFFICIENT_QTY', 'недостаточно количества');
    let target = lot;
    if (qty < lot.qty) {
      const sp = split(state, lot.id, qty);
      if (!sp.ok) return sp;
      target = get(state, sp.lotId);
    }
    target.title = makeTitle(req.to, req.basis || 'ownership');
    target.rev += 1;
    target.updatedAtT = nowT(state);
    return { ok: true, lotId: target.id, qty: qty, holder: target.holder, to: clone(req.to), title: clone(target.title) };
  }

  function consume(state, req) {
    const lot = get(state, req.lotId);
    if (!lot) return failure('E_NOT_FOUND', 'партия не найдена: ' + req.lotId);
    const qty = Number(req.qty == null ? 1 : req.qty);
    if (!isFinite(qty) || qty <= 0 || qty > lot.qty) return failure('E_INSUFFICIENT_QTY', 'недостаточно количества');
    if (req.unit && lot.unit && req.unit !== lot.unit) return failure('E_QUANTITY', 'единица измерения не совпадает');
    const auth = req.authorization || { mode: 'right' };
    if (auth.mode !== 'none') {
      const actor = req.actor || { kind: 'person', id: 'hero' };
      const right = resolveRight(state, { subject: actor, action: 'consume', lotId: lot.id });
      if (!right.ok) return failure('E_RIGHTS', 'нет права расходовать партию');
    }
    const res = destroyLot(state, lot.id, qty, req.reason || 'consume');
    if (!res.ok) return res;
    return { ok: true, lotId: lot.id, qty: qty, need: req.need || null };
  }

  function resolveRight(state, req) {
    req = req || {};
    const lot = req.lotId ? get(state, req.lotId) : null;
    if (!lot) return { ok: false, code: 'E_NOT_FOUND', error: 'партия не найдена' };
    const subject = req.subject || { kind: 'person', id: 'hero' };
    const action = req.action || 'use';
    const allowedKinds = ACTIONS[action] || [action];
    const claims = (lot.title && lot.title.status === 'clear' && Array.isArray(lot.title.claims)) ? lot.title.claims : [];
    if (claims.some(c => c.subject && c.subject.id === subject.id && (c.share == null || c.share > 0))) {
      return { ok: true, basis: 'ownership', computed: true };
    }
    if (action === 'use' || action === 'consume') {
      if (lot.holder && lot.holder.id === subject.id) return { ok: true, basis: 'possession', computed: true };
    }
    const rights = Object.keys(state.kernel.rights || {}).map(id => state.kernel.rights[id]);
    for (const right of rights) {
      if (!right || !right.subject || right.subject.id !== subject.id) continue;
      if (right.object && right.object.kind === 'itemLot' && right.object.id !== lot.id) continue;
      if (allowedKinds.indexOf(right.kind) < 0) continue;
      if (right.validFromT != null && nowT(state) < right.validFromT) continue;
      if (right.validToT != null && nowT(state) > right.validToT) continue;
      return { ok: true, basis: right.basis, rightId: right.id, computed: false };
    }
    return { ok: false, code: 'E_RIGHTS', error: 'нет права на действие ' + action };
  }

  function publicResult(state, res) {
    const out = clone(res || {});
    out.ok = true;
    out.operationId = res && res.operationId ? res.operationId : null;
    out.effects = res && res.effects ? res.effects : [];
    out.events = res && res.events ? res.events : [];
    return out;
  }

  function applyDraft(state, draft) {
    if (!state || !draft) return;
    if (draft.kernel) state.kernel = draft.kernel;
    if (draft.hero && state.hero) {
      Object.keys(draft.hero).forEach(key => {
        if (key !== 'inv') state.hero[key] = draft.hero[key];
      });
    }
    if (draft.econ2) state.econ2 = draft.econ2;
    if (draft.place != null) state.place = draft.place;
    if (state.kernel && state.kernel.projection) installProjection(state);
  }

  // Транзакция операции не клонирует весь мир (600 агентов): атомарность
  // нужна только для Kernel, полей героя и небольшого экономического контура,
  // который меняют сквозные операции (покупка у пекарни). Остальные поля
  // доступны только для чтения (people/agents/sim.T).
  function operationDraft(state) {
    const hero = {};
    if (state.hero) {
      Object.keys(state.hero).forEach(key => { if (key !== 'inv') hero[key] = clone(state.hero[key]); });
    }
    return {
      kernel: clone(state.kernel),
      hero: hero,
      econ2: state.econ2 ? clone(state.econ2) : null,
      people: state.people,
      agents: state.agents,
      place: state.place,
      run: state.run,
      sim: state.sim ? { T: state.sim.T } : null
    };
  }

  function appendEvent(state, operation, result, fingerprint, operationId) {
    const k = ensureState(state);
    k.eventSeq = Number(k.eventSeq || 0) + 1;
    const at = nowT(state);
    const eventId = 'ev_' + k.eventSeq;
    const sourceKind = result && result.source && result.source.kind;
    const cause = sourceKind === 'purchase' || sourceKind === 'gift' ? sourceKind :
      sourceKind === 'production' ? 'production' : sourceKind === 'migration' ? 'migration' : 'other';
    const holder = (result && result.to) || (result && result.lot && result.lot.holder) || { kind: 'person', id: 'hero' };
    const effects = [];
    if (result && result.lotId) effects.push(result.lotId);
    if (result && result.sourceLotId) effects.push(result.sourceLotId);
    if (result && Array.isArray(result.effects)) result.effects.forEach(x => { if (id(x) && effects.indexOf(x) < 0) effects.push(x); });
    const ev = {
      id: eventId,
      run: typeof state.run === 'string' ? state.run : 'legacy',
      seq: k.eventSeq,
      atT: at,
      type: operation || 'operation',
      cause: cause,
      legality: 'lawful',
      actor: { kind: 'person', id: 'hero' },
      targets: [clone(holder)],
      placeId: id(state.place) ? state.place : 'wharf',
      actionId: id(operation) ? operation : 'none',
      dealId: 'none',
      effects: effects,
      witnesses: [],
      visibility: 'private',
      payload: { operationId: operationId || null, fingerprint: fingerprint || null }
    };
    k.events[eventId] = ev;
    return eventId;
  }

  function run(state, operationId, fingerprint, fn) {
    ensureState(state);
    const k = state.kernel;
    const opId = operationId || ('op_' + (Number(k.opSeq || 0) + 1));
    const fp = hash(fingerprint == null ? { op: opId } : fingerprint);
    if (k.operations[opId]) {
      const old = k.operations[opId];
      if (old.fingerprint !== fp) return failure('E_DUPLICATE', 'operationId уже использован с другими параметрами');
      return Object.assign({}, clone(old.result), { replayed: true });
    }
    const draft = operationDraft(state);
    ensureState(draft);
    let result;
    try {
      result = fn(draft, draft.kernel);
    } catch (e) {
      return failure(e.code || 'E_STATE', e.message || 'операция не выполнена');
    }
    if (!result || result.ok === false) return result || failure('E_STATE', 'операция не выполнена');
    const eventId = appendEvent(draft, (fingerprint && (fingerprint.action || fingerprint.kind)) || operationId, result, fp, opId);
    result.events = (result.events || []).concat([eventId]);
    const check = validateKernel(draft);
    if (check.schema.length || check.semantic.length) {
      return failure('E_ATOMIC', 'операция нарушает инварианты', { issues: check.schema.concat(check.semantic) });
    }
    draft.kernel.opSeq = Number(draft.kernel.opSeq || 0) + 1;
    const out = publicResult(draft, result);
    out.operationId = opId;
    draft.kernel.operations[opId] = { fingerprint: fp, result: out, atT: nowT(draft) };
    applyDraft(state, draft);
    return Object.assign({}, clone(out), { legacy: result.legacy || null });
  }

  function opId(state) {
    ensureState(state);
    state.kernel.opSeq = Number(state.kernel.opSeq || 0) + 1;
    return 'op_' + state.kernel.opSeq;
  }

  function splitOp(state, operationId, lotId, qty) {
    return run(state, operationId, { kind: 'split', lotId: lotId, qty: qty }, draft => split(draft, lotId, qty));
  }

  function transferPossessionOp(state, operationId, req) {
    return run(state, operationId, { kind: 'transferPossession', req: req }, draft => transferPossession(draft, req));
  }

  function transferTitleOp(state, operationId, req) {
    return run(state, operationId, { kind: 'transferTitle', req: req }, draft => transferTitle(draft, req));
  }

  function consumeOp(state, operationId, req) {
    return run(state, operationId, { kind: 'consume', req: req }, draft => consume(draft, req));
  }

  function createOp(state, operationId, input) {
    return run(state, operationId, { kind: 'createLot', input: input }, draft => createLot(draft, input));
  }

  function migrateState(state, opts) {
    opts = opts || {};
    if (!state || typeof state !== 'object') return failure('E_MIGRATION', 'нет состояния');
    ensureState(state);
    const k = state.kernel;
    if (k.migration && Number(k.migration.version) >= MIGRATION_VERSION) {
      state.v = opts.targetVersion || state.v || 3;
      state.schema = state.v;
      if (opts.projection) { k.projection = true; installProjection(state); }
      return { ok: true, already: true, state: state, count: k.migration.count || 0 };
    }
    if (Object.keys(k.itemLots || {}).length) return failure('E_MIGRATION', 'kernel уже содержит партии без записи о миграции');
    const inv = Array.isArray(state.hero && state.hero.inv) ? state.hero.inv : [];
    let count = 0;
    const at = nowT(state);
    for (let i = 0; i < inv.length; i++) {
      const item = inv[i];
      if (!item || typeof item !== 'object') return failure('E_MIGRATION', 'старый инвентарь: запись ' + i + ' не объект');
      const goodId = item.id;
      if (!id(goodId)) return failure('E_MIGRATION', 'старый инвентарь: запись ' + i + ' без id');
      if (!knownGood(goodId)) return failure('E_UNKNOWN_GOOD', 'старый инвентарь: неизвестный товар ' + goodId);
      const qty = Number(item.qty);
      if (!isFinite(qty) || qty <= 0) return failure('E_MIGRATION', 'старый инвентарь: некорректное количество у ' + goodId);
      const unique = UNIQUE_GOODS.has(goodId) && qty === 1;
      const sourceKey = { v: 2, path: 'hero.inv', index: i, item: { id: goodId, qty: qty, name: item.name || '', note: item.note || '', instanceId: item.instanceId || null } };
      const lotId = 'lot_' + hash(sourceKey);
      if (k.itemLots[lotId]) return failure('E_MIGRATION', 'коллизия id миграции: ' + lotId);
      const lot = {
        id: lotId,
        goodId: goodId,
        tracking: unique ? 'individual' : 'bulk',
        qty: qty,
        unit: item.unit || unitFor(goodId),
        title: makeTitle({ kind: 'person', id: 'hero' }, 'ownership'),
        holder: { kind: 'person', id: 'hero' },
        place: state.place || 'wharf',
        quality: item.quality != null && isFinite(Number(item.quality)) ? Number(item.quality) : 100,
        condition: item.condition != null && isFinite(Number(item.condition)) ? Number(item.condition) : 100,
        flags: Array.isArray(item.flags) ? item.flags.slice() : [],
        provenance: [{ cause: 'migration', ref: 'legacy_default', atT: at }],
        createdAtT: at,
        updatedAtT: at,
        rev: Number.isFinite(Number(item.rev)) && Number(item.rev) >= 1 ? Number(item.rev) : 1
      };
      if (unique) lot.instanceId = item.instanceId || ('inst_' + hash({ source: sourceKey }));
      k.itemLots[lotId] = lot;
      k.labels[lotId] = { name: item.name || '', note: item.note || '', order: i };
      count++;
    }
    k.migration = { version: MIGRATION_VERSION, source: 'hero.inv', policy: 'legacy_default', count: count, atT: at };
    if (opts.projection) {
      k.projection = true;
      installProjection(state);
    }
    state.v = opts.targetVersion || 3;
    state.schema = state.v;
    return { ok: true, already: false, state: state, count: count };
  }

  const api = {
    VERSION: VERSION,
    MIGRATION_VERSION: MIGRATION_VERSION,
    UNIQUE_GOODS: UNIQUE_GOODS,
    empty: emptyKernel,
    ensureState: ensureState,
    knownGood: knownGood,
    unitFor: unitFor,
    subjectKnown: subjectKnown,
    validateLot: validateLot,
    validateRight: validateRight,
    validateKernel: validateKernel,
    validate: validateKernel,
    get: get,
    getRight: getRight,
    list: list,
    create: createLot,
    receive: receive,
    destroy: destroyLot,
    split: split,
    transferPossession: transferPossession,
    transferTitle: transferTitle,
    consume: consume,
    resolveRight: resolveRight,
    projectInventory: projectInventory,
    installProjection: installProjection,
    isProjectionInstalled: isProjectionInstalled,
    migrateState: migrateState,
    run: run,
    opId: opId,
    splitOp: splitOp,
    transferPossessionOp: transferPossessionOp,
    transferTitleOp: transferTitleOp,
    consumeOp: consumeOp,
    createOp: createOp,
    labelFor: labelFor,
    noteFor: noteFor
  };
  api.ITEMS = {
    get: get,
    list: list,
    validate: function (state, lot, at, key) {
      if (arguments.length < 2) return validateLot(null, state, '$.lot');
      return validateLot(state, lot, at, key);
    },
    create: createLot,
    receive: receive,
    destroy: destroyLot,
    split: split,
    transferPossession: transferPossession,
    transferTitle: transferTitle,
    consume: consume,
    projectInventory: projectInventory
  };
  api.RIGHTS = {
    get: getRight,
    resolve: resolveRight,
    validate: function (state, right, at, key) {
      if (arguments.length < 2) return validateRight(null, state, '$.right');
      return validateRight(state, right, at, key);
    }
  };
  api.TITLES = {
    validate: function (state, title) {
      if (arguments.length < 2) { title = state; state = null; }
      const errs = [];
      if (typeof KERNEL_VALIDATE !== 'undefined' && KERNEL_VALIDATE) {
        try { errs.push.apply(errs, KERNEL_VALIDATE.def('Title', title)); } catch (e) { errs.push(e.message); }
      }
      if (state) errs.push.apply(errs, titleErrors(state, title, '$.title'));
      return errs;
    }
  };
  return api;
})();


