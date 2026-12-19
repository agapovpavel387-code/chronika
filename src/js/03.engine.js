/* ============================================================
   03. ДВИЖОК
   Детерминированное разрешение: никаких кубиков.
   Исход = навык + состояние + обстоятельства против сложности.
   Числа всегда можно показать игроку строкой «почему так вышло».
   ============================================================ */
const ENG = (() => {
  const S = () => DB.state;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function save() { DB.save(); }

  function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function pick(arr, key) { return arr[hash(String(key)) % arr.length]; }

  // русские падежи: «к складам» должно находить «склады»
  function stem(s) {
    s = String(s).toLowerCase();
    return s.length > 4 ? s.slice(0, -1) : s;
  }
  function mentions(text, name) {
    const n = String(name).toLowerCase();
    return text.includes(n) || (n.length > 4 && text.includes(stem(n)));
  }

  const INTENTS = [
    { id: 'look', re: /(осмотр|осматр|огляд|оглян|смотр|слуша|нюха|что вокруг|вокруг|разгляд)/ },
    { id: 'govern', re: /(налог|войск|воин|набра|поход|назнач|казн|провинц|бунт|легион|гарнизон|власт|правит|под руку)/ },
    { id: 'react', re: /(\?|!|где я|что это|кто это|кто вы|помоги|стой|подожд|господи|боже|ч[её]рт|бл[яа])/ },
    { id: 'flee', re: /(бегу|бежать|беги|убега|уйти от|удирай|спасаться)/ },
    { id: 'fight', re: /(удар|бью|бей|драт|напад|толка|оттолкн|вырыв|рвусь)/ },
    { id: 'hide', re: /(пряч|скрыт|пригну|тихо|незаметн)/ },
    { id: 'move', re: /(иду|идти|пойти|пойду|направ|шага|вернусь|возвращ|к реке|на рынок|на пристань|к воротам|в таверну)/ },
    { id: 'talk', re: /(говор|скаж|сказать|спрос|ответ|крикн|покаж|объясн|зов|позв|прошу|молчу)/ },
    { id: 'take', re: /(беру|взять|подня|подбер|поднимаю|хватаю)/ },
    { id: 'offer', re: /(даю|отда|протяг|предлаг|показываю|дарю)/ },
    { id: 'work', re: /(работ|помог|таска|груз|носить|нанят|подработ|зарабат)/ },
    { id: 'buy', re: /(куп|покуп|плачу|торг|приобрет)/ },
    { id: 'sell', re: /(прод|сбыт|продаю)/ },
    { id: 'eat', re: /(поесть|поем|съест|(^|[\s,.;:!?])ем([\s,.;:!?]|$)|пью|пить|голод|корм|закаж|похлеб|напит|жажд)/ },
    { id: 'rest', re: /(спать|сплю|отдохн|ночлег|переноч|сесть|прислон)/ },
    { id: 'craft', re: /(сдела|смастер|изготов|стро|постро|печь|варить|чинить|починить|ремонт)/ },
    { id: 'manage', re: /(нанять|нанима|мастерск|дело|прибыл|выручк|цен[ауы]|закуп|постав|склад|работник|пекарн|откры|производ|выпек|товар)/ }
  ];

  function detect(text) {
    for (const it of INTENTS) if (it.re.test(text)) return it.id;
    return 'other';
  }

  // Что именно сделал игрок: сказал вслух, подумал, посмотрел или сделал.
  // Громкость и «речь/мысль» задаёт игрок, а не рассказчик.
  const THOUGHT_RE = /(^|[^а-я])(дума|мысл|похоже|кажет|наверн|вспомин|размышл|представл|возможно|странн|хм)/;

  function classify(text, intent) {
    const quote = (text.match(/[«"]([^»"]{2,})[»"]/) || [])[1] || '';
    const thought = !quote && THOUGHT_RE.test(text) && !/(говор|скаж|спрос|крик|ор[уе])/.test(text);
    let mode = 'action';
    if (thought) mode = 'thought';
    else if (quote) mode = 'speech';
    else if (intent === 'look') mode = 'look';
    else if (intent === 'react') mode = 'speech';
    let volume = 'normal';
    if (mode === 'thought') volume = 'silent';
    else if (/(шепот|шепч|тихо|под нос|бормот|вполголоса)/.test(text)) volume = 'quiet';
    else if (mode === 'speech' && /(крик|ор[уе]|громк|во весь голос|!)/.test(text)) volume = 'loud';
    return { mode: mode, volume: volume, quote: quote };
  }

  function safeName(p) {
    return p && p.knownName ? p.name : (p ? p.role : 'человек');
  }

  function similar(a, b) {
    const cut = s => String(s || '').toLowerCase().slice(0, 24).trim();
    return cut(a) === cut(b);
  }

  function timeOfDay() {
    const h = S().clock.hour;
    if (h < 6) return 'ночь';
    if (h < 10) return 'утро';
    if (h < 15) return 'полдень';
    if (h < 19) return 'вечер';
    return 'ночь';
  }

  function place() { return DATA.places[S().place] || DATA.places.wharf; }

  function npcsHere() {
    const st = S();
    return Object.values(st.people).filter(p => p.place === st.place);
  }

  function findNpc(text) {
    const st = S();
    const here = npcsHere();
    for (const p of here) {
      if (mentions(text, p.name)) return p;
      if (mentions(text, p.role.toLowerCase().split(' ')[0])) return p;
    }
    return here[0] || null;
  }

  function need(key) { return S().hero.needs[key]; }

  function conditionPenalty() {
    let p = 0;
    if (need('hunger') < 25) p += 1;
    if (need('thirst') < 25) p += 2;
    if (need('fatigue') < 20) p += 1;
    if (need('health') < 60) p += 2;
    if (S().hero.wounds.length) p += 1;
    return p;
  }

  function tierOf(score, diff) {
    const d = score - diff;
    if (d >= 2) return 'ok';
    if (d >= -1) return 'partial';
    return 'fail';
  }

  /* ---------- Время ---------- */
  function tick(minutes) {
    const st = S();
    let left = minutes;
    let guard = 0;
    while (left > 0 && guard++ < 200) {
      const step = Math.min(left, 60 - st.clock.minute);
      st.clock.minute += step;
      left -= step;
      decay(step / 60);
      if (st.clock.minute >= 60) {
        st.clock.minute = 0;
        st.clock.hour++;
        hourly();
        if (st.clock.hour >= 24) {
          st.clock.hour = 0;
          st.clock.day++;
          daily();
        }
      }
    }
    save();
  }

  function decay(hours) {
    const h = S().hero.needs;
    const heat = S().world.temp > 28 ? 1.5 : 1;
    h.hunger = clamp(h.hunger - 3.0 * hours, 0, 100);
    h.thirst = clamp(h.thirst - 5.0 * heat * hours, 0, 100);
    if (S().clock.hour >= 0 && S().clock.hour < 6) h.fatigue = clamp(h.fatigue - 1.2 * hours, 0, 100);
    else h.fatigue = clamp(h.fatigue - 2.4 * hours, 0, 100);
    if (h.thirst <= 0 || h.hunger <= 0) {
      h.health = clamp(h.health - 4 * hours, 0, 100);
      if (!S().hero.conditions.includes('истощение')) S().hero.conditions.push('истощение');
    }
    if (h.thirst > 25 && S().hero.conditions.includes('истощение')) {
      S().hero.conditions = S().hero.conditions.filter(c => c !== 'истощение');
    }
    // выздоровление: только когда есть еда, вода и сон
    if (h.hunger > 45 && h.thirst > 45 && h.fatigue > 40 && h.health < 100) {
      h.health = clamp(h.health + 0.4 * hours, 0, 100);
    }
  }

  function hourly() {
    const st = S();
    if (st.business && typeof MODES !== 'undefined') MODES.businessHour();
  }

  function daily() {
    const st = S();
    const d = st.clock.day;
    // цена хлеба: медленный дрейф + рыночный день каждые семь
    st.world.marketDay = (d % 7 === 0);
    const wIdx = (d * 13 + hash('w' + d)) % 10;
    st.world.weather = wIdx < 6 ? 'sun' : (wIdx < 9 ? 'cloud' : 'storm');
    st.world.temp = 26 + ((d * 7 + hash('t' + d)) % 8);
    const drift = ((d * 37) % 5) - 2;
    st.world.prices.bread = clamp(st.world.prices.bread + drift * 0.1, 0.6, 4);
    if (st.world.marketDay) {
      st.world.prices.bread = Math.max(0.6, st.world.prices.bread - 0.4);
    }
    // слух дня
    const n = DATA.news[(d + hash(String(d))) % DATA.news.length];
    st.world.news.unshift({ day: d, text: n });
    if (st.world.news.length > 12) st.world.news.pop();
    if (typeof MODES !== 'undefined') MODES.businessDay();
    if (st.realm && d % 30 === 0 && typeof MODES !== 'undefined') MODES.realmMonth();
    // точка возврата каждые пять дней — чтобы смерть не отматывала всё начало
    if (d % 5 === 0 && typeof DB !== 'undefined') DB.snapshot('Рассвет дня ' + d);
    save();
  }

  /* ---------- Режим масштаба ---------- */
  function mode() {
    const st = S();
    if (st.realm && st.realm.provinces.length >= 2) return 'realm';
    if (st.realm && st.realm.provinces.length === 1) return 'city';
    if (st.business) return 'workshop';
    if (st.hero.money.deniers >= 40) return 'trade';
    return 'survival';
  }

  const MODE_LABEL = {
    survival: 'Выживание',
    trade: 'Оборот',
    workshop: 'Производство',
    city: 'Город',
    realm: 'Государство'
  };

  /* ---------- Действия ---------- */
  function act(rawText) {
    const text = String(rawText || '').toLowerCase().replace(/ё/g, 'е').trim();
    const st = S();
    const res = { intent: detect(text), tier: 'ok', facts: [], breakdown: [], minutes: 15, text: rawText };
    if (!text) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'Пустое действие. Мир ждёт.' }); return res; }

    const cls = classify(text, res.intent);
    res.input_mode = cls.mode;
    res.volume = cls.volume;
    res.quote = cls.quote;
    // Мысль не становится речью: разговор, вопрос и осмотр отменяются.
    if (cls.mode === 'thought' && ['react', 'other', 'talk', 'look'].indexOf(res.intent) >= 0) res.intent = 'think';

    const p = place();
    const before = { place: st.place, money: st.hero.money.deniers };

    switch (res.intent) {
      case 'think': res.minutes = 3; doThink(res); break;
      case 'look': res.minutes = 10; doLook(res); break;
      case 'move': res.minutes = 25; doMove(text, res); break;
      case 'talk': res.minutes = 15; doTalk(text, res); break;
      case 'take': res.minutes = 5; doTake(text, res); break;
      case 'offer': res.minutes = 5; doOffer(text, res); break;
      case 'work': res.minutes = 240; doWork(res); break;
      case 'eat': res.minutes = 30; doEat(text, res); break;
      case 'buy': res.minutes = 15; doBuy(text, res); break;
      case 'sell':
        res.minutes = 15;
        if (st.business) { MODES.manage(text, res); }
        else doSell(text, res);
        break;
      case 'rest': res.minutes = 420; doRest(res); break;
      case 'craft':
        res.minutes = 120;
        if (st.business) { MODES.manage(text, res); }
        else doCraft(text, res);
        break;
      case 'flee': res.minutes = 20; doFlee(res); break;
      case 'fight': res.minutes = 10; doFight(res); break;
      case 'hide': res.minutes = 30; doHide(res); break;
      case 'manage': res.minutes = 60; doManage(text, res); break;
      case 'govern': res.minutes = 240; doGovern(text, res); break;
      case 'react': res.minutes = 10; doReact(res); break;
      default:
        res.minutes = 20;
        res.tier = 'partial';
        res.facts.push({ t: 'note', text: 'Движение, жест, слово — мир принимает это к сведению и не более.' });
        doAmbient(res);
    }

    // Мир живёт независимо от кнопки «отправить»: каждый ход приносит одно новое событие.
    if (res.intent !== 'rest' && !res.facts.some(f => f.t === 'world')) doAmbient(res);

    tick(res.minutes);
    postCheck(res);
    res.mode = mode();
    res.place = S().place;
    res.time = clockLabel();
    res.delta = { money: S().hero.money.deniers - before.money, place: S().place !== before.place };
    res.visual = visualOf(res, text, before);
    return res;
  }

  function doLook(res) {
    const p = place();
    res.tier = 'ok';
    res.facts.push({ t: 'place', text: p.desc });
    const mark = DATA.landmarks[S().place] || [];
    if (mark.length) res.facts.push({ t: 'detail', text: pick(mark, S().clock.day + S().clock.hour) });
    const here = npcsHere();
    if (here.length) res.facts.push({ t: 'people', list: here.map(n => safeName(n) + ' — ' + n.role) });
    else res.facts.push({ t: 'note', text: 'Рядом никого, кто смотрел бы в вашу сторону.' });
    res.breakdown.push('Внимание 2 · свет ' + timeOfDay() + ' → видно общее, не детали');
  }

  function doMove(text, res) {
    const st = S();
    const here = DATA.places[st.place];
    let target = null;
    for (const id of here.links) {
      const pl = DATA.places[id];
      if (mentions(text, pl.short) || mentions(text, pl.name)) { target = id; break; }
    }
    let distant = null;
    if (!target) {
      distant = Object.keys(DATA.places).find(id => id !== st.place && mentions(text, DATA.places[id].short));
    }
    if (!target && distant) {
      target = here.links[0];
      res.tier = 'partial';
      res.facts.push({ t: 'note', text: 'Напрямую туда не пройти: сначала нужно выйти к ' + DATA.places[target].short + '.' });
    }
    if (!target) {
      target = here.links[0];
      res.tier = 'partial';
      res.facts.push({ t: 'note', text: 'Вы идёте, не зная дороги, и выходите туда, куда выводит ближайший проход.' });
    }
    st.place = target;
    const np = DATA.places[target];
    res.facts.push({ t: 'arrive', text: np.name });
    res.facts.push({ t: 'place', text: np.desc });
    res.breakdown.push('Переход 25 мин · зной ' + st.world.temp + '° → жажда растёт');
    const night = st.clock.hour >= 21 || st.clock.hour < 6;
    if (night && np.danger >= 2) {
      res.tier = 'partial';
      res.facts.push({ t: 'danger', text: 'Темно. Кто-то идёт следом, но сворачивает в переулок.' });
    }
  }

  function doThink(res) {
    res.tier = 'ok';
    res.minutes = 3;
    res.facts.push({ t: 'note', text: 'Мысль остаётся при вас: никто не обернулся и не ответил.' });
    const here = npcsHere();
    if (here.length) res.facts.push({ t: 'note', text: safeName(here[0]) + ' занят своим и не смотрит на вас.' });
  }

  function doTalk(text, res) {
    const npc = findNpc(text);
    if (!npc) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Здесь не с кем говорить.' });
      return;
    }
    const isFirst = !npc.met;
    const lang = S().hero.skills.language;
    npc.met = true;
    npc.talkCount = (npc.talkCount || 0) + 1;
    const count = npc.talkCount;
    const repeated = !!npc.lastTalk && similar(npc.lastTalk, text);
    npc.lastTalk = String(text).slice(0, 80);
    if (isFirst && lang >= 1) {
      npc.knownName = true;
      S().knowledge.facts.push(npc.name + ' — ' + npc.role + '. Хочет: ' + npc.wants[0] + '.');
    } else if (isFirst) {
      S().knowledge.facts.push('Незнакомец: ' + npc.role + '. Говорит на своём и имени не назвал.');
    }
    if (isFirst) res.talkChanged = true;
    const polite = /(здравств|прошу|пожалуйст|благодар|мирно|спокойн|извини)/.test(text);
    const threat = /(угрож|убью|удар|отберу|заставл|силой)/.test(text);
    const gesture = /(жест|руками|пальц|показ|кивн)/.test(text);
    let score = S().hero.skills.social + lang * 0.5 - conditionPenalty();
    if (polite) score += 1;
    if (threat) score -= 2;
    if (gesture) score += 1;
    const diff = 2;
    res.tier = tierOf(score, diff);
    res.breakdown.push(
      'Обхождение ' + S().hero.skills.social + ' · язык ' + lang + (polite ? ' · вежливо +1' : '') + (threat ? ' · угроза −2' : '') + (gesture ? ' · жесты +1' : '') + ' · усталость −' + conditionPenalty() + ' → против ' + diff
    );
    npc.attitude = clamp(npc.attitude + (res.tier === 'ok' ? 8 : res.tier === 'partial' ? 2 : -6), -100, 100);
    // Реакция меняется от разговора к разговору: он не отвечает механически одно и то же.
    const base = speechFor(npc, res.tier, text)[0];
    let line;
    if (repeated && count === 2) {
      line = 'Он уже отвечал на это и не тратит слов: показывает рукой в ту же сторону.';
      npc.attitude = clamp(npc.attitude - 2, -100, 100);
    } else if (count === 1) {
      line = base;
    } else if (count === 2) {
      line = 'Он повторяет медленнее и раздражённо стучит палкой по настилу.';
      npc.attitude = clamp(npc.attitude - 2, -100, 100);
    } else if (count === 3) {
      line = 'Он теряет терпение: бросает короткое слово соседу и кивает на вас.';
      npc.attitude = clamp(npc.attitude - 3, -100, 100);
      res.talkChanged = true;
      res.facts.push({ t: 'note', text: 'Второй работник подходит ближе и встаёт рядом с ним.' });
    } else {
      line = 'Он больше не отвечает: берётся за тюк и отходит в сторону.';
      npc.attitude = clamp(npc.attitude - 5, -100, 100);
      res.talkChanged = true;
    }
    if (res.tier === 'fail') line = 'Он не понимает и раздражённо повторяет одно слово.';
    if (lang < 1) {
      res.facts.push({ t: 'note', text: safeName(npc) + ' говорит по-своему. ' + line });
    } else {
      res.facts.push({ t: 'say', who: safeName(npc), text: line });
    }
    if (res.tier !== 'fail') {
      const WORDS = ['брот', 'бир', 'ватер', 'гелт', 'хер', 'стоп', 'га', 'хус'];
      const idx = Math.min(WORDS.length - 1, Math.floor(S().hero.skills.language * 0.8));
      const w = WORDS[idx];
      if (!S().knowledge.words.includes(w)) {
        S().knowledge.words.push(w);
        res.facts.push({ t: 'word', text: w });
      }
      S().hero.skills.language = clamp(S().hero.skills.language + (res.tier === 'ok' ? 0.6 : 0.3), 0, 10);
    }
    if (res.tier !== 'fail') {
      res.facts.push({ t: 'read', text: 'Он смотрит на ваши кроссовки, потом на лицо. Слово, которое он повторяет, звучит как вопрос о хозяине.' });
    }
    npc.memory.push({ day: S().clock.day, text: 'Разговор: ' + text.slice(0, 60) });
    if (npc.memory.length > 20) npc.memory.shift();
  }

  function speechFor(npc, tier, text) {
    const base = {
      wouter: ['Он коротко спрашивает, чей вы, и ждёт ответа.', 'Он стучит палкой по доскам: вставать.'],
      lieven: ['Он говорит быстро, с нажимом, и показывает на сукно.', 'Он называет цену и смотрит на ваши руки.'],
      john: ['Он говорит на третьем языке, не местном, и считает пальцами.', 'Он показывает на весы и качает головой.'],
      piter: ['Он говорит о шерсти, качает головой и показывает на станок.'],
      koppen: ['Он отвечает коротко, не поднимая глаз от чана.'],
      hans: ['Он отвечает, не отрываясь от работы, и кивает на дверь.'],
      katelijne: ['Она называет цену и стучит кружкой по стойке. Плата вперёд.'],
      aleid: ['Она спрашивает что-то простое и показывает на хлеб.'],
      willem: ['Он говорит ровно и тихо; в его речи слышны слова, похожие на знакомые.'],
      gillis: ['Он говорит медленно, как с ребёнком, и не скрывает, что вы ему мешаете.'],
      diederik: ['Он спрашивает про пошлину и кладёт стилус на дощечку.'],
      jan: ['Он коротко велит стоять и ждать; рука на древке.'],
      griet: ['Она называет цену и весами показывает, что торг короткий.']
    }[npc.id] || ['Он смотрит и молчит.'];
    if (tier === 'fail') return ['Он не понимает и не хочет понимать. Отворачивается.', base[1] || base[0]];
    if (tier === 'partial') return [base[0]];
    return [base[0], base[1] || base[0]];
  }

  function doTake(text, res) {
    const st = S();
    const map = [
      { re: /палк/, id: 'stick', name: 'Палка', note: 'тяжёлая, от воды' },
      { re: /верев|веревк/, id: 'rope', name: 'Обрывок верёвки', note: 'локтя три' },
      { re: /череп|горш|глин/, id: 'shard', name: 'Глиняный черепок', note: 'острый край' },
      { re: /тряп|ветош/, id: 'rag', name: 'Тряпка', note: 'мокрая, пахнет тиной' }
    ];
    const found = map.find(m => m.re.test(text));
    if (!found) {
      res.tier = 'partial';
      res.facts.push({ t: 'note', text: 'Вы не находите того, что искали. Под рукой только грязь и галька.' });
      return;
    }
    st.hero.inv.push({ id: found.id, name: found.name, qty: 1, note: found.note });
    res.tier = 'ok';
    res.facts.push({ t: 'gain', text: found.name });
  }

  function doOffer(text, res) {
    const st = S();
    const npc = findNpc(text);
    const item = st.hero.inv.find(i => text.includes(i.name.toLowerCase().split(' ')[0]));
    if (!item) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'В руках нечего показать.' }); return; }
    if (!npc) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'Показывать некому.' }); return; }
    res.tier = 'partial';
    const wonder = item.id === 'phone' || item.id === 'lighter';
    res.facts.push({ t: 'note', text: wonder ? 'Вещь блестит на солнце. Он отшатывается, потом тянется посмотреть.' : 'Он берёт вещь, вертит и возвращает.' });
    res.facts.push({ t: 'say', who: npc.name, text: wonder ? 'Что это? Оно холодное. Оно из стекла?' : 'Это не стоит ничего.' });
    npc.attitude = clamp(npc.attitude + (wonder ? 4 : 1), -100, 100);
    if (wonder && st.hero.inv.find(i => i.id === 'phone')) {
      S().world.flags.phoneSeen = true;
    }
  }

  function doWork(res) {
    const p = place();
    if (!p.work) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Здесь не нанимают. Нужно идти туда, где грузят и платят.' });
      return;
    }
    const fatiguePen = S().hero.needs.fatigue < 30 ? 2 : 0;
    const score = S().hero.skills.strength + S().hero.skills.endurance / 2 - conditionPenalty() - fatiguePen;
    res.tier = tierOf(score, 3);
    const k = res.tier === 'ok' ? 1.2 : res.tier === 'partial' ? 0.8 : 0.4;
    const pay = Math.max(1, Math.round(p.work.pay * k));
    S().hero.money.deniers += pay;
    S().hero.repute.wharf = clamp(S().hero.repute.wharf + (res.tier === 'ok' ? 2 : 1), -50, 100);
    res.breakdown.push('Сила ' + S().hero.skills.strength + ' · выносливость ' + S().hero.skills.endurance + ' · усталость −' + (fatiguePen || 0) + ' · голод/жажда −' + conditionPenalty() + ' → ' + (res.tier === 'ok' ? 'норма' : res.tier === 'partial' ? 'на пределе' : 'сдали руки'));
    res.facts.push({ t: 'gain', text: pay + ' денье' });
    res.facts.push({ t: 'note', text: res.tier === 'ok' ? 'К вечеру спина деревянная, но плату отсчитали полностью.' : res.tier === 'partial' ? 'Половину мешков пришлось перетаскивать заново. Заплатили меньше.' : 'Вы едва дотащили два мешка. Надзиратель махнул рукой: столько не стоит.' });
    S().hero.needs.fatigue = clamp(S().hero.needs.fatigue - 10, 0, 100);
    S().hero.needs.thirst = clamp(S().hero.needs.thirst - 6, 0, 100);
  }

  function doEat(text, res) {
    const st = S();
    // вода — бесплатна у реки, колодца и в термах
    if (/(вод|пить|напит|жажд)/.test(text)) {
      const p = place();
      const free = p.tags.includes('river') || ['begijnhof', 'market', 'church'].indexOf(S().place) >= 0;
      const cost = free ? 0 : 1;
      if (st.hero.money.deniers < cost) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: 'За воду здесь хотят медяк, а у вас пусто. Река рядом, но идти к ней — время.' });
        return;
      }
      st.hero.money.deniers -= cost;
      if (cost) res.facts.push({ t: 'spend', text: cost + ' денье' });
      st.hero.needs.thirst = clamp(st.hero.needs.thirst + 55, 0, 100);
      res.facts.push({ t: 'note', text: free ? 'Вода холодная, отдаёт железом и тиной. Вы пьёте из горсти, потом ещё раз.' : 'Кружка воды, разбавленной вином. Плата вперёд.' });
      return;
    }
    const bread = st.hero.inv.find(i => i.id === 'bread');
    if (bread && /хлеб/.test(text)) {
      bread.qty--;
      if (bread.qty <= 0) st.hero.inv = st.hero.inv.filter(i => i !== bread);
      st.hero.needs.hunger = clamp(st.hero.needs.hunger + 32, 0, 100);
      st.hero.needs.thirst = clamp(st.hero.needs.thirst - 4, 0, 100);
      res.facts.push({ t: 'note', text: 'Хлеб сухой и кислый. Вы едите его целиком, стоя.' });
      return;
    }
    const pl = place();
    const cost = pl.prices && pl.prices.stew ? pl.prices.stew : 2;
    if (st.hero.money.deniers >= cost) {
      st.hero.money.deniers -= cost;
      st.hero.needs.hunger = clamp(st.hero.needs.hunger + 40, 0, 100);
      st.hero.needs.thirst = clamp(st.hero.needs.thirst + 15, 0, 100);
      res.facts.push({ t: 'spend', text: cost + ' денье' });
      res.facts.push({ t: 'note', text: 'Похлёбка из полбы, с луком и чем-то солёным. Миска обожгла пальцы.' });
      return;
    }
    res.tier = 'fail';
    res.facts.push({ t: 'note', text: 'Еды нет, денег нет. Вас не гонят, но и не кормят: каждый ждёт, когда вы уйдёте.' });
  }

  function doBuy(text, res) {
    const st = S();
    const pl = place();
    const map = [
      { re: /хлеб/, key: 'bread', name: 'Хлеб', id: 'bread', qty: 1 },
      { re: /пив|эль|кружк/, key: 'ale', name: 'Кружка пива', id: 'ale', qty: 1 },
      { re: /плащ|куртк/, key: 'cloak', name: 'Плащ', id: 'cloak', qty: 1 },
      { re: /башмак|обув|сапог/, key: 'shoes', name: 'Башмаки', id: 'shoes', qty: 1 },
      { re: /верев|веревк/, key: 'cord', name: 'Верёвка', id: 'cord', qty: 1 },
      { re: /мук|зерн/, key: 'flour', name: 'Мука', id: 'flour', qty: 1 },
      { re: /дров|угол|топлив/, key: 'fuel', name: 'Топливо', id: 'fuel', qty: 1 },
      { re: /ночлег|комнат|постел/, key: 'lodging', name: 'Ночлег', id: null, qty: 1 }
    ];
    const item = map.find(m => m.re.test(text));
    if (!item) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'Вы не сказали, что именно нужно. Торговец ждёт.' }); return; }
    const price = Math.max(1, Math.round((pl.prices && pl.prices[item.key]) || st.world.prices[item.key] || 2));
    if (st.hero.money.deniers < price) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Не хватает. ' + price + ' денье — у вас ' + st.hero.money.deniers + '.' });
      return;
    }
    st.hero.money.deniers -= price;
    res.facts.push({ t: 'spend', text: price + ' денье' });
    if (item.id) {
      const ex = st.hero.inv.find(i => i.id === item.id);
      if (ex) ex.qty++; else st.hero.inv.push({ id: item.id, name: item.name, qty: 1, note: '' });
      res.facts.push({ t: 'gain', text: item.name });
    } else {
      st.hero.needs.fatigue = clamp(st.hero.needs.fatigue + 40, 0, 100);
      res.facts.push({ t: 'note', text: 'Вам дали место у стены, на общем тюфяке. Кто-то рядом храпит и чешется.' });
    }
  }

  function doSell(text, res) {
    const st = S();
    const item = st.hero.inv.find(i => text.includes(i.name.toLowerCase().split(' ')[0]) && ['cloth', 'bread', 'cord'].includes(i.id));
    if (!item) { res.tier = 'fail'; res.facts.push({ t: 'note', text: 'Продать нечего или некому.' }); return; }
    const base = { cloth: 120, bread: 3, cord: 4 }[item.id] || 1;
    item.qty--;
    st.hero.money.deniers += base;
    if (item.qty <= 0) st.hero.inv = st.hero.inv.filter(i => i !== item);
    res.facts.push({ t: 'gain', text: base + ' денье' });
  }

  function doRest(res) {
    const st = S();
    const pl = place();
    const cost = (pl.prices && pl.prices.lodging) || 3;
    if (pl.tags && pl.tags.includes('shelter') && st.hero.money.deniers >= cost) {
      st.hero.money.deniers -= cost;
      st.hero.needs.fatigue = clamp(st.hero.needs.fatigue + 70, 0, 100);
      st.hero.needs.health = clamp(st.hero.needs.health + 4, 0, 100);
      res.facts.push({ t: 'spend', text: cost + ' денье' });
      res.facts.push({ t: 'note', text: 'Вы спите на досках, подложив ветровку. Крысы шуршат, но не трогают.' });
      return;
    }
    res.tier = 'partial';
    st.hero.needs.fatigue = clamp(st.hero.needs.fatigue + 35, 0, 100);
    st.hero.needs.health = clamp(st.hero.needs.health - 3, 0, 100);
    res.facts.push({ t: 'note', text: 'Вы спите под стеной, на холодном камне. Ночью кто-то проходит мимо и останавливается. Вы не открываете глаз.' });
  }

  function doCraft(text, res) {
    const st = S();
    const recipes = Object.keys(DATA.recipes);
    const key = recipes.find(k => text.includes(DATA.recipes[k].name.toLowerCase().slice(0, 4))) || recipes[0];
    const r = DATA.recipes[key];
    if (key === 'fuel' && ['country', 'gates'].indexOf(S().place) < 0) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Здесь хвороста нет: за дровами идут за ворота.' });
      return;
    }
    const haveAll = Object.keys(r.inputs).every(k => {
      const it = st.hero.inv.find(i => i.id === k);
      return it && it.qty >= r.inputs[k];
    });
    if (!haveAll) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: 'Не хватает: ' + Object.keys(r.inputs).map(k => k + ' ×' + r.inputs[k]).join(', ') + '.' });
      return;
    }
    const score = S().hero.skills.craft - conditionPenalty();
    res.tier = tierOf(score, r.need);
    Object.keys(r.inputs).forEach(k => {
      const it = st.hero.inv.find(i => i.id === k);
      it.qty -= r.inputs[k];
      if (it.qty <= 0) st.hero.inv = st.hero.inv.filter(x => x !== it);
    });
    const mult = res.tier === 'ok' ? 1 : res.tier === 'partial' ? 0.7 : 0.4;
    Object.keys(r.out).forEach(k => {
      const q = Math.max(1, Math.round(r.out[k] * mult));
      const ex = st.hero.inv.find(i => i.id === k);
      if (ex) ex.qty += q; else st.hero.inv.push({ id: k, name: { bread: 'Хлеб', cloth: 'Сукно', fuel: 'Дрова' }[k] || k, qty: q, note: '' });
    });
    res.breakdown.push('Ремесло ' + S().hero.skills.craft + ' · усталость −' + conditionPenalty() + ' → ' + r.note);
    res.facts.push({ t: 'note', text: res.tier === 'ok' ? 'Работа вышла чистой.' : 'Половина — брак, но продать можно.' });
  }

  function doFlee(res) {
    const score = S().hero.skills.endurance + S().hero.skills.stealth / 2 - conditionPenalty();
    res.tier = tierOf(score, 3);
    if (res.tier === 'fail') {
      S().hero.needs.health = clamp(S().hero.needs.health - 6, 0, 100);
      res.facts.push({ t: 'note', text: 'Вы рвётесь в сторону и запутываетесь в собственных ногах. Палка достаёт по плечу.' });
      S().hero.wounds.push({ name: 'ушиб плеча', day: S().clock.day });
    } else {
      const links = DATA.places[S().place].links;
      S().place = links[0];
      res.facts.push({ t: 'note', text: 'Вы бежите, не разбирая дороги, и сворачиваете в первый проход.' });
      res.facts.push({ t: 'arrive', text: DATA.places[S().place].name });
    }
  }

  function doFight(res) {
    const score = S().hero.skills.combat + S().hero.skills.strength / 2 - conditionPenalty();
    res.tier = tierOf(score, 4);
    if (res.tier === 'ok') {
      res.facts.push({ t: 'note', text: 'Вы бьёте первым, в живот, и человек с палкой сгибается. Толпа отшатывается.' });
      S().hero.repute.wharf = clamp(S().hero.repute.wharf + 5, -50, 100);
    } else {
      S().hero.needs.health = clamp(S().hero.needs.health - 14, 0, 100);
      S().hero.wounds.push({ name: 'ссадина на скуле', day: S().clock.day });
      res.facts.push({ t: 'note', text: 'Он бьёт коротко и точно. Палка приходит по скуле, перед глазами белеет.' });
      S().hero.needs.mood = clamp(S().hero.needs.mood - 8, 0, 100);
    }
  }

  function doHide(res) {
    const score = S().hero.skills.stealth - conditionPenalty();
    res.tier = tierOf(score, 2);
    res.facts.push({ t: 'note', text: res.tier === 'fail' ? 'Вы садитесь за штабель и понимаете, что вас видно с настила целиком.' : 'Вы садитесь в тень между тюками и ждёте. Шаги проходят мимо.' });
  }

  function doManage(text, res) {
    if (typeof MODES === 'undefined') { res.facts.push({ t: 'note', text: 'Пока нечем управлять.' }); return; }
    MODES.manage(text, res);
  }

  function doGovern(text, res) {
    if (typeof MODES === 'undefined') { res.facts.push({ t: 'note', text: 'Пока нечем править.' }); return; }
    MODES.govern(text, res);
  }

  const WORLD_EVENTS = [
    'Мимо проходят двое с корзиной, говорят о ценах и не смотрят на вас.',
    'Свет становится выше, тень уходит, и ветер делается холоднее.',
    'Кто-то за спиной смеётся коротко и замолкает.',
    'Собака обнюхивает ваши кроссовки и отходит.',
    'Где-то за стеной падает доска, и все на миг поднимают головы.',
    'По настилу катят бочку; её гул отдаётся в зубах.',
    'Двое спорят у стены, и один уходит, не договорив.',
    'Сверху сыплется пыль: по перекрытию идут.',
    'Ребёнок пробегает мимо и останавливается, разглядывая вашу обувь.',
    'Колокол бьёт один раз, и работа на миг замирает.'
  ];

  function doAmbient(res) {
    const st = S();
    st.turn = (st.turn || 0) + 1;
    const key = st.turn * 7 + hash(st.place) + st.clock.day * 3 + st.clock.hour;
    res.facts.push({ t: 'world', text: pick(WORLD_EVENTS, key) });
  }

  // Визуальная дельта: что в кадре действительно изменилось.
  function visualOf(res, text, before) {
    const v = {
      needs_frame: false,
      location_changed: S().place !== before.place,
      hero_pose_changed: false,
      objects_changed: false,
      npc_changed: false,
      visual_action_en: '',
      visual_action_ru: ''
    };
    const intent = res.intent;
    if (/(телефон|смартфон|экран|заряд)/.test(text)) {
      v.hero_pose_changed = true;
      v.visual_action_en = 'the hero holds a modern smartphone, its screen lighting his face';
      v.visual_action_ru = 'смотрит на телефон';
    } else if (intent === 'think') {
      v.visual_action_en = 'the hero stands still, lost in thought';
      v.visual_action_ru = 'задумался';
    } else if (intent === 'look') {
      v.visual_action_en = 'the hero looks around';
      v.visual_action_ru = 'осматривается';
    } else if (intent === 'talk' || intent === 'react') {
      v.npc_changed = !!(res.talkChanged || res.npcChanged);
      v.visual_action_en = 'the hero talks with a local person, the other one reacting';
      v.visual_action_ru = 'разговор';
    } else if (intent === 'move') {
      v.visual_action_en = 'the hero walks into new surroundings';
      v.visual_action_ru = 'идёт';
    } else if (intent === 'work' || intent === 'craft') {
      v.objects_changed = true;
      v.visual_action_en = 'the hero works with his hands, goods in motion';
      v.visual_action_ru = 'работает';
    } else if (intent === 'eat') {
      v.objects_changed = true;
      v.visual_action_en = 'the hero eats and drinks';
      v.visual_action_ru = 'ест';
    } else if (intent === 'buy' || intent === 'sell' || intent === 'take' || intent === 'offer') {
      v.objects_changed = true;
      v.visual_action_en = 'the hero hands over goods, coins and cloth close up';
      v.visual_action_ru = 'товар в руках';
    } else if (intent === 'rest') {
      v.hero_pose_changed = true;
      v.visual_action_en = 'the hero lies down to rest';
      v.visual_action_ru = 'отдыхает';
    } else if (intent === 'fight' || intent === 'flee' || intent === 'hide') {
      v.hero_pose_changed = true;
      v.visual_action_en = 'the hero in sudden motion, tension in the scene';
      v.visual_action_ru = 'резкое движение';
    } else {
      v.visual_action_en = 'the hero in the middle of the scene';
      v.visual_action_ru = 'в сцене';
    }
    v.needs_frame = !!(v.location_changed || v.hero_pose_changed || v.objects_changed || v.npc_changed);
    return v;
  }

  // Вопрос, ругань, крик — это тоже поступок: человек говорит вслух и его слышат.
  function doReact(res) {
    res.tier = 'partial';
    const here = npcsHere();
    const vol = res.volume || 'normal';
    if (here.length) {
      const npc = here[0];
      if (vol === 'loud') {
        res.facts.push({ t: 'note', text: 'Слова выходят громче, чем вы собирались. Слышно далеко.' });
        res.facts.push({ t: 'note', text: safeName(npc) + ' оборачивается и говорит коротко, зло.' });
        npc.attitude = clamp(npc.attitude - 2, -100, 100);
        res.npcChanged = true;
      } else if (vol === 'quiet') {
        res.facts.push({ t: 'note', text: 'Вы говорите почти шёпотом — слов не разобрать.' });
        res.facts.push({ t: 'note', text: safeName(npc) + ' не оборачивается.' });
      } else {
        res.facts.push({ t: 'note', text: 'Слова слышны вблизи.' });
        res.facts.push({ t: 'note', text: safeName(npc) + ' поднимает голову и отвечает односложно.' });
      }
      if (!npc.met) { npc.met = true; res.talkChanged = true; }
    } else {
      res.facts.push({ t: 'note', text: 'Слово уходит в воздух и не возвращается.' });
    }
  }

  function postCheck(res) {
    const st = S();
    if (st.hero.needs.health <= 0) {
      st.dead = true;
      res.facts.push({ t: 'danger', text: 'Сознание уходит. Это конец записи.' });
    }
    if (st.hero.needs.hunger <= 5) res.facts.push({ t: 'warn', text: 'Голод становится мыслью, которая вытесняет все остальные.' });
    if (st.hero.needs.thirst <= 5) res.facts.push({ t: 'warn', text: 'Во рту сухо так, что язык липнет к нёбу.' });
  }

  function clockLabel() {
    const c = S().clock;
    return 'день ' + c.day + ', ' + String(c.hour).padStart(2, '0') + ':' + String(c.minute).padStart(2, '0');
  }

  function modeLabel() { return MODE_LABEL[mode()]; }

  return {
    act, tick, mode, modeLabel, clockLabel, place, npcsHere, findNpc,
    timeOfDay, need, conditionPenalty, hash, pick, clamp, mentions, classify, safeName
  };
})();
