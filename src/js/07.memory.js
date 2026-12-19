/* ============================================================
   07. ПАМЯТЬ МИРА
   Единственный источник правды для рассказчика: полный срез того,
   что уже случилось, что известно герою, кто вокруг и что висит.
   Только чтение состояния — ничего не меняет и не сохраняет.
   ============================================================ */
const MEMO = (() => {
  const S = () => DB.state;
  const pad = n => String(n).padStart(2, '0');
  const num = v => Math.round(Number(v) || 0);

  /* ---------- словари ---------- */
  function placeName(st) {
    const p = DATA.places[st.place];
    return p ? p.name : (st.place || 'неизвестно');
  }

  function modeName(st) {
    if (st.dead) return 'запись окончена';
    if (st.realm && (st.realm.provinces || []).length >= 2) return 'государство';
    if (st.realm && (st.realm.provinces || []).length === 1) return 'город';
    if (st.business) return 'производство';
    if ((st.hero.money && st.hero.money.deniers || 0) >= 40) return 'оборот';
    return 'выживание';
  }

  function bodyWord(v) {
    if (v >= 70) return 'хорошо';
    if (v >= 45) return 'сносно';
    if (v >= 25) return 'плохо';
    return 'на пределе';
  }

  function attWord(v) {
    if (v >= 40) return 'расположен';
    if (v >= 10) return 'скорее добр';
    if (v > -10) return 'нейтрален';
    if (v > -40) return 'насторожен';
    return 'враждебен';
  }

  function weatherWord(w) {
    return w === 'storm' ? 'гроза' : w === 'cloud' ? 'облачно' : 'ясно';
  }

  function stamp(e) {
    return 'д.' + e.day + ' ' + pad(e.hour) + ':' + pad(e.minute);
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
    if (n.thirst < 30) out.push('Жажда: ' + num(n.thirst) + '/100. Воды нет.');
    if (n.hunger < 30) out.push('Голод: ' + num(n.hunger) + '/100.');
    if (n.fatigue < 30) out.push('Отдых: ' + num(n.fatigue) + '/100.');
    if (n.warmth < 30) out.push('Холод: ' + num(n.warmth) + '/100.');
    if (n.health < 40) out.push('Здоровье: ' + num(n.health) + '/100.');
    (st.hero.wounds || []).forEach(w => out.push('Рана: ' + (w.name || '?') + (w.note ? ' — ' + w.note : '')));
    (st.hero.conditions || []).forEach(c => out.push('Состояние: ' + c));

    knownPeople(st).forEach(p => {
      const want = (p.wants || [])[0];
      if (want) out.push(p.name + ' хочет: ' + want + ' (отношение ' + num(p.attitude) + ', ' + attWord(num(p.attitude)) + ')');
    });

    if (st.business) {
      const b = st.business;
      out.push('Дело «' + (b.name || b.type || '?') + '»: касса ' + num(b.cash) + ', работников ' + (b.workers || 1));
    }
    if (st.realm) {
      const r = st.realm;
      out.push('Власть: земель ' + (r.provinces || []).length + ', казна ' + num(r.treasury) + ', смута ' + num(r.unrest) + ', легитимность ' + num(r.legitimacy));
    }

    Object.keys(st.world.flags || {}).forEach(k => out.push('Флаг мира: ' + k));

    const warns = (st.log || []).filter(e => e.kind === 'warn' || e.kind === 'danger');
    if (warns.length) out.push('Тревожных ходов в записи: ' + warns.length + ' (последний: ' + stamp(warns[warns.length - 1]) + ')');

    const words = (st.knowledge.words || []);
    if (words.length) out.push('Слов выучено: ' + words.length + ' — ' + words.join(', '));

    return out;
  }

  function invLine(st) {
    const inv = st.hero.inv || [];
    if (!inv.length) return 'ничего';
    return inv.map(i => i.name + ' ×' + i.qty + (i.note ? ' (' + i.note + ')' : '')).join('; ');
  }

  function worldLines(st) {
    const w = st.world || {};
    const lines = ['Погода: ' + weatherWord(w.weather) + ', ' + num(w.temp) + '°, рынок ' + (w.marketDay ? 'торговый день' : 'обычный день')];
    const news = (w.news || []).slice(-5);
    if (news.length) {
      lines.push('Слухи:');
      news.forEach(x => lines.push('- ' + (typeof x === 'string' ? x : (x.text || '')) + (x && x.day ? ' (д.' + x.day + ')' : '')));
    }
    const prices = w.prices || {};
    const keys = ['bread', 'stew', 'ale', 'lodging', 'entry', 'fish'];
    const named = { bread: 'хлеб', stew: 'похлёбка', ale: 'пиво', lodging: 'ночлег', entry: 'вход', fish: 'рыба' };
    const priceLine = keys.filter(k => prices[k] != null).map(k => named[k] + ' ' + prices[k]).join(', ');
    if (priceLine) lines.push('Цены: ' + priceLine + ' (денье)');
    return lines;
  }

  function businessLines(st) {
    const b = st.business;
    if (!b) return [];
    const stock = Object.keys(b.stock || {}).filter(k => b.stock[k] > 0).map(k => k + ': ' + num(b.stock[k])).join(', ');
    const lines = ['**Дело:** ' + (b.name || b.type || '?') + ' · работников ' + (b.workers || 1) +
      ' · цена ' + (b.price != null ? b.price : '?') + ' · касса ' + num(b.cash), 'Склад: ' + (stock || 'пусто')];
    const ledger = (b.ledger || []).slice(0, 2);
    ledger.forEach(l => lines.push('Смена д.' + l.day + ': сделано ' + l.made + ', продано ' + l.sold + ', доход ' + l.income + ', расход ' + l.costs));
    return lines;
  }

  function realmLines(st) {
    const r = st.realm;
    if (!r) return [];
    const lines = ['**Земли:** ' + (r.provinces || []).length + ' · казна ' + num(r.treasury) + ' · налог ' + num(r.taxRate) +
      '% · смута ' + num(r.unrest) + ' · легитимность ' + num(r.legitimacy) + ' · войско ' + num(r.army)];
    (r.provinces || []).forEach(p => lines.push('- ' + p.name + ': людей ' + p.pop + ', зерна ' + p.grain + ', смута ' + p.unrest + ', гарнизон ' + p.garrison));
    return lines;
  }

  /* ---------- полный срез (объект) ---------- */
  function digest(st) {
    st = st || S();
    const needs = st.hero.needs || {};
    return {
      когда: 'д.' + st.clock.day + ' ' + pad(st.clock.hour) + ':' + pad(st.clock.minute),
      место: placeName(st),
      масштаб: modeName(st),
      тело: {
        сыт: num(needs.hunger) + '/100 ' + bodyWord(needs.hunger),
        питьё: num(needs.thirst) + '/100 ' + bodyWord(needs.thirst),
        отдых: num(needs.fatigue) + '/100 ' + bodyWord(needs.fatigue),
        здоровье: num(needs.health) + '/100 ' + bodyWord(needs.health),
        дух: num(needs.mood) + '/100 ' + bodyWord(needs.mood)
      },
      кошель: num(st.hero.money && st.hero.money.deniers) + ' денье',
      при_себе: invLine(st),
      состояния: (st.hero.conditions || []).concat((st.hero.wounds || []).map(w => w.name)),
      рядом: peopleHere(st).map(p => ({ имя: p.name, роль: p.role, отношение: num(p.attitude), мет: !!p.met })),
      знакомые: knownPeople(st).map(p => ({ имя: p.name, роль: p.role, отношение: num(p.attitude) })),
      знания: {
        слова: (st.knowledge.words || []).slice(),
        факты: (st.knowledge.facts || []).slice(-12),
        слухи: (st.knowledge.rumors || []).slice(-8)
      },
      нити: threads(st),
      мир: worldLines(st),
      дело: st.business ? { имя: st.business.name, касса: num(st.business.cash) } : null,
      власть: st.realm ? { земель: (st.realm.provinces || []).length, казна: num(st.realm.treasury) } : null,
      последние: (st.log || []).slice(-6).map(e => ({ штамп: stamp(e), текст: cut(plain(e), 260) })),
      раньше: earlierDays(st, 6)
    };
  }

  /* ---------- брифинг: markdown для рассказчика ---------- */
  function briefing(st) {
    st = st || S();
    const d = digest(st);
    const out = [];

    out.push('# ПАМЯТКА (собрана из состояния)');
    out.push('_д.' + st.clock.day + ' ' + pad(st.clock.hour) + ':' + pad(st.clock.minute) + ' · ' + d.место + ' · масштаб: ' + d.масштаб + '_');
    out.push('');
    out.push('## Тело и кошель');
    out.push(Object.keys(d.тело).map(k => k + ' ' + d.тело[k]).join(' · '));
    out.push('Кошель: ' + d.кошель);
    if (d.состояния.length) out.push('Состояния: ' + d.состояния.join(', '));
    out.push('При себе: ' + d.при_себе);

    if (d.рядом.length) {
      out.push('');
      out.push('## Кто рядом');
      d.рядом.forEach(p => out.push('- **' + p.имя + '** — ' + p.роль + ', ' + attWord(p.отношение) + ' (' + p.отношение + ')' + (p.мет ? '' : ' · ещё не говорили')));
    }

    if (d.знакомые.length) {
      out.push('');
      out.push('## Кого знаете');
      d.знакомые.forEach(p => {
        const full = (st.people || {})[p.имя] || Object.values(st.people || {}).find(x => x.name === p.имя) || {};
        const mem = (full.memory || []).slice(-2).map(m => 'д.' + m.day + ': ' + cut(m.text, 90));
        out.push('- **' + p.имя + '** — ' + p.роль + ', ' + attWord(p.отношение) + ' (' + p.отношение + ')' + (mem.length ? '; помнит: ' + mem.join('; ') : ''));
      });
    }

    const k = d.знания;
    if (k.слова.length || k.факты.length || k.слухи.length) {
      out.push('');
      out.push('## Что герой знает');
      if (k.слова.length) out.push('Слова: ' + k.слова.join(', '));
      k.факты.forEach(f => out.push('- ' + f));
      k.слухи.forEach(f => out.push('- слух: ' + f));
    }

    if (d.раньше.length) {
      out.push('');
      out.push('## Что было раньше (сжато по дням)');
      d.раньше.forEach(x => out.push('- **д.' + x.day + '** (' + x.count + ' записей): ' + x.first + ' … ' + x.last));
    }

    if (d.последние.length) {
      out.push('');
      out.push('## Последние ходы');
      d.последние.forEach(e => out.push('- **' + e.штамп + '** — ' + e.текст));
    }

    if (d.нити.length) {
      out.push('');
      out.push('## Открытые нити');
      d.нити.forEach(t => out.push('- ' + t));
    }

    out.push('');
    out.push('## Мир');
    d.мир.forEach(l => out.push(l));

    const biz = businessLines(st);
    if (biz.length) { out.push(''); out.push('## Дело'); biz.forEach(l => out.push(l)); }
    const realm = realmLines(st);
    if (realm.length) { out.push(''); out.push('## Власть'); realm.forEach(l => out.push(l)); }

    out.push('');
    out.push('> Правило: всё, что здесь написано, — уже случилось. Не переписывай это и не забывай: опирайся на эти записи, а не на догадку.');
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
      имя: p.name,
      роль: p.role,
      знаком: !!p.met,
      известно_имя: !!p.knownName,
      отношение: num(p.attitude),
      знает: (p.knows || []).slice(0, 3),
      помнит: (p.memory || []).slice(-3).map(m => 'д.' + m.day + ': ' + cut(m.text, 100))
    }));

    const mentioned = Object.values(st.people || {})
      .filter(p => p && a.indexOf(String(p.name).toLowerCase()) >= 0)
      .map(p => ({ id: p.id, имя: p.name, роль: p.role, отношение: num(p.attitude), мет: !!p.met }));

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
    { re: /телефон/i, id: 'phone', name: 'телефон' },
    { re: /зажигалк/i, id: 'lighter', name: 'зажигалка' },
    { re: /салфетк/i, id: 'wipes', name: 'салфетки' },
    { re: /кроссовк|джинс/i, id: 'jacket', name: 'одежда' }
  ];

  function verify(paras, res, st) {
    st = st || S();
    const text = (paras || []).join(' ');
    const issues = [];

    // 1. суммы: не больше, чем есть, и не больше, чем в фактах хода
    const factNums = new Set();
    ((res && res.facts) || []).forEach(f => {
      String(f.text || '').replace(/(\d+(?:[.,]\d+)?)/g, (m, n) => { factNums.add(Math.round(parseFloat(String(n).replace(',', '.')))); });
    });
    const have = num(st.hero.money && st.hero.money.deniers);
    const seen = text.match(/(\d+)\s*денье(?:ов|а)?/gi) || [];
    seen.forEach(m => {
      const v = parseInt(String(m).replace(/[^\d]/g, ''), 10);
      if (!isNaN(v) && v > have && !factNums.has(v)) {
        issues.push('сумма ' + v + ' денье не следует из хода (в кошеле ' + have + ')');
      }
    });

    // 2. датировка и эпоха: герой не знает ни века, ни названий.
    // «век» отдельным словом не ловим: в JS \b не работает с кириллицей,
    // а подстрока «век» есть в обычном слове «человек».
    if (/(эпох|античн|средневек|столети|Рим(?:а|у|ом|е|ской|лян)?|импери|император|Фландр|фламанд|Гент|Брюгге|графств|герцогств|\bXIV\b|\bXV\b|\b1[0-9]{3}\b(?!\s*(?:денье|фунт|пенс|шиллинг|марок)))/i.test(text)) {
      issues.push('названа эпоха/дата, которых герой не знает');
    }

    // 3. предметы из будущего — только те, что реально при герое
    MODERN.forEach(item => {
      if (item.re.test(text) && !(st.hero.inv || []).some(i => i.id === item.id || String(i.name).toLowerCase().indexOf(item.name) >= 0)) {
        issues.push('упомянут предмет, которого нет при герое: ' + item.name);
      }
    });

    // 4. латиница в прозе мира
    if (/[A-Za-z]{3,}/.test(text)) issues.push('латиница в тексте мира');

    // 5. рассказчик не управляет героем
    const action = String((res && res.text) || '');
    const intent = (res && res.intent) || '';
    const MOVE = /(идёшь|идешь|идёте|идете|входишь|входите|выходишь|выходите|направляешься|направляетесь|подходишь|подходите|садишься|садитесь|берёшь|берёте|поворачиваешься|отходишь|шагаешь)/;
    if (new RegExp('(вы|ты)\\s+' + MOVE.source).test(lowText()) && ['move', 'flee', 'hide'].indexOf(intent) < 0 && !MOVE.test(action.toLowerCase())) {
      issues.push('рассказчик сам передвигает героя');
    }
    function lowText() { return text.toLowerCase(); }

    // 6. системные фразы не должны попадать в прозу
    if (/время пошло|поле для действия|мир ответит|правила игры|варианты действия/i.test(text)) {
      issues.push('системная фраза в прозе');
    }

    // 7. реплика игрока — дословно
    const quoted = (action.match(/[«"]([^»"]{3,})[»"]/) || [])[1];
    if (quoted) {
      const head = quoted.toLowerCase().split(/\s+/).slice(0, 3).join(' ');
      if (head && text.toLowerCase().indexOf(head) < 0) issues.push('реплика игрока пересказана');
    }

    // 8. имя человека, которого герой ещё не знает по имени
    Object.values(st.people || {}).forEach(p => {
      if (p && !p.knownName && p.name && text.indexOf(p.name) >= 0 && action.indexOf(p.name) < 0) {
        issues.push('названо имя, которого герой не знает: ' + p.name);
      }
    });

    // 9. мысль героя не становится речью
    if (res && res.input_mode === 'thought' && /(вы|ты)\s+(говорите|сказали|спрашиваете|кричите|произносите|зовёте|зовете)/.test(lowText())) {
      issues.push('мысль превращена в речь');
    }

    // 10. громкость добавил рассказчик, а не игрок
    if (res && res.volume !== 'loud' && /(громче, чем|на весь|слышно далеко|кричит|заорал|орёт|орал)/i.test(text)) {
      issues.push('рассказчик добавил крик');
    }

    // 11. ответ не оборван: точка, целая кавычка, не обрубленное слово
    const trimmed = text.trim();
    if (trimmed && !/[.!?…»"]$/.test(trimmed)) issues.push('ответ оборван');
    if ((text.match(/«/g) || []).length !== (text.match(/»/g) || []).length) issues.push('незакрытая кавычка');
    if (/(^|\s)[а-яёА-ЯЁ]{1,2}$/.test(trimmed)) issues.push('фраза обрывается на полуслове');

    return { ok: issues.length === 0, issues: issues };
  }

  return { digest, briefing, relevant, verify, peopleHere, knownPeople, threads, placeName, modeName };
})();
