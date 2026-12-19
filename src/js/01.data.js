/* ============================================================
   01. ДАННЫЕ МИРА — речной суконный город, конец XIV века.
   Сеттинг меняется здесь, движок от него не зависит.
   Все цены — в денье. Время — в минутах.

   Мир скрыт: герой не знает ни эпохи, ни города, ни страны.
   Рассказчик тоже не должен их называть — это ловит MEMO.verify.

   ДВУЯЗЫЧНЫЙ КАНОН (docs/I18N.md §3):
   - общая часть (id, tags, links, danger, цены, зарплаты, attitude,
     числа рецептов и земли) живёт в BASE и не переводится;
   - тексты — в DATA._ru / DATA._en одинаковой структуры
     (title, subtitle, start.conditions, intro[], places{name,short,desc,work.name},
      npcs{name,role,desc,knows[],wants[]}, news[], landmarks{}, recipes{name,note},
      realmTemplate.provinces[].name);
   - DATA.lang / DATA.setLang(lang) собирают привычные таблицы
     DATA.title/subtitle/start/intro/places/npcs/news/landmarks/recipes/realmTemplate
     на выбранном языке; при загрузке берётся I18N.lang() (дефолт en),
     смена языка интерфейса подхватывается через I18N.onChange;
   - DATA.defaultWorld(lang) — снапшот канона на языке lang (поле lang в мире);
   - DATA.applyWorld(world) уважает world.lang (по умолчанию en);
   - DATA.worldSnapshot() сохраняет lang;
   - DATA.checkWorld — прежние правила §3 + запрет эпохи на английском.

   Форма данных для движка не меняется: name/role/work.name/conditions — строки.
   ============================================================ */
