/* ============================================================
   07. ПАМЯТЬ МИРА
   Единственный источник правды для рассказчика: полный срез того,
   что уже случилось, что известно герою, кто вокруг и что висит.
   Только чтение состояния — ничего не меняет и не сохраняет.
   Тексты — через I18N (docs/I18N.md §5): RU-правила и RU-строки
   прежние, EN-правила и EN-брифинг включены для lang='en'.
   ============================================================ */
const MEMO = (() => {
  I18N.add({
    en: {
      'mem.unknown': 'unknown',
      'mem.title': '# MEMORY (compiled from the state)',
      'mem.meta': '_day {day}, {hh}:{mm} · {place} · scale: {mode}_',
      'mem.stamp': 'day {day}, {hh}:{mm}',
      'mem.mode.dead': 'record ended',
      'mem.mode.survival': 'survival',
      'mem.mode.trade': 'trade',
      'mem.mode.workshop': 'workshop',
      'mem.mode.city': 'city',
      'mem.mode.realm': 'realm',
      'mem.body.good': 'well',
      'mem.body.fair': 'fair',
      'mem.body.poor': 'poor',
      'mem.body.edge': 'at the limit',
      'mem.att.warm': 'well disposed',
      'mem.att.friendly': 'rather friendly',
      'mem.att.neutral': 'neutral',
      'mem.att.wary': 'wary',
      'mem.att.hostile': 'hostile',
      'mem.weather.storm': 'a storm',
      'mem.weather.cloud': 'cloudy',
      'mem.weather.clear': 'clear',
      'mem.h.body': '## Body and purse',
      'mem.h.near': '## Who is nearby',
      'mem.h.known': '## Whom you know',
      'mem.h.knows': '## What the hero knows',
      'mem.h.earlier': '## What came before (compressed by day)',
      'mem.h.recent': '## Recent turns',
      'mem.h.threads': '## Open threads',
      'mem.h.world': '## World',
      'mem.h.business': '## Business',
      'mem.h.realm': '## Realm',
      'mem.body.hunger': 'fed',
      'mem.body.thirst': 'water',
      'mem.body.fatigue': 'rest',
      'mem.body.health': 'health',
      'mem.body.mood': 'spirit',
      'mem.body.value': '{v}/100 {word}',
      'mem.wallet': 'Purse: {value}',
      'mem.walletValue': '{v} deniers',
      'mem.conditions': 'Conditions: {list}',
      'mem.carried': 'Carrying: {value}',
      'mem.inv.none': 'nothing',
      'mem.near': '- **{name}** — {role}, {att} ({v}){notalk}',
      'mem.notTalked': ' · not yet spoken to',
      'mem.known': '- **{name}** — {role}, {att} ({v}){mem}',
      'mem.remembers': '; remembers: {list}',
      'mem.memoryDay': 'd.{day}: {text}',
      'mem.words': 'Words: {list}',
      'mem.rumor': '- rumour: {text}',
      'mem.earlier': '- **day {day}** ({count} entries): {first} … {last}',
      'mem.recent': '- **{stamp}** — {text}',
      'mem.rule': '> Rule: everything written here has already happened. Do not rewrite it or forget it: rely on these records, not on guesswork.',
      'mem.thread.thirst': 'Thirst: {v}/100. No water.',
      'mem.thread.hunger': 'Hunger: {v}/100.',
      'mem.thread.fatigue': 'Rest: {v}/100.',
      'mem.thread.warmth': 'Cold: {v}/100.',
      'mem.thread.health': 'Health: {v}/100.',
      'mem.thread.wound': 'Wound: {name}{note}',
      'mem.thread.woundNote': ' — {note}',
      'mem.thread.condition': 'Condition: {condition}',
      'mem.thread.want': '{name} wants: {want} (attitude {v}, {att})',
      'mem.thread.business': 'Business “{name}”: cash {cash}, workers {workers}',
      'mem.thread.realm': 'Power: {provinces} lands, treasury {treasury}, unrest {unrest}, legitimacy {legitimacy}',
      'mem.thread.flag': 'World flag: {flag}',
      'mem.thread.warns': 'Troubled turns in the record: {n} (last: {stamp})',
      'mem.thread.words': 'Words learned: {n} — {list}',
      'mem.world.weather': 'Weather: {weather}, {temp}°, market {market}',
      'mem.world.marketDay': 'market day',
      'mem.world.ordinaryDay': 'an ordinary day',
      'mem.world.rumors': 'Rumours:',
      'mem.world.newsDay': ' (d.{day})',
      'mem.world.prices': 'Prices: {list} (deniers)',
      'mem.price.bread': 'bread',
      'mem.price.stew': 'pottage',
      'mem.price.ale': 'ale',
      'mem.price.lodging': 'lodging',
      'mem.price.entry': 'entry',
      'mem.price.fish': 'fish',
      'mem.biz.head': '**Business:** {name} · workers {workers} · price {price} · cash {cash}',
      'mem.biz.stock': 'Stock: {stock}',
      'mem.biz.empty': 'empty',
      'mem.biz.shift': 'Shift d.{day}: made {made}, sold {sold}, income {income}, costs {costs}',
      'mem.realm.head': '**Lands:** {provinces} · treasury {treasury} · tax {tax}% · unrest {unrest} · legitimacy {legitimacy} · army {army}',
      'mem.realm.province': '- {name}: people {pop}, grain {grain}, unrest {unrest}, garrison {garrison}',
      'mem.item.phone': 'phone',
      'mem.item.lighter': 'lighter',
      'mem.item.wipes': 'wet wipes',
      'mem.item.jacket': 'clothes',
      'mem.issue.sum': 'the sum of {v} deniers does not follow from the turn (purse {have})',
      'mem.issue.age': 'the age or date is named, which the hero cannot know',
      'mem.issue.modern': 'an object is mentioned that the hero does not carry: {item}',
      'mem.issue.latin': 'Latin script in the world prose',
      'mem.issue.control': 'the narrator moves the hero on his own',
      'mem.issue.system': 'a system phrase in the prose',
      'mem.issue.quote': 'the player’s line is paraphrased',
      'mem.issue.name': 'a name the hero does not know is used: {name}',
      'mem.issue.thought': 'a thought is turned into speech',
      'mem.issue.loud': 'the narrator added a shout',
      'mem.issue.cut': 'the reply is cut off',
      'mem.issue.quoteOpen': 'an unclosed quotation mark',
      'mem.issue.halfWord': 'a phrase breaks off mid-word'
    },
    ru: {
      'mem.unknown': 'неизвестно',
      'mem.title': '# ПАМЯТКА (собрана из состояния)',
      'mem.meta': '_д.{day} {hh}:{mm} · {place} · масштаб: {mode}_',
      'mem.stamp': 'д.{day} {hh}:{mm}',
      'mem.mode.dead': 'запись окончена',
      'mem.mode.survival': 'выживание',
      'mem.mode.trade': 'оборот',
      'mem.mode.workshop': 'производство',
      'mem.mode.city': 'город',
      'mem.mode.realm': 'государство',
      'mem.body.good': 'хорошо',
      'mem.body.fair': 'сносно',
      'mem.body.poor': 'плохо',
      'mem.body.edge': 'на пределе',
      'mem.att.warm': 'расположен',
      'mem.att.friendly': 'скорее добр',
      'mem.att.neutral': 'нейтрален',
      'mem.att.wary': 'насторожен',
      'mem.att.hostile': 'враждебен',
      'mem.weather.storm': 'гроза',
      'mem.weather.cloud': 'облачно',
      'mem.weather.clear': 'ясно',
      'mem.h.body': '## Тело и кошель',
      'mem.h.near': '## Кто рядом',
      'mem.h.known': '## Кого знаете',
      'mem.h.knows': '## Что герой знает',
      'mem.h.earlier': '## Что было раньше (сжато по дням)',
      'mem.h.recent': '## Последние ходы',
      'mem.h.threads': '## Открытые нити',
      'mem.h.world': '## Мир',
      'mem.h.business': '## Дело',
      'mem.h.realm': '## Власть',
      'mem.body.hunger': 'сыт',
      'mem.body.thirst': 'питьё',
      'mem.body.fatigue': 'отдых',
      'mem.body.health': 'здоровье',
      'mem.body.mood': 'дух',
      'mem.body.value': '{v}/100 {word}',
      'mem.wallet': 'Кошель: {value}',
      'mem.walletValue': '{v} денье',
      'mem.conditions': 'Состояния: {list}',
      'mem.carried': 'При себе: {value}',
      'mem.inv.none': 'ничего',
      'mem.near': '- **{name}** — {role}, {att} ({v}){notalk}',
      'mem.notTalked': ' · ещё не говорили',
      'mem.known': '- **{name}** — {role}, {att} ({v}){mem}',
      'mem.remembers': '; помнит: {list}',
      'mem.memoryDay': 'д.{day}: {text}',
      'mem.words': 'Слова: {list}',
      'mem.rumor': '- слух: {text}',
      'mem.earlier': '- **д.{day}** ({count} записей): {first} … {last}',
      'mem.recent': '- **{stamp}** — {text}',
      'mem.rule': '> Правило: всё, что здесь написано, — уже случилось. Не переписывай это и не забывай: опирайся на эти записи, а не на догадку.',
      'mem.thread.thirst': 'Жажда: {v}/100. Воды нет.',
      'mem.thread.hunger': 'Голод: {v}/100.',
      'mem.thread.fatigue': 'Отдых: {v}/100.',
      'mem.thread.warmth': 'Холод: {v}/100.',
      'mem.thread.health': 'Здоровье: {v}/100.',
      'mem.thread.wound': 'Рана: {name}{note}',
      'mem.thread.woundNote': ' — {note}',
      'mem.thread.condition': 'Состояние: {condition}',
      'mem.thread.want': '{name} хочет: {want} (отношение {v}, {att})',
      'mem.thread.business': 'Дело «{name}»: касса {cash}, работников {workers}',
      'mem.thread.realm': 'Власть: земель {provinces}, казна {treasury}, смута {unrest}, легитимность {legitimacy}',
      'mem.thread.flag': 'Флаг мира: {flag}',
      'mem.thread.warns': 'Тревожных ходов в записи: {n} (последний: {stamp})',
      'mem.thread.words': 'Слов выучено: {n} — {list}',
      'mem.world.weather': 'Погода: {weather}, {temp}°, рынок {market}',
      'mem.world.marketDay': 'торговый день',
      'mem.world.ordinaryDay': 'обычный день',
      'mem.world.rumors': 'Слухи:',
      'mem.world.newsDay': ' (д.{day})',
      'mem.world.prices': 'Цены: {list} (денье)',
      'mem.price.bread': 'хлеб',
      'mem.price.stew': 'похлёбка',
      'mem.price.ale': 'пиво',
      'mem.price.lodging': 'ночлег',
      'mem.price.entry': 'вход',
      'mem.price.fish': 'рыба',
      'mem.biz.head': '**Дело:** {name} · работников {workers} · цена {price} · касса {cash}',
      'mem.biz.stock': 'Склад: {stock}',
      'mem.biz.empty': 'пусто',
      'mem.biz.shift': 'Смена д.{day}: сделано {made}, продано {sold}, доход {income}, расход {costs}',
      'mem.realm.head': '**Земли:** {provinces} · казна {treasury} · налог {tax}% · смута {unrest} · легитимность {legitimacy} · войско {army}',
      'mem.realm.province': '- {name}: людей {pop}, зерна {grain}, смута {unrest}, гарнизон {garrison}',
      'mem.item.phone': 'телефон',
      'mem.item.lighter': 'зажигалка',
      'mem.item.wipes': 'салфетки',
      'mem.item.jacket': 'одежда',
      'mem.issue.sum': 'сумма {v} денье не следует из хода (в кошеле {have})',
      'mem.issue.age': 'названа эпоха/дата, которых герой не знает',
      'mem.issue.modern': 'упомянут предмет, которого нет при герое: {item}',
      'mem.issue.latin': 'латиница в тексте мира',
      'mem.issue.control': 'рассказчик сам передвигает героя',
      'mem.issue.system': 'системная фраза в прозе',
      'mem.issue.quote': 'реплика игрока пересказана',
      'mem.issue.name': 'названо имя, которого герой не знает: {name}',
      'mem.issue.thought': 'мысль превращена в речь',
      'mem.issue.loud': 'рассказчик добавил крик',
      'mem.issue.cut': 'ответ оборван',
      'mem.issue.quoteOpen': 'незакрытая кавычка',
      'mem.issue.halfWord': 'фраза обрывается на полуслове'
    }
  });

  const S = () => DB.state;
  const pad = n => String(n).padStart(2, '0');
  const num = v => Math.round(Number(v) || 0);
  const t = (k, v) => I18N.t(k, v);
  const isEn = () => I18N.lang() === 'en';

  /* ---------- словари ---------- */
  function npcLive(p) {
    return (p && DATA.npcs && DATA.npcs[p.id]) || p || {};
  }
  function npcName(p) {
    const live = npcLive(p);
    return live.name || (p && p.name) || t('mem.unknown');
  }
  function npcRole(p) {
    const live = npcLive(p);
    return live.role || (p && p.role) || '';
  }
  function bizName(b) {
    if (!b) return '?';
    if (typeof MODES !== 'undefined' && MODES && MODES.TYPES && MODES.TYPES[b.type]) {
      return MODES.TYPES[b.type].name;
    }
    return b.name || b.type || '?';
  }
  // Предметы в срезе тоже идут на языке игры: id стабилен, имя — из словаря.
  function itemName(i) {
    if (!i) return '';
    const id = i.id || '';
    const keys = ['db.inv.' + id + '.name', 'engine.item.' + id + '.name', 'engine.buy.' + id];
    for (const k of keys) if (I18N.has(k)) return I18N.t(k);
    return i.name || id;
  }
  function itemNote(i) {
    if (!i || !i.note) return '';
    const id = i.id || '';
    const keys = ['db.inv.' + id + '.note', 'engine.item.' + id + '.note'];
    for (const k of keys) if (I18N.has(k)) return I18N.t(k);
    return i.note;
  }

  function placeName(st) {
    const p = DATA.places[st.place];
    return p ? p.name : (st.place || t('mem.unknown'));
  }

  function modeName(st) {
    if (st.dead) return t('mem.mode.dead');
    if (st.realm && (st.realm.provinces || []).length >= 2) return t('mem.mode.realm');
    if (st.realm && (st.realm.provinces || []).length === 1) return t('mem.mode.city');
    if (st.business) return t('mem.mode.workshop');
    if ((st.hero.money && st.hero.money.deniers || 0) >= 40) return t('mem.mode.trade');
    return t('mem.mode.survival');
  }

  function bodyWord(v) {
    if (v >= 70) return t('mem.body.good');
    if (v >= 45) return t('mem.body.fair');
    if (v >= 25) return t('mem.body.poor');
    return t('mem.body.edge');
  }

  function attWord(v) {
    if (v >= 40) return t('mem.att.warm');
    if (v >= 10) return t('mem.att.friendly');
    if (v > -10) return t('mem.att.neutral');
    if (v > -40) return t('mem.att.wary');
    return t('mem.att.hostile');
  }

  function weatherWord(w) {
    return w === 'storm' ? t('mem.weather.storm') : w === 'cloud' ? t('mem.weather.cloud') : t('mem.weather.clear');
  }

  function clock(st) {
    st = st || S();
    return { day: st.clock.day, hh: pad(st.clock.hour), mm: pad(st.clock.minute) };
  }

  function stamp(e) {
    return t('mem.stamp', { day: e.day, hh: pad(e.hour), mm: pad(e.minute) });
  }

  function plain(e) {
    return (e.paras || []).join(' ')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cut(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1).trim() + '…' : s;
  }

  /* ---------- выборки из состояния ---------- */
  function peopleHere(st) {
    const ids = new Set();
    const pl = DATA.places[st.place] || {};
    (pl.npcs || []).forEach(id => ids.add(id));
    Object.keys(st.people || {}).forEach(id => {
      if (st.people[id].place === st.place) ids.add(id);
    });
    return Array.from(ids).map(id => st.people[id]).filter(Boolean);
  }

  function knownPeople(st) {
    return Object.values(st.people || {}).filter(p => p && p.met);
  }

  // Всё, кроме последних `keep` записей — сжимаем по дням, чтобы не терялось.
  function earlierDays(st, keep) {
    const log = st.log || [];
    const cutAt = Math.max(0, log.length - keep);
    const byDay = new Map();
    log.slice(0, cutAt).forEach(e => {
      const d = e.day;
      if (!byDay.has(d)) byDay.set(d, []);
      byDay.get(d).push(e);
    });
    return Array.from(byDay.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([day, list]) => ({
        day,
        count: list.length,
        first: cut(plain(list[0]), 110),
        last: cut(plain(list[list.length - 1]), 110)
      }));
  }

  function threads(st) {
    const out = [];
    const n = st.hero.needs || {};
    if (n.thirst < 30) out.push(t('mem.thread.thirst', { v: num(n.thirst) }));
    if (n.hunger < 30) out.push(t('mem.thread.hunger', { v: num(n.hunger) }));
    if (n.fatigue < 30) out.push(t('mem.thread.fatigue', { v: num(n.fatigue) }));
    if (n.warmth < 30) out.push(t('mem.thread.warmth', { v: num(n.warmth) }));
    if (n.health < 40) out.push(t('mem.thread.health', { v: num(n.health) }));
    (st.hero.wounds || []).forEach(w => out.push(t('mem.thread.wound', {
      name: w.name || '?',
      note: w.note ? t('mem.thread.woundNote', { note: w.note }) : ''
    })));
    (st.hero.conditions || []).forEach(c => out.push(t('mem.thread.condition', { condition: c })));

    knownPeople(st).forEach(p => {
      const want = (p.wants || [])[0];
      if (want) out.push(t('mem.thread.want', {
        name: npcName(p), want: want, v: num(p.attitude), att: attWord(num(p.attitude))
      }));
    });

    if (st.business) {
      const b = st.business;
      out.push(t('mem.thread.business', {
        name: bizName(b), cash: num(b.cash), workers: b.workers || 1
      }));
    }
    if (st.realm) {
      const r = st.realm;
      out.push(t('mem.thread.realm', {
        provinces: (r.provinces || []).length, treasury: num(r.treasury),
        unrest: num(r.unrest), legitimacy: num(r.legitimacy)
      }));
    }

    Object.keys(st.world.flags || {}).forEach(k => out.push(t('mem.thread.flag', { flag: k })));

    const warns = (st.log || []).filter(e => e.kind === 'warn' || e.kind === 'danger');
    if (warns.length) out.push(t('mem.thread.warns', { n: warns.length, stamp: stamp(warns[warns.length - 1]) }));

    const words = (st.knowledge.words || []);
    if (words.length) out.push(t('mem.thread.words', { n: words.length, list: words.join(', ') }));

    return out;
  }

  function invLine(st) {
    const inv = st.hero.inv || [];
    if (!inv.length) return t('mem.inv.none');
    return inv.map(i => {
      const note = itemNote(i);
      return itemName(i) + ' ×' + i.qty + (note ? ' (' + note + ')' : '');
    }).join('; ');
  }

  function worldLines(st) {
    const w = st.world || {};
    const market = w.marketDay ? t('mem.world.marketDay') : t('mem.world.ordinaryDay');
    const lines = [t('mem.world.weather', {
      weather: weatherWord(w.weather), temp: num(w.temp), market: market
    })];
    const news = (w.news || []).slice(-5);
    if (news.length) {
      lines.push(t('mem.world.rumors'));
      news.forEach(x => lines.push('- ' + (typeof x === 'string' ? x : (x.text || '')) +
        (x && x.day ? t('mem.world.newsDay', { day: x.day }) : '')));
    }
    const prices = w.prices || {};
    const keys = ['bread', 'stew', 'ale', 'lodging', 'entry', 'fish'];
    const priceLine = keys.filter(k => prices[k] != null)
      .map(k => t('mem.price.' + k) + ' ' + prices[k]).join(', ');
    if (priceLine) lines.push(t('mem.world.prices', { list: priceLine }));
    return lines;
  }

  function businessLines(st) {
    const b = st.business;
    if (!b) return [];
    const stock = Object.keys(b.stock || {}).filter(k => b.stock[k] > 0).map(k => {
      const label = isEn() && I18N.has('engine.goods.' + k) ? I18N.t('engine.goods.' + k) : k;
      return label + ': ' + num(b.stock[k]);
    }).join(', ');
    const lines = [
      t('mem.biz.head', {
        name: bizName(b), workers: b.workers || 1,
        price: b.price != null ? b.price : '?', cash: num(b.cash)
      }),
      t('mem.biz.stock', { stock: stock || t('mem.biz.empty') })
    ];
    const ledger = (b.ledger || []).slice(0, 2);
    ledger.forEach(l => lines.push(t('mem.biz.shift', {
      day: l.day, made: l.made, sold: l.sold, income: l.income, costs: l.costs
    })));
    return lines;
  }

  function realmLines(st) {
    const r = st.realm;
    if (!r) return [];
    const lines = [t('mem.realm.head', {
      provinces: (r.provinces || []).length, treasury: num(r.treasury), tax: num(r.taxRate),
      unrest: num(r.unrest), legitimacy: num(r.legitimacy), army: num(r.army)
    })];
    (r.provinces || []).forEach(p => lines.push(t('mem.realm.province', {
      name: p.name, pop: p.pop, grain: p.grain, unrest: p.unrest, garrison: p.garrison
    })));
    return lines;
  }

  /* ---------- полный срез (объект) ---------- */
  function digest(st) {
    st = st || S();
    const needs = st.hero.needs || {};
    const c = clock(st);
    const body = {};
    body[t('mem.body.hunger')] = t('mem.body.value', { v: num(needs.hunger), word: bodyWord(needs.hunger) });
    body[t('mem.body.thirst')] = t('mem.body.value', { v: num(needs.thirst), word: bodyWord(needs.thirst) });
    body[t('mem.body.fatigue')] = t('mem.body.value', { v: num(needs.fatigue), word: bodyWord(needs.fatigue) });
    body[t('mem.body.health')] = t('mem.body.value', { v: num(needs.health), word: bodyWord(needs.health) });
    body[t('mem.body.mood')] = t('mem.body.value', { v: num(needs.mood), word: bodyWord(needs.mood) });
    return {
      когда: t('mem.stamp', c),
      место: placeName(st),
      масштаб: modeName(st),
      тело: body,
      кошель: t('mem.walletValue', { v: num(st.hero.money && st.hero.money.deniers) }),
      при_себе: invLine(st),
      состояния: (st.hero.conditions || []).concat((st.hero.wounds || []).map(w => w.name)),
      рядом: peopleHere(st).map(p => ({
        id: p.id, имя: npcName(p), роль: npcRole(p), отношение: num(p.attitude), мет: !!p.met
      })),
      знакомые: knownPeople(st).map(p => ({
        id: p.id, имя: npcName(p), роль: npcRole(p), отношение: num(p.attitude)
      })),
      знания: {
        слова: (st.knowledge.words || []).slice(),
        факты: (st.knowledge.facts || []).slice(-12),
        слухи: (st.knowledge.rumors || []).slice(-8)
      },
      нити: threads(st),
      мир: worldLines(st),
      дело: st.business ? { имя: bizName(st.business), касса: num(st.business.cash) } : null,
      власть: st.realm ? { земель: (st.realm.provinces || []).length, казна: num(st.realm.treasury) } : null,
      последние: (st.log || []).slice(-6).map(e => ({ штамп: stamp(e), текст: cut(plain(e), 260) })),
      раньше: earlierDays(st, 6)
    };
  }

  /* ---------- брифинг: markdown для рассказчика ---------- */
  function briefing(st) {
    st = st || S();
    const d = digest(st);
    const c = clock(st);
    const out = [];

    out.push(t('mem.title'));
    out.push(t('mem.meta', { day: c.day, hh: c.hh, mm: c.mm, place: d.место, mode: d.масштаб }));
    out.push('');
    out.push(t('mem.h.body'));
    out.push(Object.keys(d.тело).map(k => k + ' ' + d.тело[k]).join(' · '));
    out.push(t('mem.wallet', { value: d.кошель }));
    if (d.состояния.length) out.push(t('mem.conditions', { list: d.состояния.join(', ') }));
    out.push(t('mem.carried', { value: d.при_себе }));

    if (d.рядом.length) {
      out.push('');
      out.push(t('mem.h.near'));
      d.рядом.forEach(p => out.push(t('mem.near', {
        name: p.имя, role: p.роль, att: attWord(p.отношение), v: p.отношение,
        notalk: p.мет ? '' : t('mem.notTalked')
      })));
    }

    if (d.знакомые.length) {
      out.push('');
      out.push(t('mem.h.known'));
      d.знакомые.forEach(p => {
        const full = (st.people || {})[p.id] ||
          Object.values(st.people || {}).find(x => x.name === p.имя) || {};
        const mem = (full.memory || []).slice(-2).map(m => t('mem.memoryDay', { day: m.day, text: cut(m.text, 90) }));
        out.push(t('mem.known', {
          name: p.имя, role: p.роль, att: attWord(p.отношение), v: p.отношение,
          mem: mem.length ? t('mem.remembers', { list: mem.join('; ') }) : ''
        }));
      });
    }

    const k = d.знания;
    if (k.слова.length || k.факты.length || k.слухи.length) {
      out.push('');
      out.push(t('mem.h.knows'));
      if (k.слова.length) out.push(t('mem.words', { list: k.слова.join(', ') }));
      k.факты.forEach(f => out.push('- ' + f));
      k.слухи.forEach(f => out.push(t('mem.rumor', { text: f })));
    }

    if (d.раньше.length) {
      out.push('');
      out.push(t('mem.h.earlier'));
      d.раньше.forEach(x => out.push(t('mem.earlier', {
        day: x.day, count: x.count, first: x.first, last: x.last
      })));
    }

    if (d.последние.length) {
      out.push('');
      out.push(t('mem.h.recent'));
      d.последние.forEach(e => out.push(t('mem.recent', { stamp: e.штамп, text: e.текст })));
    }

    if (d.нити.length) {
      out.push('');
      out.push(t('mem.h.threads'));
      d.нити.forEach(x => out.push('- ' + x));
    }

    out.push('');
    out.push(t('mem.h.world'));
    d.мир.forEach(l => out.push(l));

    const biz = businessLines(st);
    if (biz.length) { out.push(''); out.push(t('mem.h.business')); biz.forEach(l => out.push(l)); }
    const realm = realmLines(st);
    if (realm.length) { out.push(''); out.push(t('mem.h.realm')); realm.forEach(l => out.push(l)); }

    out.push('');
    out.push(t('mem.rule'));
    return out.join('\n');
  }

  /* ---------- отбор по действию ---------- */
  function relevant(st, action) {
    st = st || S();
    const a = String(action || '').toLowerCase();
    const tokens = a.split(/[^а-яёa-z0-9]+/).filter(w => w.length >= 3);
    const has = t => tokens.some(w => t.indexOf(w) >= 0);

    const place = DATA.places[st.place] || {};
    const here = peopleHere(st).map(p => ({
      id: p.id,
      имя: npcName(p),
      роль: npcRole(p),
      знаком: !!p.met,
      известно_имя: !!p.knownName,
      отношение: num(p.attitude),
      знает: (p.knows || []).slice(0, 3),
      помнит: (p.memory || []).slice(-3).map(m => t('mem.memoryDay', { day: m.day, text: cut(m.text, 100) }))
    }));

    const mentioned = Object.values(st.people || {})
      .filter(p => p && a.indexOf(String(p.name).toLowerCase()) >= 0)
      .map(p => ({ id: p.id, имя: npcName(p), роль: npcRole(p), отношение: num(p.attitude), мет: !!p.met }));

    const facts = (st.knowledge.facts || []).filter(f => has(String(f).toLowerCase())).slice(-6);
    const words = (st.knowledge.words || []).filter(w => a.indexOf(String(w).toLowerCase()) >= 0).slice(-8);

    const tail = (st.log || []).slice(-6);
    const older = (st.log || []).slice(0, Math.max(0, st.log.length - 6))
      .map(e => ({ e, score: tokens.reduce((s, w) => s + (plain(e).toLowerCase().indexOf(w) >= 0 ? 1 : 0), 0) }))
      .filter(x => x.score > 0)
      .sort((x, y) => y.score - x.score)
      .slice(0, 5)
      .map(x => ({ штамп: stamp(x.e), текст: cut(plain(x.e), 220) }));

    return {
      место: {
        имя: place.name || st.place,
        описание: place.desc || '',
        опасность: place.danger != null ? place.danger : '?',
        цены: place.prices || null,
        работа: place.work || null,
        выходы: (place.links || []).map(id => (DATA.places[id] ? DATA.places[id].name : id))
      },
      рядом: here,
      упомянуты: mentioned,
      знания: { слова: words, факты: facts },
      похожие_ходы: older,
      последние_ходы: tail.map(e => ({ штамп: stamp(e), текст: cut(plain(e), 230) })),
      цены: st.world.prices || {},
      нити: threads(st).slice(0, 10)
    };
  }

  /* ---------- проверка ответа рассказчика ---------- */
  const MODERN = [
    { id: 'phone', ru: /телефон/i, en: /\b(?:phone|smartphone|mobile phone)\b/i },
    { id: 'lighter', ru: /зажигалк/i, en: /\b(?:lighter|zippo)\b/i },
    { id: 'wipes', ru: /салфетк/i, en: /\b(?:wet wipes?|wipes?)\b/i },
    { id: 'jacket', ru: /кроссовк|джинс/i, en: /\b(?:sneakers?|trainers?|jeans|synthetic jacket|windbreaker)\b/i }
  ];

  function verify(paras, res, st) {
    st = st || S();
    st = st || {};
    const EN = (st.lang === 'en' || (!st.lang && I18N.lang() === 'en'));
    const text = (paras || []).join(' ');
    const issues = [];

    // 1. суммы: не больше, чем есть, и не больше, чем в фактах хода
    const factNums = new Set();
    ((res && res.facts) || []).forEach(f => {
      String(f.text || '').replace(/(\d+(?:[.,]\d+)?)/g, (m, n) => { factNums.add(Math.round(parseFloat(String(n).replace(',', '.')))); });
    });
    const have = num(st.hero && st.hero.money && st.hero.money.deniers);
    const amountRe = EN ? /(\d+)\s*deniers?\b/gi : /(\d+)\s*денье(?:ов|а)?/gi;
    const seen = text.match(amountRe) || [];
    seen.forEach(m => {
      const v = parseInt(String(m).replace(/[^\d]/g, ''), 10);
      if (!isNaN(v) && v > have && !factNums.has(v)) {
        issues.push(t('mem.issue.sum', { v: v, have: have }));
      }
    });

    // 2. датировка и эпоха: герой не знает ни века, ни названий.
    // RU-правила оставлены дословно; EN-правила — отдельный список.
    if (EN) {
      const AGE_EN = /(?:\bcentur(?:y|ies)\b|\bmedieval\b|\bmiddle\s+ages\b|\bflanders\b|\bflemish\b|\bghent\b|\bbruges\b|\broman\b|\bxiii\b|\bxiv\b|\bxv\b|\bxvi\b|\b1[34][0-9]{2}\b(?!\s*(?:deniers?|pounds?|pence|shillings?|marks?)))/i;
      if (AGE_EN.test(text)) issues.push(t('mem.issue.age'));
    } else if (/(эпох|античн|средневек|столети|Рим(?:а|у|ом|е|ской|лян)?|импери|император|Фландр|фламанд|Гент|Брюгге|графств|герцогств|\bXIV\b|\bXV\b|\b1[0-9]{3}\b(?!\s*(?:денье|фунт|пенс|шиллинг|марок)))/i.test(text)) {
      issues.push(t('mem.issue.age'));
    }

    // 3. предметы из будущего — только те, что реально при герое
    MODERN.forEach(item => {
      const src = EN ? item.en : item.ru;
      const label = t('mem.item.' + item.id);
      if (src.test(text) && !(st.hero.inv || []).some(i => i.id === item.id || String(i.name).toLowerCase().indexOf(label.toLowerCase()) >= 0)) {
        issues.push(t('mem.issue.modern', { item: label }));
      }
    });

    // 4. латиница в прозе мира (только RU: в EN она и должна быть)
    if (!EN && /[A-Za-z]{3,}/.test(text)) issues.push(t('mem.issue.latin'));

    // 5. рассказчик не управляет героем
    const action = String((res && res.text) || '');
    const intent = (res && res.intent) || '';
    if (EN) {
      // Только движение и решение за героя: «you stand / you take a breath» —
      // нормальная проза, а не захват управления.
      const verbs = 'walk|walks|walked|walking|go|goes|went|going|enter|enters|entered|leave|leaves|left|exit|exits|exited|decide|decides|decided|choose|chooses|chose|step|steps|stepped|approach|approaches|approached|head|heads|headed|climb|climbs|climbed|follow|follows|followed';
      const m = new RegExp('\\byou\\s+(?:\\w+\\s+){0,3}(' + verbs + ')\\b', 'i').exec(text);
      if (m) {
        const verb = m[1].toLowerCase();
        const movement = /^(?:walk|walks|walked|walking|go|goes|went|going|enter|enters|entered|leave|leaves|left|exit|exits|exited|step|steps|stepped|approach|approaches|approached|head|heads|headed|climb|climbs|climbed|follow|follows|followed)$/.test(verb);
        const actionHas = new RegExp('\\b' + verb + '\\b', 'i').test(action);
        if (!actionHas && !(movement && ['move', 'flee', 'hide'].indexOf(intent) >= 0)) {
          issues.push(t('mem.issue.control'));
        }
      }
    } else {
      const MOVE = /(идёшь|идешь|идёте|идете|входишь|входите|выходишь|выходите|направляешься|направляетесь|подходишь|подходите|садишься|садитесь|берёшь|берёте|поворачиваешься|отходишь|шагаешь)/;
      if (new RegExp('(вы|ты)\\s+' + MOVE.source).test(text.toLowerCase()) && ['move', 'flee', 'hide'].indexOf(intent) < 0 && !MOVE.test(action.toLowerCase())) {
        issues.push(t('mem.issue.control'));
      }
    }

    // 6. системные фразы не должны попадать в прозу
    if (EN) {
      if (/(?:\bas an ai\b|\bai model\b|\blanguage model\b|\bgame mechanics?\b|\bgame rules?\b|\brules of the game\b|\bsystem prompt\b|\bfield for action\b)/i.test(text)) {
        issues.push(t('mem.issue.system'));
      }
    } else if (/время пошло|поле для действия|мир ответит|правила игры|варианты действия/i.test(text)) {
      issues.push(t('mem.issue.system'));
    }

    // 7. реплика игрока — дословно
    const quoted = (action.match(/[«"]([^»"]{3,})[»"]/) || [])[1];
    if (quoted) {
      const head = quoted.toLowerCase().split(/\s+/).slice(0, 3).join(' ');
      if (head && text.toLowerCase().indexOf(head) < 0) issues.push(t('mem.issue.quote'));
    }

    // 8. имя человека, которого герой ещё не знает по имени
    Object.values(st.people || {}).forEach(p => {
      if (!p) return;
      const names = [p.name, (DATA.npcs[p.id] || {}).name].filter(Boolean);
      names.forEach(name => {
        if (!p.knownName && name && text.indexOf(name) >= 0 && action.indexOf(name) < 0) {
          issues.push(t('mem.issue.name', { name: name }));
        }
      });
    });

    // 9. мысль героя не становится речью
    if (res && res.input_mode === 'thought') {
      const saidNothing = /\b(?:say|says|said|speak|speaks|spoke|answer|answers|answered)\s+nothing\b/i.test(text);
      const thoughtSpoken = EN
        ? !saidNothing && /\byou\s+(?:say|said|speak|spoke|ask|asked|answer|answered|shout|shouted|call|called|whisper|whispered|mutter|muttered)\b/i.test(text)
        : /(вы|ты)\s+(говорите|сказали|спрашиваете|кричите|произносите|зовёте|зовете)/.test(text.toLowerCase());
      if (thoughtSpoken) issues.push(t('mem.issue.thought'));
    }

    // 10. громкость добавил рассказчик, а не игрок
    if (res && res.volume !== 'loud') {
      const loud = EN
        ? /\b(?:louder than|at the top of (?:your|his|her) voice)\b/i.test(text) ||
          /\b(?:you|he|she|they|(?:the|his|her)\s+\w+)\s+(?:shout|shouts|shouted|yell|yells|yelled|scream|screams|screamed|roar|roars|roared)\b/i.test(text)
        : /(громче, чем|на весь|слышно далеко|кричит|заорал|орёт|орал)/i.test(text);
      if (loud) issues.push(t('mem.issue.loud'));
    }

    // 11. ответ не оборван: точка, целая кавычка, не обрубленное слово
    const trimmed = text.trim();
    if (trimmed && !/[.!?…»"]$/.test(trimmed)) issues.push(t('mem.issue.cut'));
    if ((text.match(/«/g) || []).length !== (text.match(/»/g) || []).length) issues.push(t('mem.issue.quoteOpen'));
    if (EN) {
      if ((text.match(/"/g) || []).length % 2) issues.push(t('mem.issue.quoteOpen'));
      if (/\b[a-z]{1,2}$/i.test(trimmed)) issues.push(t('mem.issue.halfWord'));
    } else {
      if (/(^|\s)[а-яёА-ЯЁ]{1,2}$/.test(trimmed)) issues.push(t('mem.issue.halfWord'));
    }

    return { ok: issues.length === 0, issues: issues };
  }

  return { digest, briefing, relevant, verify, peopleHere, knownPeople, threads, placeName, modeName };
})();
