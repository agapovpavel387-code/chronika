/* ============================================================
   00. ЯЗЫК (I18N) — английский основной, русский вторичный.
   Модуль грузится первым: build.py сортирует src/js/*.js.
   Контракт: docs/I18N.md.

   - I18N.t(key, vars) — строка по ключу, {var} подстановка;
   - I18N.add({en:{...}, ru:{...}}) — словарь своего модуля;
   - I18N.plural(n, key) — формы через «|» (ru: one|few|many, en: one|many);
   - I18N.setLang / I18N.lang / I18N.onChange — переключение и подписка;
   - I18N.applyDom(root) — data-i18n / -ph / -title / -aria / -content в разметке;
   - I18N.syncLangButton(root) — подпись #btnLang: язык, на который переключит.
   Без DOM и localStorage модуль тоже работает (node-тесты).
   ============================================================ */
const I18N = (() => {
  const KEY = 'chronika.lang.v1';
  const LANGS = ['en', 'ru'];
  const DEFAULT = 'en';
  const dicts = { en: {}, ru: {} };
  const listeners = [];
  let lang = DEFAULT;

  function store() {
    try {
      return (typeof localStorage !== 'undefined' && localStorage) ? localStorage : null;
    } catch (e) { return null; }
  }

  function detect() {
    const ls = store();
    let saved = null;
    try { saved = ls && ls.getItem(KEY); } catch (e) { saved = null; }
    return LANGS.indexOf(saved) >= 0 ? saved : DEFAULT;
  }

  function add(dict) {
    if (!dict) return;
    LANGS.forEach(l => {
      const part = dict[l];
      if (!part) return;
      Object.keys(part).forEach(k => { dicts[l][k] = part[k]; });
    });
  }

  function t(key, vars) {
    let s = dicts[lang] && dicts[lang][key];
    if (s == null) s = dicts[DEFAULT][key];
    if (s == null) s = key;
    if (vars) {
      Object.keys(vars).forEach(k => { s = String(s).split('{' + k + '}').join(String(vars[k])); });
    }
    return s;
  }

  function has(key) {
    return (dicts[lang] && dicts[lang][key] != null) || (dicts[DEFAULT][key] != null);
  }

  /* «1 день» / «2 дня» / «5 дней»; в словаре одна строка через «|». */
  function plural(n, key, vars) {
    const raw = t(key);
    const forms = String(raw).split('|');
    const last = forms[forms.length - 1] || '';
    const num = Number(n) || 0;
    if (lang === 'ru') {
      const n10 = Math.abs(num) % 10;
      const n100 = Math.abs(num) % 100;
      let out;
      if (n10 === 1 && n100 !== 11) out = forms[0] || last;
      else if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) out = forms[1] || last;
      else out = forms[2] || last;
      return vars ? t_subst(out, vars) : out;
    }
    const out = Math.abs(num) === 1 ? (forms[0] || last) : (last || forms[0] || '');
    return vars ? t_subst(out, vars) : out;
  }

  function t_subst(s, vars) {
    let out = String(s);
    if (!vars) return out;
    Object.keys(vars).forEach(k => { out = out.split('{' + k + '}').join(String(vars[k])); });
    return out;
  }

  /* Кнопка #btnLang показывает язык, на который переключит (EN-режим → «RU»). */
  function syncLangButton(root) {
    if (!root || typeof root.querySelector !== 'function') return false;
    let btn = null;
    try { btn = root.querySelector('#btnLang'); } catch (e) { btn = null; }
    if (!btn) return false;
    const next = lang === 'en' ? 'ru' : 'en';
    try {
      btn.textContent = next.toUpperCase();
      btn.setAttribute('data-lang-next', next);
      btn.setAttribute('data-lang-current', lang);
    } catch (e) { return false; }
    return true;
  }

  function applyDom(root) {
    if (typeof document === 'undefined') return 0;
    root = root || document;
    if (!root || typeof root.querySelectorAll !== 'function') return 0;
    let count = 0;
    root.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const value = t(key);
      if (el.hasAttribute('data-i18n-html')) el.innerHTML = value;
      else el.textContent = value;
      count++;
    });
    root.querySelectorAll('[data-i18n-ph]').forEach(el => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
      count++;
    });
    root.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
      count++;
    });
    root.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
      count++;
    });
    // content="…" у <meta name="description"> (иначе описание остаётся на en).
    root.querySelectorAll('[data-i18n-content]').forEach(el => {
      el.setAttribute('content', t(el.getAttribute('data-i18n-content')));
      count++;
    });
    if (root === document) syncLangButton(root);
    try {
      if (document.documentElement && document.documentElement.setAttribute) {
        document.documentElement.setAttribute('lang', lang);
      }
    } catch (e) { /* documentElement может отсутствовать в тестах */ }
    return count;
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return () => {
      const i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  function emit() {
    listeners.slice().forEach(fn => { try { fn(lang); } catch (e) { /* подписчик не должен ломать язык */ } });
    if (typeof document !== 'undefined' && document.dispatchEvent && typeof CustomEvent === 'function') {
      try { document.dispatchEvent(new CustomEvent('chronika:lang', { detail: { lang: lang } })); } catch (e) { /* старый браузер */ }
    }
  }

  function setLang(next) {
    if (LANGS.indexOf(next) < 0) return false;
    if (next === lang) return true;
    lang = next;
    const ls = store();
    try { if (ls) ls.setItem(KEY, lang); } catch (e) { /* приватный режим */ }
    applyDom();
    emit();
    return true;
  }

  /* 'en' → 'English', 'ru' → 'Русский' — для переключателя. */
  function langName(code) {
    return code === 'ru' ? 'Русский' : 'English';
  }

  lang = detect();

  return {
    t, has, add, plural, applyDom, syncLangButton, onChange, setLang,
    lang: () => lang, langName, langs: () => LANGS.slice(),
    defaultLang: () => DEFAULT, storageKey: KEY,
    get dict() { return dicts; }
  };
})();