const DATA = (() => {
  /* Пак — единственный источник канона. Загружается build.py до модулей
     (src/packs/*.json), поэтому движок не знает ни одного сеттингового имени. */
  if (typeof PACKS === 'undefined' || !PACKS) {
    throw new Error('content packs are not loaded: build.py must inline src/packs/*.json');
  }
  const PACK = PACKS['cloth-town'] ||
    (Object.keys(PACKS).length === 1 ? PACKS[Object.keys(PACKS)[0]] : null);
  if (!PACK) throw new Error("content pack 'cloth-town' is not loaded");
  const VERSION = PACK.version;
  const CANON_WV = PACK.canon;
  const LANGS = PACK.lang.supported.slice();
  const DEFAULT_LANG = PACK.lang.default;

  /* ============================================================
     СОДЕРЖИМОЕ ПАКА — только данные; поведение ниже остаётся в ядре.
     ============================================================ */
  const BASE = PACK.content;
  const RU = PACK.texts.ru;
  const EN = PACK.texts.en;
  const TEXTS = { ru: RU, en: EN };

  /* ============================================================
     Вспомогательное
     ============================================================ */
  function deepFreeze(o) {
    if (!o || typeof o !== 'object') return o;
    Object.keys(o).forEach(k => deepFreeze(o[k]));
    return Object.freeze(o);
  }
  // Канонические источники замораживаем: язык и рабочие таблицы собираются
  // копиями, поэтому случайная правка DATA не портит канон.
  deepFreeze(BASE);
  deepFreeze(TEXTS);

  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const isStr = v => typeof v === 'string';
  const isNum = v => typeof v === 'number' && isFinite(v);
  const ID_RE = /^[a-z0-9-]{2,20}$/;
  const isId = v => isStr(v) && ID_RE.test(v);
  const textLen = s => String(s == null ? '' : s).trim().length;
  const clone = v => JSON.parse(JSON.stringify(v));

  function normLang(lang) {
    return LANGS.indexOf(lang) >= 0 ? lang : DEFAULT_LANG;
  }
  function textsFor(lang) {
    return lang === 'ru' ? RU : EN;
  }
  function uiLang() {
    try {
      if (typeof I18N !== 'undefined' && I18N && typeof I18N.lang === 'function') return normLang(I18N.lang());
    } catch (e) { /* нет ядра — остаёмся на текущем */ }
    return null;
  }

  /* ============================================================
     Запрет эпохи (§3): русские корни как раньше + английский список.
     Семантика как у сервера (tools/scenario.py, validate_world):
      - русские корни ловятся от НАЧАЛА слова (иначе «человек» внутри «век» и
        «приметы» внутри «рим» дают ложные срабатывания);
      - EN-слова (century/medieval/Middle Ages/Flanders/Flemish/Ghent/Bruges) —
        целыми словами;
      - XIV/XV — отдельными латинскими токенами;
      - четырёхзначный год не год, если сразу за ним «день…» («1200 денье»).
     ============================================================ */
  const AGE_ROOT_RE = /(?:^|[^а-яёa-z])(?:век|эпох|античн|средневек|столети|рим|фландр|фламанд|гент|брюгге|графств|герцогств)/i;
  const AGE_EN_RE = /(?:^|[^a-z])(?:centur(?:y|ies)|medieval|flanders|flemish|ghent|bruges)(?![a-z])|(?:^|[^a-z])middle\s+ages(?![a-z])/i;
  const AGE_LATIN_RE = /(?:^|[^a-z])(?:xiv|xv)(?![a-z])/i;
  const AGE_YEAR_RE = /\b1[0-9]{3}\b/g;

  // Год — любой 1[0-9]{3}, кроме пары «число + день…» (как на сервере).
  function yearHit(t) {
    AGE_YEAR_RE.lastIndex = 0;
    let m;
    while ((m = AGE_YEAR_RE.exec(t))) {
      const tail = t.slice(m.index + m[0].length, m.index + m[0].length + 8).toLowerCase();
      if (!tail.startsWith(' день')) return true;
    }
    return false;
  }

  function ageHit(value) {
    const t = String(value == null ? '' : value);
    return AGE_ROOT_RE.test(t) || AGE_EN_RE.test(t) || AGE_LATIN_RE.test(t) || yearHit(t);
  }

  /* ============================================================
     Сборка языковых таблиц: общая часть + тексты выбранного языка.
     ============================================================ */
  function buildStart(lang) {
    const t = textsFor(lang);
    const s = BASE.start;
    return {
      place: s.place,
      day: s.day,
      hour: s.hour,
      minute: s.minute,
      abs: clone(s.abs),
      money: s.money,
      conditions: t.start.conditions.slice(),
      inv: s.inv == null ? null : clone(s.inv)
    };
  }

  function buildPlaces(lang) {
    const t = textsFor(lang);
    const out = {};
    Object.keys(BASE.places).forEach(id => {
      const b = BASE.places[id];
      const x = t.places[id];
      const p = { name: x.name, short: x.short, desc: x.desc };
      p.tags = b.tags.slice();
      p.links = b.links.slice();
      p.danger = b.danger;
      if (b.work) p.work = { pay: b.work.pay, name: x.work ? x.work.name : undefined };
      if (b.prices) p.prices = Object.assign({}, b.prices);
      p.npcs = b.npcs.slice();
      out[id] = p;
    });
    return out;
  }

  function buildNpcs(lang) {
    const t = textsFor(lang);
    const out = {};
    Object.keys(BASE.npcs).forEach(id => {
      const b = BASE.npcs[id];
      const x = t.npcs[id];
      out[id] = {
        name: x.name,
        role: x.role,
        desc: x.desc,
        attitude: b.attitude,
        knows: x.knows.slice(),
        wants: x.wants.slice(),
        place: b.place
      };
    });
    return out;
  }

  function buildRecipes(lang) {
    const t = textsFor(lang);
    const out = {};
    Object.keys(BASE.recipes).forEach(id => {
      const b = BASE.recipes[id];
      const x = t.recipes[id];
      out[id] = {
        name: x.name,
        inputs: clone(b.inputs),
        hours: b.hours,
        out: clone(b.out),
        skill: b.skill,
        need: b.need,
        note: x.note
      };
    });
    return out;
  }

  function buildRealmTemplate(lang) {
    const t = textsFor(lang);
    const names = {};
    t.realmTemplate.provinces.forEach(p => { names[p.id] = p.name; });
    const b = BASE.realmTemplate;
    return {
      treasury: b.treasury,
      legitimacy: b.legitimacy,
      unrest: b.unrest,
      taxRate: b.taxRate,
      army: b.army,
      provinces: b.provinces.map(bp => ({
        id: bp.id,
        name: names[bp.id],
        pop: bp.pop,
        grain: bp.grain,
        unrest: bp.unrest,
        garrison: bp.garrison,
        roads: bp.roads
      }))
    };
  }

  function buildAll(lang) {
    const t = textsFor(lang);
    return {
      title: t.title,
      subtitle: t.subtitle,
      start: buildStart(lang),
      intro: t.intro.slice(),
      places: buildPlaces(lang),
      npcs: buildNpcs(lang),
      prices: clone(BASE.prices),
      news: t.news.slice(),
      landmarks: clone(t.landmarks),
      recipes: buildRecipes(lang),
      realmTemplate: buildRealmTemplate(lang)
    };
  }

  /* ============================================================
     Сам DATA и переключение языка
     ============================================================ */
  const api = {
    version: VERSION,
    worldVersion: CANON_WV,
    lang: DEFAULT_LANG,
    title: '',
    subtitle: '',
    start: null,
    intro: [],
    places: {},
    npcs: {},
    prices: {},
    recipes: {},
    realmTemplate: {},
    news: [],
    landmarks: {},
    _ru: RU,
    _en: EN
  };

  // true — в DATA лежит канон (его и переводим при смене языка);
  // false — применён сгенерированный мир: он остаётся на языке генерации.
  let canonActive = true;

  function applyCanon(lang) {
    const all = buildAll(lang);
    api.lang = lang;
    api.title = all.title;
    api.subtitle = all.subtitle;
    api.start = all.start;
    api.intro = all.intro;
    api.places = all.places;
    api.npcs = all.npcs;
    api.prices = all.prices;
    api.news = all.news;
    api.landmarks = all.landmarks;
    api.recipes = all.recipes;
    api.realmTemplate = all.realmTemplate;
    api.worldVersion = CANON_WV;
  }

  /* Переключить язык канона. Неизвестный код игнорируется. Сгенерированный мир
     (applyWorld) не переводим — он остаётся на языке генерации (docs/I18N.md §1),
     меняется только DATA.lang. */
  function setLang(next) {
    if (LANGS.indexOf(next) < 0) return api.lang;
    if (canonActive && next !== api.lang) applyCanon(next);
    api.lang = next;
    return api.lang;
  }

  /* ============================================================
     МИРЫ СЦЕНАРИЯ (docs/SCENARIO.md §3, §4)
     ============================================================ */
  function isPresetWorld(world) {
    return world.scenario == null && world.wv === CANON_WV;
  }

  function limitsFor(world) {
    if (isPresetWorld(world)) {
      return { placesMin: 6, placesMax: 16, npcMin: 6, npcMax: 20, linksMin: 1, linksMax: 8, introMax: 8, newsMin: 6, newsMax: 12 };
    }
    return { placesMin: 6, placesMax: 10, npcMin: 6, npcMax: 12, linksMin: 2, linksMax: 4, introMax: 4, newsMin: 8, newsMax: 12 };
  }

  /* defaultWorld(lang) — канон на языке lang (по умолчанию — язык интерфейса).
     Снапшот всегда собирается из замороженных источников, чем бы ни был занят DATA. */
  function defaultWorld(lang) {
    const l = normLang(lang == null ? (uiLang() || api.lang) : lang);
    const all = buildAll(l);
    return {
      v: 1,
      wv: CANON_WV,
      title: all.title,
      lang: l,
      scenario: null,
      data: {
        start: all.start,
        intro: all.intro,
        places: all.places,
        npcs: all.npcs,
        prices: all.prices,
        news: all.news,
        landmarks: all.landmarks,
        recipes: all.recipes,
        realmTemplate: all.realmTemplate
      }
    };
  }

  /* ---------- валидатор §3 ---------- */
  function checkWorld(world) {
    const issues = [];
    if (!isObj(world)) return { ok: false, issues: ['мир — не объект'] };
    if (world.v !== 1) issues.push('версия мира не 1: ' + world.v);
    if (!isStr(world.wv) || !textLen(world.wv)) issues.push('нет wv');
    if (!isStr(world.title)) issues.push('title: нужно строкой 1..80');
    else if (textLen(world.title) < 1 || textLen(world.title) > 80) issues.push('title: длина не 1..80');
    else if (ageHit(world.title)) issues.push('title: названа эпоха/дата');
    if (!isObj(world.data)) return { ok: false, issues: issues.concat('нет data') };
    // scenario проверяем по типу, если он есть; отсутствие допустимо, чтобы
    // worldSnapshot() (§4: scenario:null) можно было применить/сохранить обратно.
    if (world.scenario != null && !isObj(world.scenario)) issues.push('scenario — не объект');
    const d = world.data;
    const lim = limitsFor(world);

    /* --- старт --- */
    const start = d.start;
    if (!isObj(start)) issues.push('нет data.start');
    else {
      if (!isStr(start.place) || !textLen(start.place)) issues.push('start.place не задан');
      else if (!isObj(d.places) || !d.places[start.place]) issues.push('start.place: места «' + start.place + '» нет');
      if (!isNum(start.day) || Math.floor(start.day) !== start.day || start.day < 1 || start.day > 3) issues.push('start.day: нужно целое 1..3');
      if (!isNum(start.hour) || start.hour < 0 || start.hour > 23 || Math.floor(start.hour) !== start.hour) issues.push('start.hour вне 0..23');
      if (!isNum(start.minute) || start.minute < 0 || start.minute > 59 || Math.floor(start.minute) !== start.minute) issues.push('start.minute вне 0..59');
      if (!isNum(start.money) || Math.floor(start.money) !== start.money || start.money < 0 || start.money > 200) issues.push('start.money: нужно целое 0..200');
      if (!Array.isArray(start.conditions)) issues.push('start.conditions — не список');
      else {
        if (start.conditions.length > 3) issues.push('start.conditions больше 3');
        start.conditions.forEach((c, i) => { if (!isStr(c)) issues.push('start.conditions[' + i + '] — не строка'); });
      }
      if (start.inv != null) {
        if (!Array.isArray(start.inv)) issues.push('start.inv — не null и не список');
        else {
          if (start.inv.length < 1 || start.inv.length > 4) issues.push('start.inv: предметов не 1..4');
          start.inv.forEach((it, i) => {
            if (!isObj(it)) { issues.push('start.inv[' + i + '] — не объект'); return; }
            if (!isStr(it.id) || !textLen(it.id)) issues.push('start.inv[' + i + ']: нет id');
            if (!isStr(it.name) || !textLen(it.name)) issues.push('start.inv[' + i + ']: нет name');
            if (!isNum(it.qty)) issues.push('start.inv[' + i + ']: qty — не число');
            if (it.note != null && !isStr(it.note)) issues.push('start.inv[' + i + ']: note — не строка');
          });
        }
      }
    }

    /* --- места: структура и id --- */
    const places = isObj(d.places) ? d.places : null;
    const placeIds = places ? Object.keys(places) : [];
    if (!places) issues.push('нет data.places');
    else if (placeIds.length < lim.placesMin || placeIds.length > lim.placesMax) {
      issues.push('мест ' + placeIds.length + ', нужно ' + lim.placesMin + '–' + lim.placesMax);
    }
    const placeNames = {};
    placeIds.forEach(id => {
      const where = 'место ' + id;
      if (!isId(id)) issues.push(where + ': недопустимый id');
      const p = places[id];
      if (!isObj(p)) { issues.push(where + ': не объект'); return; }
      if (!isStr(p.name) || textLen(p.name) < 2 || textLen(p.name) > 40) issues.push(where + '.name: длина не 2..40');
      else {
        const key = p.name.trim().toLowerCase();
        if (placeNames[key]) issues.push(where + '.name: повтор имени «' + p.name + '»');
        placeNames[key] = true;
      }
      if (ageHit(p.name)) issues.push(where + '.name: названа эпоха/дата');
      if (!isStr(p.short) || !textLen(p.short) || textLen(p.short) > 40) issues.push(where + '.short: нет короткого названия (1..40)');
      else if (ageHit(p.short)) issues.push(where + '.short: названа эпоха/дата');
      if (!isStr(p.desc) || !textLen(p.desc)) issues.push(where + '.desc: нет описания');
      else if (textLen(p.desc) > 600) issues.push(where + '.desc: длиннее 600 символов');
      else if (ageHit(p.desc)) issues.push(where + '.desc: названа эпоха/дата');
      if (p.tags != null) {
        if (!Array.isArray(p.tags) || p.tags.some(t => !isStr(t) || !textLen(t))) issues.push(where + '.tags: нужен список непустых строк');
      }
      if (!isNum(p.danger) || Math.floor(p.danger) !== p.danger || p.danger < 0 || p.danger > 5) {
        issues.push(where + '.danger: нужно целое 0..5');
      }
      if (p.work != null) {
        if (!isObj(p.work)) issues.push(where + '.work: не объект и не null');
        else {
          if (!isNum(p.work.pay) || p.work.pay < 0 || p.work.pay > 5000) issues.push(where + '.work.pay вне 0..5000');
          if (!isStr(p.work.name) || textLen(p.work.name) < 1 || textLen(p.work.name) > 80) issues.push(where + '.work.name: длина не 1..80');
        }
      }
      /* place.prices сервер не требует и не проверяет — не бракуем чужой мир
         из-за поля, которого нет в схеме §3 (движок берёт цены из world.prices). */
      if (p.prices != null && !isObj(p.prices)) issues.push(where + '.prices: не объект');
      if (!Array.isArray(p.links)) issues.push(where + '.links: не список');
      else {
        if (p.links.length < lim.linksMin || p.links.length > lim.linksMax) issues.push(where + '.links: ссылок ' + p.links.length + ', нужно ' + lim.linksMin + '–' + lim.linksMax);
        const seen = {};
        p.links.forEach(l => {
          if (!isStr(l) || !places[l]) issues.push(where + '.links: битая ссылка ' + String(l));
          else if (l === id) issues.push(where + '.links: место ссылается на себя');
          else if (seen[l]) issues.push(where + '.links: связь «' + l + '» повторяется');
          if (isStr(l)) seen[l] = true;
        });
      }
      if (p.npcs != null && !Array.isArray(p.npcs)) issues.push(where + '.npcs: не список');
    });

    /* --- люди --- */
    const npcs = isObj(d.npcs) ? d.npcs : null;
    const npcIds = npcs ? Object.keys(npcs) : [];
    if (!npcs) issues.push('нет data.npcs');
    else if (npcIds.length < lim.npcMin || npcIds.length > lim.npcMax) {
      issues.push('людей ' + npcIds.length + ', нужно ' + lim.npcMin + '–' + lim.npcMax);
    }
    const npcNames = {};
    npcIds.forEach(id => {
      const where = 'человек ' + id;
      if (!isId(id)) issues.push(where + ': недопустимый id');
      const n = npcs[id];
      if (!isObj(n)) { issues.push(where + ': не объект'); return; }
      if (!isStr(n.name) || textLen(n.name) < 2 || textLen(n.name) > 30) issues.push(where + '.name: длина не 2..30');
      else {
        const key = n.name.trim().toLowerCase();
        if (npcNames[key]) issues.push(where + '.name: повтор имени «' + n.name + '»');
        npcNames[key] = true;
      }
      ['name', 'role', 'desc'].forEach(k => {
        if (!isStr(n[k]) || !textLen(n[k])) issues.push(where + '.' + k + ': нет значения');
        else if ((k === 'role' && textLen(n[k]) > 60) || (k === 'desc' && textLen(n[k]) > 400)) {
          issues.push(where + '.' + k + ': длиннее ' + (k === 'role' ? 60 : 400) + ' символов');
        } else if (ageHit(n[k])) issues.push(where + '.' + k + ': названа эпоха/дата');
      });
      if (!isStr(n.place) || !places || !places[n.place]) issues.push(where + '.place: место не существует');
      if (!isNum(n.attitude) || Math.floor(n.attitude) !== n.attitude || n.attitude < -20 || n.attitude > 20) issues.push(where + '.attitude: нужно целое −20..20');
      ['knows', 'wants'].forEach(k => {
        if (!Array.isArray(n[k]) || n[k].length < 1 || n[k].length > 5) issues.push(where + '.' + k + ': нужно 1–5 строк');
        else n[k].forEach((s, i) => { if (!isStr(s) || !textLen(s)) issues.push(where + '.' + k + '[' + i + ']: пустая строка'); });
      });
    });

    /* --- ссылки место → люди --- */
    placeIds.forEach(id => {
      const p = places[id];
      if (!isObj(p) || !Array.isArray(p.npcs)) return;
      p.npcs.forEach(nid => { if (!npcs || !npcs[nid]) issues.push('место ' + id + '.npcs: неизвестный человек ' + String(nid)); });
    });

    /* --- связность от start.place (ссылки — проходы, идём по направлению) --- */
    if (places && isObj(start) && places[start.place]) {
      const seen = { [start.place]: true };
      const queue = [start.place];
      while (queue.length) {
        const cur = queue.shift();
        const p = places[cur];
        if (!isObj(p) || !Array.isArray(p.links)) continue;
        p.links.forEach(l => {
          if (isStr(l) && places[l] && !seen[l]) { seen[l] = true; queue.push(l); }
        });
      }
      const lost = placeIds.filter(id => !seen[id]);
      if (lost.length) issues.push('от start.place не добраться: ' + lost.join(', '));
    }

    /* --- интро, новости, ориентиры --- */
    const intro = d.intro;
    if (!Array.isArray(intro)) issues.push('intro — не список');
    else {
      if (intro.length < 2 || intro.length > lim.introMax) issues.push('intro: абзацев ' + intro.length + ', нужно 2–' + lim.introMax);
      intro.forEach((s, i) => {
        if (!isStr(s) || !textLen(s)) issues.push('intro[' + i + ']: пустой абзац');
        else if (textLen(s) > 1200) issues.push('intro[' + i + ']: длиннее 1200 символов');
        else if (ageHit(s)) issues.push('intro[' + i + ']: названа эпоха/дата');
      });
    }

    const news = d.news;
    if (!Array.isArray(news)) issues.push('news — не список');
    else {
      if (news.length < lim.newsMin || news.length > lim.newsMax) issues.push('news: строк ' + news.length + ', нужно ' + lim.newsMin + '–' + lim.newsMax);
      news.forEach((s, i) => {
        if (!isStr(s)) { issues.push('news[' + i + ']: не строка'); return; }
        const n = textLen(s);
        if (n < 10 || n > 240) issues.push('news[' + i + ']: длина не 10..240');
        else if (ageHit(s)) issues.push('news[' + i + ']: названа эпоха/дата');
      });
    }

    const landmarks = d.landmarks;
    if (!isObj(landmarks)) issues.push('landmarks — не объект');
    else if (places) {
      placeIds.forEach(id => {
        const arr = landmarks[id];
        if (!Array.isArray(arr)) { issues.push('landmarks.' + id + ': нет списка'); return; }
        if (arr.length < 2 || arr.length > 3) issues.push('landmarks.' + id + ': строк ' + arr.length + ', нужно 2–3');
        arr.forEach((s, i) => {
          if (!isStr(s) || !textLen(s)) issues.push('landmarks.' + id + '[' + i + ']: пустая строка');
          else if (textLen(s) > 200) issues.push('landmarks.' + id + '[' + i + ']: длиннее 200 символов');
          else if (ageHit(s)) issues.push('landmarks.' + id + '[' + i + ']: названа эпоха/дата');
        });
      });
      Object.keys(landmarks).forEach(pid => {
        if (!places[pid]) issues.push('landmarks.' + pid + ': такого места нет');
      });
    }

    /* --- цены --- */
    const PRICE_KEYS = ['bread', 'stew', 'ale', 'cheese', 'salt', 'fish', 'grain',
      'wool', 'cloth', 'lodging', 'entry', 'cloak', 'shoes', 'cord', 'flour', 'fuel'];
    if (!isObj(d.prices)) issues.push('prices — не объект');
    else PRICE_KEYS.forEach(k => {
      const v = d.prices[k];
      if (!isNum(v) || v < 1 || v > 5000) issues.push('prices.' + k + ': нет числа 1..5000');
    });

    /* recipes/realmTemplate сервер не требует: если их нет — остаются прежние,
       если есть неверного типа — просто не применяем (§4). */

    return { ok: issues.length === 0, issues };
  }

  /* ---------- нормализация того, что применяем (движок не должен падать) ---------- */
  function normalizeStart(s) {
    const out = {
      place: s.place,
      day: s.day,
      hour: s.hour,
      minute: s.minute,
      money: isNum(s.money) ? s.money : 0,
      conditions: Array.isArray(s.conditions) ? s.conditions.slice() : [],
      inv: s.inv == null ? null : clone(s.inv)
    };
    if (isObj(s.abs)) out.abs = clone(s.abs);
    return out;
  }

  function normalizePlaces(src, npcs) {
    const out = {};
    Object.keys(src).forEach(id => {
      const p = src[id];
      const c = clone(p);
      if (!Array.isArray(c.tags)) c.tags = [];
      if (!Array.isArray(c.links)) c.links = [];
      if (!Array.isArray(c.npcs)) {
        // Сервер не обязан заполнять place.npcs — собираем из npc.place.
        const table = npcs || {};
        c.npcs = Object.keys(table).filter(nid => table[nid] && table[nid].place === id);
      }
      if (c.work == null) c.work = null; else c.work = clone(c.work);
      if (c.prices == null) c.prices = null; else c.prices = clone(c.prices);
      out[id] = c;
    });
    return out;
  }

  /* ---------- применение мира ---------- */
  // Возвращает {ok, issues}. При ошибке DATA остаётся нетронутым: всё
  // проверяется и копируется до первой записи. Язык берём из world.lang
  // (по умолчанию en): мир остаётся на языке генерации.
  function applyWorld(world) {
    const verdict = checkWorld(world);
    if (!verdict.ok) return { ok: false, issues: verdict.issues.slice() };

    let data;
    try { data = clone(world.data); }
    catch (e) { return { ok: false, issues: ['данные мира не копируются: ' + e.message] }; }

    const next = {
      start: normalizeStart(data.start),
      intro: clone(data.intro),
      places: normalizePlaces(data.places, data.npcs),
      npcs: clone(data.npcs),
      prices: clone(data.prices),
      news: clone(data.news),
      landmarks: clone(data.landmarks)
    };
    if (isObj(data.recipes)) next.recipes = clone(data.recipes);
    if (isObj(data.realmTemplate)) next.realmTemplate = clone(data.realmTemplate);

    Object.keys(next).forEach(k => { api[k] = next[k]; });
    api.worldVersion = String(world.wv);
    api.lang = normLang(world.lang || (data && data.lang) || DEFAULT_LANG);
    canonActive = isPresetWorld(world);
    return { ok: true, issues: [] };
  }

  /* ---------- снимок текущего мира (§4) ---------- */
  function worldSnapshot() {
    return {
      v: 1,
      wv: api.worldVersion,
      title: api.title,
      lang: api.lang,
      scenario: null,
      data: {
        start: clone(api.start),
        intro: clone(api.intro),
        places: clone(api.places),
        npcs: clone(api.npcs),
        prices: clone(api.prices),
        news: clone(api.news),
        landmarks: clone(api.landmarks),
        recipes: clone(api.recipes),
        realmTemplate: clone(api.realmTemplate)
      }
    };
  }

  Object.assign(api, { defaultWorld, checkWorld, applyWorld, worldSnapshot, setLang });

  /* При загрузке применяем язык интерфейса (docs/I18N.md §3); ядро может
     отсутствовать в узких node-тестах — тогда канон собирается на en. */
  const bootLang = normLang(uiLang() || DEFAULT_LANG);
  applyCanon(bootLang);

  /* Смена языка в интерфейсе сразу переводит канон (сгенерированный мир не трогаем). */
  if (typeof I18N !== 'undefined' && I18N && typeof I18N.onChange === 'function') {
    try {
      I18N.onChange(lang => { setLang(lang); });
    } catch (e) { /* подписка не должна ломать данные */ }
  }

  return api;
})();