/* ------------------------------------------------------------
   Словарь статической разметки (index.tpl.html).
   Динамические подписи регистрируют модули UI/движка/данных;
   здесь только то, что стоит в шаблоне и переводится applyDom.
   RU-значения совпадают с исходным текстом игры (регресс-режим).
   ------------------------------------------------------------ */
I18N.add({
  en: {
    'ui.doc.title': 'Chronika — a record of someone else\'s life',
    'ui.doc.desc': 'One-file historical survival RPG: a deterministic engine runs a living town of 600 people with its market, mill and bakery, and Pollinations narrates each turn. RU/EN, offline.',
    'ui.skip': 'Skip to the action input',
    'ui.brand': 'Chronika',
    'ui.tagline': 'a record of someone else\'s life',
    'ui.nav.scenario': 'Scenario',
    'ui.nav.memory': 'Memory',
    'ui.nav.settings': 'Settings',
    'ui.lang.switch': 'Switch language',
    'ui.aria.hero': 'Hero status',
    'ui.aria.panel': 'Scale controls',
    'ui.aria.chronicle': 'Chronika of events',
    'ui.aria.chips': 'Action suggestions',
    'ui.card.body': 'Health',
    'ui.card.inv': 'Inventory',
    'ui.card.know': 'Know',
    'ui.map.title': 'The town',
    'ui.map.here': 'you are here',
    'ui.map.hint': 'Click a point or a street: a step takes twenty-five minutes.',
    'ui.map.aria': 'Streets and places of the town',
    'ui.pulse.title': 'Town pulse',
    'ui.money.label': 'Purse',
    'ui.money.unit': 'deniers',
    'ui.action.label': 'What you do',
    'ui.action.ph': 'What do you do?',
    'ui.btn.write': 'Write',
    'ui.btn.close': 'Close',
    'ui.btn.later': 'Later',
    'ui.modal.settings': 'Settings',
    'ui.scenario.title': 'Scenario'
  },
  ru: {
    'ui.doc.title': 'Хроника — запись чужой жизни',
    'ui.doc.desc': 'Историческая RPG выживания в одном файле: детерминированный движок ведёт живой город на 600 человек с рынком, мельницей и пекарней, а Pollinations описывает каждый ход. RU/EN, офлайн.',
    'ui.skip': 'Перейти к вводу действия',
    'ui.brand': 'Хроника',
    'ui.tagline': 'запись чужой жизни',
    'ui.nav.scenario': 'Сценарий',
    'ui.nav.memory': 'Память мира',
    'ui.nav.settings': 'Настройки',
    'ui.lang.switch': 'Сменить язык',
    'ui.aria.hero': 'Состояние героя',
    'ui.aria.panel': 'Пульт масштаба',
    'ui.aria.chronicle': 'Хроника событий',
    'ui.aria.chips': 'Подсказки действий',
    'ui.card.body': 'Тело',
    'ui.card.inv': 'При себе',
    'ui.card.know': 'Что вы знаете',
    'ui.map.title': 'Город',
    'ui.map.here': 'вы здесь',
    'ui.map.hint': 'Клик по точке или улице — шаг занимает двадцать пять минут.',
    'ui.map.aria': 'Улицы и места города',
    'ui.pulse.title': 'Пульс города',
    'ui.money.label': 'Кошель',
    'ui.money.unit': 'денье',
    'ui.action.label': 'Что вы делаете',
    'ui.action.ph': 'Что вы делаете?',
    'ui.btn.write': 'Записать',
    'ui.btn.close': 'Закрыть',
    'ui.btn.later': 'Позже',
    'ui.modal.settings': 'Настройки',
    'ui.scenario.title': 'Сценарий'
  }
});

/* В браузере сразу применяем сохранённый язык к готовой разметке:
   скрипт стоит в конце body, поэтому все элементы уже на месте.
   В node (без body) тихо пропускаем — тестам DOM не нужен. */
try {
  if (typeof document !== 'undefined' && document.body && typeof document.querySelectorAll === 'function') {
    I18N.applyDom();
  }
} catch (e) { /* разметки ещё нет — применит UI при загрузке */ }
