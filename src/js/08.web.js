/* ============================================================
   08. ВЕБ-РЕЖИМ (альфа)
   Статическая версия для хостинга: вход через Pollinations BYOP
   (<polli-connect>), запросы к gen.pollinations.ai прямо из браузера,
   сохранение — в localStorage. Локальный сервер и file:// не трогаем.
   ============================================================ */
const HRONIKA_WEB = (() => {
  const loc = (typeof location !== 'undefined' && location) ? location : {};
  const host = loc.hostname || '';
  const port = loc.port || '';
  const proto = loc.protocol || '';
  const localServer = /^(127\.0\.0\.1|localhost|\[::1\])$/.test(host) && port === '8765' && proto === 'http:';
  const active = proto === 'https:' || (proto === 'http:' && !localServer);

  const API = 'https://gen.pollinations.ai';

  const TEXT_MODEL_NAMES = [
    'z-ai/glm-5.3-flash',
    'openai/gpt-5.6-terra',
    'google/gemma-4-31b-it',
    'nvidia/nemotron-3.5-lightning',
    'qwen/qwen4-35b-a3b',
    'qwen/qwen3.7-flash'
  ];
  const TEXT_MODELS = [
    { name: 'z-ai/glm-5.3-flash', prompt: 0.1125, completion: 0.375, paid_only: false },
    { name: 'openai/gpt-5.6-terra', prompt: 1.5, completion: 9.0, paid_only: false },
    { name: 'google/gemma-4-31b-it', prompt: 0.1477, completion: 0.422, paid_only: false },
    { name: 'nvidia/nemotron-3.5-lightning', prompt: 0.045, completion: 0.165, paid_only: false },
    { name: 'qwen/qwen4-35b-a3b', prompt: 0.06, completion: 0.36, paid_only: true },
    { name: 'qwen/qwen3.7-flash', prompt: 0.03, completion: 0.13, paid_only: true }
  ];
  const IMAGE_MODELS = ['openmoss/moss-image', 'black-forest-labs/flux.2-klein-4b', 'tongyi-mai/z-image-turbo'];
  const IMAGE_W = 768, IMAGE_H = 432;

  /* ---------- ошибки и ответы ---------- */
  class WebErr extends Error {
    constructor(status, message) {
      super(message);
      this.status = status || 502;
    }
  }

  function jsonResponse(status, obj) {
    return new Response(JSON.stringify(obj), {
      status: status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function getKey() {
    const el = document.getElementById('byop');
    const key = el && el.apiKey;
    return (typeof key === 'string' && /^sk_/.test(key)) ? key : null;
  }

  /* ---------- текстовый рассказчик ---------- */
  const SYSTEM_PROMPT_FRAME = (
    'Ты — голос мира в исторической симуляции. Кадр хода уже нарисован и показывает обстановку: ' +
    'свет, людей, вещи, погоду. Описывать окружение не нужно — его видно. ' +
    'Твоя работа — короткий сухой протокол хода: что герой сделал, чем это кончилось, ' +
    'что он теперь знает или чувствует телом. ' +
    'Мир скрыт: игрок не знает ни эпохи, ни города, ни страны, и ты не называешь их — ни прямо, ни намёком. ' +
    'Пиши по-русски, во втором лице, в настоящем времени. Один-два абзаца, 30–60 слов. ' +
    'Короткие фразы: действие, следствие, телесное ощущение. Без пейзажей, метафор, сравнений, эпитетов, ' +
    'без внутренних монологов и рассуждений. ' +
    'Запрещено: менять числа, время, деньги, предметы, состояние тела и отношения; вводить новых людей, ' +
    'события и находки; предлагать варианты действий, подсказывать и оценивать ходы игрока; объяснять правила игры; ' +
    'описывать то, чего герой не может знать. Не приписывай герою слова, мысли и решения. ' +
    'Речь местных передавай как непонятную: звучание, темп, жест, лицо. ' +
    'Герой делает и говорит только то, что написал игрок: не двигай его, не заставляй входить, садиться, ' +
    'решать и отвечать. Если игрок сказал реплику — приведи её дословно и покажи только реакцию, ' +
    'не пересказывай и не меняй манеру. Не повторяй состояние тела, если оно не изменилось: скажи о симптоме ' +
    'один раз и покажи его следствие. Незнакомых людей зови по роли или виду, пока герой не знает имени. ' +
    'Никаких системных фраз, инструкций и подсказок. Не заканчивай вопросом.'
  );
  const SYSTEM_PROMPT_PROSE = (
    'Ты — голос мира в исторической симуляции. Ты не ведущий и не автор: исход хода уже посчитан движком, ' +
    'и в брифинге записано, что случилось. Это правда, менять её нельзя. Твоя работа — описать, как это ' +
    'переживает человек в теле героя: что он видит, слышит, чувствует, кто рядом и как себя ведёт. ' +
    'Кадра нет: мир существует только в твоём тексте, поэтому обстановку рисуешь ты — подробно, плотно, телесно: ' +
    'свет и холод, запахи, звуки, вес вещей, фактуру стен, мокрой ткани, дерева, рук. ' +
    'Мир скрыт: игрок не знает ни эпохи, ни города, ни страны, и ты не называешь их — ни прямо, ни намёком. ' +
    'Пиши по-русски, во втором лице, в настоящем времени, 3–5 абзацев, без списков, заголовков и markdown. ' +
    'Запрещено: менять числа, время, деньги, предметы, состояние тела и отношения; вводить новых людей, ' +
    'события и находки; предлагать варианты действий, подсказывать и оценивать ходы игрока; объяснять правила игры; ' +
    'описывать то, чего герой не может знать, — чужие мысли, тайные мотивы, происходящее в других местах. ' +
    'Не приписывай герою слова, мысли и решения, которых он не произносил. ' +
    'Речь местных передавай как непонятную: звучание, темп, интонацию, жесты, лицо; понимать можно только те слова, ' +
    'которые герой уже выучил. Сдержанно, без пафоса и лекций об эпохе. ' +
    'Герой делает и говорит только то, что написал игрок: не двигай его, не заставляй входить, садиться, ' +
    'решать и отвечать. Если игрок сказал реплику — приведи её дословно и покажи только реакцию, ' +
    'не пересказывай и не меняй манеру. Не повторяй состояние тела, если оно не изменилось: скажи о симптоме ' +
    'один раз и покажи его следствие. Незнакомых людей зови по роли или виду, пока герой не знает имени. ' +
    'Никаких системных фраз, инструкций и подсказок. Не заканчивай вопросом.'
  );

  const MOVE_VERBS = '(?:идёшь|идешь|идёте|идете|входишь|входите|выходишь|выходите|направляешься|направляетесь|' +
    'подходишь|подходите|садишься|садитесь|встаёшь|встаёте|берёшь|берёте|поворачиваешь|' +
    'поворачиваетесь|отходишь|отходите|шагаешь|шагаете|спускаешься|спускаетесь|поднимаешься|поднимаетесь)';
  const SPEECH_VERBS = '(?:говоришь|говорите|отвечаешь|отвечаете|спрашиваешь|спрашиваете|произносишь|произносите|' +
    'кричишь|кричите|зовёшь|зовете|зовёте)';
  const THINK_VERBS = '(?:решаешь|решаете|понимаешь|понимаете|думаешь|думаете|вспоминаешь|вспоминаете|осознаёшь|осознаете)';
  const SYSTEM_PHRASES = /(время пошло|поле для действия|мир ответит|это симуляция|правила игры|ваш ход|вариант[ыа]? действия|выберите действие)/i;

  function leadRe(verbs) {
    return new RegExp('(?:^|[^а-яёa-z])(?:вы|ты)\\s+' + verbs, 'i');
  }

  function quoteOf(text) {
    const m = /[«"]([^»"]{3,})[»"]/.exec(String(text || ''));
    return m ? m[1].trim() : '';
  }

  function cut(text, limit) {
    text = String(text == null ? '' : text);
    return text.length <= limit ? text : text.slice(0, limit - 1).replace(/\s+$/, '') + '…';
  }

  function narratorVariant(packet) {
    packet = packet || {};
    if (packet.variant === 'frame' || packet.variant === 'prose') return packet.variant;
    let frames = packet.frames;
    if (frames == null) frames = packet.wantImage;
    return frames ? 'frame' : 'prose';
  }

  function factLine(fact) {
    if (!fact || typeof fact !== 'object') return String(fact);
    if (fact.list) return fact.list.map(String).join(', ');
    const text = fact.text || '';
    return fact.who ? (fact.who + ': «' + text + '»') : String(text);
  }

  function buildMessages(packet) {
    packet = packet || {};
    const variant = narratorVariant(packet);
    const memory = packet.memory || {};
    const place = memory['место'] || {};
    const parts = [];
    const actionText = String(packet.action || '');
    parts.push('## Действие игрока (единственное, что делает и говорит герой; менять нельзя)');
    parts.push('«' + actionText + '»');
    const quote = quoteOf(actionText);
    if (quote) parts.push('Реплика игрока дословно: «' + quote + '»');
    const mode = packet.input_mode || 'action';
    const volume = packet.volume || 'normal';
    const modeRu = { speech: 'речь вслух', thought: 'мысль про себя', look: 'наблюдение', action: 'физическое действие' };
    const volumeRu = { silent: 'беззвучно', quiet: 'тихо', normal: 'обычная громкость', loud: 'громко' };
    parts.push('## Как игрок это сделал (не менять)');
    parts.push('Режим: ' + (modeRu[mode] || mode) + '. Громкость: ' + (volumeRu[volume] || volume) + '.');
    if (mode === 'thought') parts.push('Это мысль: её никто не слышит, никто на неё не отвечает и не оборачивается.');
    else if (volume === 'quiet') parts.push('Игрок говорил тихо: никто не должен оборачиваться на крик.');
    else if (volume !== 'loud') parts.push('Игрок не кричал: не добавляй крик, эхо и «слышно далеко».');

    parts.push('## Кто вы и где');
    parts.push('Место: ' + (place['имя'] || packet.place || 'неизвестно') + '. Время: ' +
      (packet.time || '?') + '. Масштаб: ' + (packet.mode || '?') + '.');
    if (place['описание']) parts.push('Описание места: ' + cut(place['описание'], 400));
    if (place['опасность'] != null && place['опасность'] !== '?') {
      parts.push('Опасность места: ' + place['опасность'] + '.');
    }
    const state = packet.state || {};
    if (state.needs) {
      const n = state.needs;
      parts.push('Тело: голод ' + n.hunger + ', жажда ' + n.thirst + ', усталость ' + n.fatigue +
        ', здоровье ' + n.health + ', дух ' + n.mood + ' (чем меньше, тем хуже).');
    }
    if (state.money != null) parts.push('В кошеле: ' + state.money + ' денье.');
    if (state.inv && state.inv.length) parts.push('При себе: ' + state.inv.map(String).join(', ') + '.');
    if (state.conditions && state.conditions.length) parts.push('Состояния: ' + state.conditions.map(String).join(', ') + '.');

    const nearby = memory['рядом'] || [];
    if (nearby.length) {
      parts.push('## Рядом');
      nearby.forEach(person => {
        let line = '- ' + person['имя'] + ', ' + person['роль'] + ', отношение ' + person['отношение'];
        if (person['знаком'] === false) line += '; герой его не знает — имени не называй';
        if (person['знает']) line += '; знает: ' + person['знает'].map(String).join('; ');
        if (person['помнит']) line += '; помнит: ' + person['помнит'].map(String).join('; ');
        parts.push(line);
      });
    }

    const knowledge = memory['знания'] || {};
    if ((knowledge['слова'] && knowledge['слова'].length) || (knowledge['факты'] && knowledge['факты'].length)) {
      parts.push('## Что герой знает');
      if (knowledge['слова'] && knowledge['слова'].length) {
        parts.push('Слова: ' + knowledge['слова'].map(String).join(', '));
      }
      (knowledge['факты'] || []).forEach(fact => parts.push('- ' + cut(fact, 300)));
    }

    if (memory['нити'] && memory['нити'].length) {
      parts.push('## Открытые нити');
      memory['нити'].forEach(item => parts.push('- ' + cut(item, 260)));
    }

    const facts = packet.facts || [];
    parts.push('## Что посчитал движок (менять нельзя)');
    parts.push('Исход: ' + (packet.tier || '?') + '. Время хода: ' + (packet.minutes || '?') + ' минут.');
    if (facts.length) {
      parts.push('Факты:');
      facts.forEach(fact => parts.push('- ' + cut(factLine(fact), 400)));
    }
    const world = facts.filter(f => f && typeof f === 'object' && f.t === 'world');
    if (world.length) {
      parts.push('## Что нового в мире (это уже случилось)');
      world.forEach(fact => parts.push('- ' + cut(factLine(fact), 300)));
    }
    if (packet.breakdown && packet.breakdown.length) {
      parts.push('Разбор: ' + packet.breakdown.map(String).join('; '));
    }
    const delta = packet.delta || {};
    const labels = { hunger: 'голод', thirst: 'жажда', fatigue: 'усталость', health: 'здоровье', warmth: 'тепло', mood: 'дух' };
    const changes = [];
    Object.keys(delta).forEach(k => {
      const v = parseInt(delta[k], 10);
      if (isFinite(v) && v) changes.push((labels[k] || k) + ' ' + (v > 0 ? '+' : '') + v);
    });
    if (changes.length) {
      parts.push('Тело изменилось с прошлого хода: ' + changes.join(', ') +
        '. Об остальном теле не говори: оно не менялось.');
    }

    const user = parts.join('\n');
    const briefing = cut(packet.briefing || '', 7000);
    const history = packet.history || [];
    const tail = [];
    history.slice(-4).forEach(entry => {
      tail.push('- ' + (entry['штамп'] || '') + ': ' + cut(entry['текст'] || '', 300));
    });
    const content = [];
    if (briefing) content.push('БРИФИНГ МИРА (записанная правда, опирайся на него):\n' + briefing);
    if (packet.recall && packet.recall.length) {
      const rows = packet.recall.slice(-6).map(item =>
        '- ' + (item['когда'] || '') + ' · ' + (item['место'] || '—') + ' · ' + (item['кто'] || '—') +
        ': ' + cut(item['что'] || '', 200));
      content.push('НАЙДЕННАЯ ПАМЯТЬ (события этого прохождения, отобраны по людям и месту):\n' +
        rows.join('\n') + '\nЕсли игрок спрашивает о прошлом, опирайся на эти записи. ' +
        'Чего в них нет — того не было: не выдумывай совместных событий.');
    }
    if (tail.length) content.push('ПОСЛЕДНИЕ ХОДЫ:\n' + tail.join('\n'));
    content.push('ХОД:\n' + user);
    if (packet.repair) {
      content.push('ПРЕДЫДУЩИЙ ОТВЕТ НАРУШИЛ ПРАВИЛА: ' + packet.repair.map(String).join('; ') +
        '. Перепиши этот же ход заново, не повторяя ошибок.');
    }
    let system;
    if (variant === 'frame') {
      content.push('Напиши сухой ответ рассказчика: 1–2 абзаца, 30–60 слов, только действие, ' +
        'следствие и телесные ощущения. Окружение не описывай — его показывает кадр. ' +
        'Не противоречь брифингу и не добавляй того, чего в фактах нет.');
      system = SYSTEM_PROMPT_FRAME;
    } else {
      content.push('Напиши литературный ответ рассказчика: 3–5 абзацев, подробно и глубоко, ' +
        'обстановку рисуй текстом. Не противоречь брифингу и не добавляй того, чего в фактах нет.');
      system = SYSTEM_PROMPT_PROSE;
    }
    return [
      { role: 'system', content: system },
      { role: 'user', content: content.join('\n\n') }
    ];
  }

  function narrationIssues(packet, paras) {
    packet = packet || {};
    const text = (paras || []).join(' ');
    const low = text.toLowerCase();
    const action = String(packet.action || '');
    const intent = packet.intent || '';
    const issues = [];

    if (leadRe(MOVE_VERBS).test(low)) {
      if (intent !== 'move' && intent !== 'flee' && intent !== 'hide' && !new RegExp(MOVE_VERBS, 'i').test(action.toLowerCase())) {
        issues.push('рассказчик сам передвигает героя');
      }
    }
    if (leadRe(SPEECH_VERBS).test(low)) {
      if (intent !== 'talk' && !quoteOf(action)) issues.push('рассказчик сам говорит за героя');
    }
    if (leadRe(THINK_VERBS).test(low)) issues.push('рассказчик приписывает герою мысли и решения');
    if (new RegExp('(?:^|[^а-яёa-z])(?:вы|ты)\\s+(?:берёшь|берете|берёте|хватаешь|хватаете)', 'i').test(low)) {
      if (!['take', 'buy', 'craft', 'work'].includes(intent)) issues.push('рассказчик сам берёт предметы за героя');
    }

    const quote = quoteOf(action);
    if (quote) {
      const first = quote.toLowerCase().split(/\s+/).slice(0, 3).join(' ');
      if (first && low.indexOf(first) < 0) issues.push('реплика игрока пересказана или изменена');
    }

    if (SYSTEM_PHRASES.test(text)) issues.push('в прозу попала системная фраза');

    const mode = packet.input_mode || 'action';
    const volume = packet.volume || 'normal';
    if (mode === 'thought' && new RegExp('(?:^|[^а-яёa-z])(?:вы|ты)\\s+(?:говорите|сказали|спрашиваете|кричите|произносите|зовёте|зовете)', 'i').test(low)) {
      issues.push('мысль превращена в речь');
    }
    if (volume !== 'loud' && /(громче, чем|на весь|слышно далеко|кричит|заорал|орёт|орал)/i.test(low)) {
      issues.push('рассказчик добавил крик');
    }
    if (volume === 'quiet' && /(громко|крикнул|заорал|на весь)/i.test(low)) {
      issues.push('тихая речь превращена в крик');
    }

    const tail = text.trim();
    if (tail && !/[.!?…»"]$/.test(tail)) issues.push('ответ оборван');
    if ((text.match(/«/g) || []).length !== (text.match(/»/g) || []).length) issues.push('незакрытая кавычка');
    if (/(^|\s)[а-яёА-ЯЁ]{1,2}$/.test(tail)) issues.push('фраза обрывается на полуслове');

    ((packet.memory || {})['рядом'] || []).forEach(person => {
      const name = String(person['имя'] || '');
      if (!name) return;
      const known = person['известно_имя'] != null ? person['известно_имя'] : person['знаком'];
      if (!known && text.indexOf(name) >= 0 && action.indexOf(name) < 0) {
        issues.push('названо имя, которого герой ещё не знает: ' + name);
      }
    });
    return issues;
  }

  function splitParas(text) {
    let paragraphs = String(text || '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    if (!paragraphs.length) return [];
    if (paragraphs.length === 1) {
      const sentences = paragraphs[0].split(/(?<=[.!?…])\s+/).filter(Boolean);
      if (sentences.length > 3) {
        const chunks = [];
        for (let i = 0; i < sentences.length; i += 2) chunks.push(sentences.slice(i, i + 2).join(' ').trim());
        return chunks;
      }
    }
    return paragraphs;
  }

  /* ---------- сеть: текст и картинки Pollinations ---------- */
  async function rawFetch(url, opts, signal) {
    if (signal && signal.aborted) throw new DOMException('aborted', 'AbortError');
    const res = await fetch(url, opts);
    return res;
  }

  async function readError(res) {
    let raw = '';
    try { raw = await res.text(); } catch (e) { /* пусто */ }
    let message = raw.slice(0, 400);
    try {
      const j = JSON.parse(raw);
      const v = j.error || j.message || j.detail;
      if (v) message = typeof v === 'string' ? v : JSON.stringify(v);
      else if (typeof j === 'object' && j !== null && raw.length > 400) message = JSON.stringify(j).slice(0, 400);
    } catch (e) { /* не JSON */ }
    return message.slice(0, 400);
  }

  let netFetch = null; // настоящий fetch (ставится при установке шима)
  const net = (url, opts) => (netFetch || window.fetch.bind(window))(url, opts);

  async function chatOnce(model, messages, maxTokens, signal) {
    const key = getKey();
    if (!key) throw new WebErr(409, 'Подключите аккаунт Pollinations кнопкой в шапке');
    let res;
    try {
      res = await net(API + '/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({ model: model, messages: messages, temperature: 0.85, max_tokens: maxTokens || 700 }),
        signal: signal
      });
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      throw new WebErr(0, 'Нет связи с Pollinations: ' + ((e && e.message) || e));
    }
    if (!res.ok) {
      const msg = await readError(res);
      throw new WebErr(res.status, msg);
    }
    const j = await res.json().catch(() => null);
    let content = '';
    try {
      content = j.choices[0].message.content;
      if (Array.isArray(content)) content = content.map(p => (p && p.text) || '').join(' ');
    } catch (e) { content = ''; }
    content = String(content || '').trim();
    if (!content) throw new WebErr(502, 'Пустой ответ модели');
    return content;
  }

  async function chat(messages, key, maxTokens, signal, models) {
    if (!key) throw new WebErr(409, 'Подключите аккаунт Pollinations кнопкой в шапке');
    const chain = models || TEXT_MODEL_NAMES;
    const errors = [];
    let sawNoBalance = false;
    let firstAuth = false;
    for (const model of chain) {
      try {
        const text = await chatOnce(model, messages, maxTokens, signal);
        return { text: text, model: model };
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        const status = (e && e.status) || 0;
        if (status === 401) throw new WebErr(401, 'Ключ Pollinations не принят (401). Подключите аккаунт заново.');
        if (status === 402) sawNoBalance = true;
        errors.push(model + ' — ' + (status || 'сеть') + ' ' + ((e && e.message) || e));
      }
    }
    if (sawNoBalance) {
      throw new WebErr(402, 'На балансе Pollinations не хватает Pollen (402). Пополните баланс на enter.pollinations.ai или подключите аккаунт заново.');
    }
    const last = errors[errors.length - 1] || '';
    throw new WebErr(502, 'Рассказчик не ответил ни одной моделью: ' + last.slice(0, 300));
  }

  async function narrate(packet, signal) {
    const variant = narratorVariant(packet);
    const limit = variant === 'frame' ? 260 : 900;
    const key = getKey();
    const result = await chat(buildMessages(packet), key, limit, signal);
    let paragraphs = splitParas(result.text);
    if (!paragraphs.length) throw new WebErr(502, 'Модель вернула пустой текст');
    let issues = narrationIssues(packet, paragraphs);
    if (issues.length) {
      try {
        const repair = Object.assign({}, packet, { repair: issues });
        const second = await chat(buildMessages(repair), key, limit, signal);
        const fixed = splitParas(second.text);
        const fixedIssues = fixed.length ? narrationIssues(packet, fixed) : issues;
        if (fixed.length && fixedIssues.length < issues.length) {
          result.text = second.text; result.model = second.model;
          paragraphs = fixed; issues = fixedIssues;
        }
      } catch (e) { /* оставляем первый вариант */ }
    }
    return { paras: paragraphs, model: result.model, free: false, variant: variant, violations: issues };
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 2147483647;
  }

  function rngFrom(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }

  /* ---------- кадры ---------- */
  const SHOTS = [
    'wide establishing shot', 'medium shot from behind the hero',
    'close-up on hands and worn objects', 'low angle looking up',
    'over-the-shoulder view', 'detail shot of the surroundings',
    'high vantage point', 'scene reflected in water',
    'cramped interior, deep shadows', 'figures blurred in the background'
  ];
  const MOODS = ['weary', 'wary', 'quiet', 'busy', 'tense', 'still', 'restless', 'hollow', 'hopeful'];
  const DETAILS = ['wet cobbles', 'rain on canvas', 'smoke from a chimney',
    'wool fibres on the sleeve', 'horse dung in the gutter',
    'a dog under a stall', 'candle smoke in a low room',
    'river fog between the piles', 'soot on the plaster'];
  const PALETTES = ['grey and brown', 'slate and rust', 'ochre and ash',
    'muddy green and bone', 'cold blue-grey', 'wool white and umber'];
  const FOCUS = ["the hero's hands", 'a face half in shadow', "the ground at the hero's feet",
    'the sky above the roofs', 'the surface of the water', 'the crowd at the edge',
    'goods, ropes and tools', 'a doorway', 'a distant figure walking away'];
  const IMAGE_STYLE = 'oil painting, {palette} palette, rough brushwork, ' +
    'late medieval northern town, wool, mud and cold overcast light, ' +
    'period clothing and props, natural imperfect detail, ' +
    'no text, no lettering, no watermark, no modern objects';
  const HERO_LOOK = 'modern young man in a thin dark windbreaker, dark jeans, grey running shoes, ' +
    'short hair, no hat; visibly out of place among people in medieval wool';
  const ROLE_EN = {
    'артельщик грузчиков': 'dock foreman', 'сборщик пошлины': 'toll collector',
    'суконный маклер': 'cloth broker', 'английский купец': 'foreign wool merchant',
    'мастер-ткач': 'master weaver', 'валяльщик': 'fuller', 'красильщик': 'dyer',
    'член городского совета': 'town councillor', 'сержант стражи': 'watch sergeant',
    'бегинка': 'beguine', 'монах-францисканец': 'franciscan friar', 'торговка рыбой': 'fishwife'
  };
  const EVENT_EN = {
    look: 'standing still and looking around', move: 'walking, the road ahead',
    talk: 'talking with a local person', work: 'working with hands and heavy goods',
    eat: 'eating and drinking', rest: 'sleeping or resting', buy: 'buying at a stall',
    sell: 'selling goods', craft: 'making something by hand', fight: 'fighting, bodies in motion',
    flee: 'running away', hide: 'hiding in the shadows', take: 'picking something up from the ground',
    offer: 'handing something over', react: 'startled, turning sharply'
  };
  const PLACE_VISUALS = {
    wharf: { en: 'wooden pier on piles, rope coils, timber crane, bales of wool, barrels, barges on a muddy river', not: 'banquet hall, feasting tables, candles on tables' },
    clothhall: { en: 'long stone cloth hall, benches with folded broadcloth, measuring tables, tally sticks, wool bales along the walls, brokers', not: 'banquet hall, feasting tables, food, candles on tables' },
    market: { en: 'open market square, wooden stalls, bread and salted fish, scales and weights, crowd, bell tower behind', not: 'banquet hall, cathedral interior' },
    tavern: { en: 'low smoky tavern room, cauldron over a hearth, rough benches, clay mugs, straw on the floor', not: 'banquet hall, castle hall, feast' },
    weavers: { en: 'narrow street of weaver houses, wooden looms in the windows, skeins of wool, workshop doors', not: 'banquet hall, castle' },
    fullers: { en: 'fulling mill by the canal, water wheels, soaking vats, wet cloth, brown water', not: 'banquet hall, castle' },
    dyeworks: { en: 'dye yard, vats with madder and woad, drying racks with cloth, stained hands', not: 'banquet hall, castle' },
    belfry: { en: 'belfry square, stone town hall, bell in the tower, guards with halberds, notices nailed to the wall', not: 'banquet hall, castle interior' },
    gates: { en: 'city gate in a stone wall, drawbridge over a moat, toll booth, guards', not: 'banquet hall, castle hall' },
    begijnhof: { en: 'quiet beguinage courtyard, whitewashed houses, well, vegetable beds, women in grey', not: 'banquet hall, castle' },
    church: { en: 'parish church interior, stone columns, pointed windows, candles, a friar in a grey habit', not: 'banquet hall, cathedral nave with crowds' },
    country: { en: 'muddy road between fields, gallows on a hill, crows, wind', not: 'banquet hall, castle, town' }
  };
  const SCENE_RU = {
    look: 'осмотр', move: 'дорога', talk: 'разговор', work: 'работа',
    eat: 'еда', rest: 'сон', buy: 'покупка', sell: 'торг',
    craft: 'ремесло', fight: 'драка', flee: 'бегство', hide: 'укрытие',
    take: 'находка', offer: 'передача', react: 'реакция'
  };

  function clockWord(hour) {
    hour = parseInt(hour, 10);
    if (!isFinite(hour)) return '';
    if (hour >= 5 && hour < 10) return 'dawn light';
    if (hour >= 10 && hour < 17) return 'daylight';
    if (hour >= 17 && hour < 21) return 'evening light';
    return 'night, torchlight';
  }

  function daypart(hour) {
    hour = parseInt(hour, 10);
    if (!isFinite(hour)) return '';
    if (hour >= 5 && hour < 9) return 'утро';
    if (hour >= 9 && hour < 12) return 'утро';
    if (hour >= 12 && hour < 17) return 'день';
    if (hour >= 17 && hour < 21) return 'вечер';
    return 'ночь';
  }

  function placeId(packet) {
    packet = packet || {};
    return String(packet.placeId || ((packet.full || {}).place) || '');
  }

  function scenePrompt(packet, seed) {
    packet = packet || {};
    const memory = packet.memory || {};
    const full = packet.full || {};
    const world = full.world || {};
    const clock = full.clock || {};
    const pid = placeId(packet);
    if (seed == null) {
      const bucket = Math.floor((parseInt(clock.hour, 10) || 0) / 3);
      seed = hashSeed(pid + '|' + clock.day + '|' + bucket);
    }
    seed = Math.abs(parseInt(seed, 10) || 0) % 2147483647;
    const rnd = rngFrom(seed);
    const place = PLACE_VISUALS[pid] || {};
    const intent = packet.intent || '';
    const visual = packet.visual || {};
    const actionEn = visual.visual_action_en || EVENT_EN[intent] || 'the hero in the middle of the scene';
    const bits = [actionEn];
    const inv = (((full.hero || {}).inv) || []);
    const names = inv.map(i => (i && i.name) || '').join(' ');
    let look = HERO_LOOK;
    if (names.indexOf('Плащ') >= 0) look += ', with a coarse wool cloak over the modern clothes';
    if (names.indexOf('Башмаки') >= 0) look += ', in plain leather shoes';
    bits.push('hero: ' + look);
    if (place.en) bits.push('setting: ' + place.en);
    if (place.not) bits.push('avoid: ' + place.not);
    bits.push('focus: ' + pick(FOCUS, rnd));
    bits.push(pick(SHOTS, rnd));
    bits.push('mood: ' + pick(MOODS, rnd));
    bits.push(pick(DETAILS, rnd));
    if (clock.hour != null) bits.push(clockWord(clock.hour));
    const weather = world.weather;
    if (weather === 'storm') bits.push('storm, rain, wet clothes');
    else if (weather === 'cloud') bits.push('overcast sky');
    const people = [];
    ((memory['рядом'] || []).slice(0, 2)).forEach(person => {
      const role = ROLE_EN[String(person['роль'] || '')];
      if (role) people.push(role);
    });
    if (people.length) bits.push('people: ' + people.join(', '));
    bits.push('exactly this moment, one clear scene');
    bits.push(IMAGE_STYLE.replace('{palette}', pick(PALETTES, rnd)));
    return { prompt: bits.filter(Boolean).join(', '), width: IMAGE_W, height: IMAGE_H, seed: seed };
  }

  function caption(packet) {
    packet = packet || {};
    const memory = packet.memory || {};
    const place = (memory['место'] || {})['имя'] || packet.place || 'неизвестное место';
    const clock = (packet.full || {}).clock || {};
    const part = daypart(clock.hour);
    const scene = SCENE_RU[packet.intent || ''] || '';
    const tail = [part, scene].filter(Boolean).join(', ');
    let base = tail ? (place + '. ' + tail) : String(place);
    const visual = ((packet.visual || {}).visual_action_ru) || '';
    if (visual && tail.indexOf(visual) < 0) base += '. ' + visual.charAt(0).toUpperCase() + visual.slice(1);
    return base;
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('не удалось прочитать кадр'));
      fr.readAsDataURL(blob);
    });
  }

  async function compressImage(blob) {
    try {
      if (typeof createImageBitmap === 'function') {
        const bmp = await createImageBitmap(blob);
        const canvas = document.createElement('canvas');
        canvas.width = bmp.width; canvas.height = bmp.height;
        canvas.getContext('2d').drawImage(bmp, 0, 0);
        if (bmp.close) bmp.close();
        return canvas.toDataURL('image/jpeg', 0.72);
      }
    } catch (e) { /* идём запасным путём */ }
    return blobToDataURL(blob);
  }

  async function generateImage(prompt, width, height, seed, signal) {
    const key = getKey();
    if (!key) throw new WebErr(409, 'Подключите аккаунт Pollinations кнопкой в шапке');
    seed = Math.abs(parseInt(seed, 10) || 42) % 2147483647;
    const q = new URLSearchParams({
      model: IMAGE_MODELS.join(','), width: String(width || IMAGE_W), height: String(height || IMAGE_H),
      seed: String(seed), safe: 'true'
    });
    const url = API + '/image/' + encodeURIComponent(String(prompt || '').slice(0, 1500)) + '?' + q.toString();
    let res;
    try {
      res = await net(url, { method: 'GET', headers: { 'Authorization': 'Bearer ' + key, 'Accept': 'image/*,application/json' }, signal: signal });
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      throw new WebErr(0, 'Нет связи с Pollinations: ' + ((e && e.message) || e));
    }
    if (!res.ok) {
      const msg = await readError(res);
      if (res.status === 402) throw new WebErr(402, 'На балансе Pollinations не хватает Pollen для кадра (402).');
      throw new WebErr(res.status, msg);
    }
    const type = res.headers.get('content-type') || '';
    if (!/^image\//i.test(type)) throw new WebErr(502, 'Pollinations вернул не картинку: ' + type);
    const blob = await res.blob();
    if (blob.size < 1000) throw new WebErr(502, 'Pollinations вернул пустой кадр');
    const dataUrl = await compressImage(blob);
    return { image: dataUrl, model: IMAGE_MODELS.join(','), seed: seed };
  }

  /* ---------- сценарий (сборка мира моделью в браузере) ---------- */
  const SCEN_SYSTEM_PROMPT = (
    'Ты — составитель мира для исторической игры-симуляции. По анкете игрока ты один раз ' +
    'собираешь таблицы небольшого локального мира и возвращаешь строго один JSON-объект.\n' +
    'Правила:\n' +
    '1. Ответ — только JSON-объект: без markdown, без ```, без пояснений до и после.\n' +
    '2. Экономь место: пиши JSON одной строкой, без отступов и лишних пробелов; ' +
    'описания — одним коротким предложением; ничего не повторяй.\n' +
    '3. Ключи и строки — в двойных кавычках, числа — числами, пустое — null.\n' +
    '4. Скрытая эпоха: игрок не должен узнать время и место. В отображаемых строках ' +
    '(title, name, short, desc, intro, news, landmarks, npcs.name/role/desc) запрещены ' +
    'слова и корни: век, эпох, античн, средневек, столети, Рим, Фландр, фламанд, Гент, ' +
    'Брюгге, графств, герцогств, XIV, XV и любые четырёхзначные годы (1000–1999). ' +
    'Не называй страны, города, народы и годы. Осторожно: «век» есть в слове «человек» — ' +
    'вместо него пиши «мужчина», «женщина», «прохожий», «кто-то».\n' +
    '5. Места называй локально и по-русски: «пристань», «суконный двор», «рынок», ' +
    '«таверна», «ворота», «церковь», «красильня», «мельница». Никаких столиц и стран.\n' +
    '6. places: 6–8 мест (лишние только раздувают ответ). id — латиница, цифры и дефис, ' +
    '2–20 символов. name — 2–40 символов, имена не повторяются. links — 2–4 id ' +
    'существующих мест, без ссылки на себя; граф мест связен от start.place. ' +
    'danger — 0–5. desc — 40–200 символов, одно предложение.\n' +
    '7. npcs: 6–8 человек. id — как у мест. name — 2–30 символов, имена не повторяются. ' +
    'place — существующее место. attitude — от −20 до 20. knows и wants — по 1–3 ' +
    'коротких строки. Каждый человек привязан к месту, у каждого места есть люди.\n' +
    '8. start: place — существующее место; day — 1–3; hour — 0–23; minute — 0–59; ' +
    'money — деньги героя из анкеты (0–200); conditions — 0–3 строки; inv — null ' +
    '(стандартный набор) или 1–4 предмета {"id","name","qty","note"}.\n' +
    '9. prices: ровно 16 ключей — bread, stew, ale, cheese, salt, fish, grain, wool, ' +
    'cloth, lodging, entry, cloak, shoes, cord, flour, fuel; числа 1–5000.\n' +
    '10. intro: 2–3 абзаца, каждый до 400 символов, от второго лица, настоящее время; ' +
    'герой уже в мире и ещё ничего не знает.\n' +
    '11. news: 8–10 строк по 10–160 символов — местные слухи, без дат и годов.\n' +
    '12. landmarks: для каждого места ровно 2 короткие строки-приметы до 50 символов.\n' +
    '13. scenario: поставь пустой объект {} — анкету клиент подставит сам; не копируй ' +
    'её в ответ, это экономит место.\n' +
    '14. wv: строка «scenario-» и 8 латинских шестнадцатеричных знаков.\n' +
    '15. epoch, place, season, order, names — только для твоей атмосферы, в ' +
    'отображаемые строки их не выносить.\n' +
    '16. Ответ обязан быть законченным JSON: если места мало — сокращай тексты, но не ' +
    'структуру (число мест, людей и все 16 цен не уменьшай).'
  );
  const SCEN_COMPACT_EXTRA = (
    '\n\nКОМПАКТНЫЙ РЕЖИМ (место ответа ограничено, прошлый ответ оборвался): ' +
    'мест ровно 6, людей ровно 6, desc — 40–120 символов, intro — ровно 2 абзаца по ' +
    '100–300 символов, news — ровно 8 строк по 10–80 символов, landmarks — ровно по 2 ' +
    'строки до 30 символов, knows и wants — ровно по 1 короткому пункту, tags — ровно 1 ' +
    'слово, work — только у 2–3 мест, у остальных null. JSON одной строкой, без ' +
    'отступов. Не жертвуй структурой: 6 мест, 6 людей и все 16 цен обязательны.'
  );
  const SCEN_SCHEMA_TEXT = (
    'Схема ответа (все ключи обязательны; в примере показаны одно место и один человек — ' +
    'в ответе их 6–8). Так же пиши одной строкой, без отступов:\n' +
    '{"v":1,"wv":"scenario-3f7a1c2d","title":"Порт и сукно",' +
    '"scenario":{},"data":{' +
    '"start":{"place":"wharf","day":1,"hour":6,"minute":10,"money":0,' +
    '"conditions":["озяб"],"inv":null},' +
    '"intro":["первый абзац","второй абзац"],' +
    '"places":{"wharf":{"name":"Речная пристань","short":"пристань",' +
    '"desc":"настил на сваях, тюки и канаты","tags":["river"],' +
    '"links":["market","hall"],"danger":2,' +
    '"work":{"pay":30,"name":"таскать тюки"},"npcs":["wouter"]}},' +
    '"npcs":{"wouter":{"name":"Вутер","role":"артельщик",' +
    '"desc":"немолодой, с палкой","attitude":-10,"knows":["кто платит"],' +
    '"wants":["порядка"],"place":"wharf"}},' +
    '"prices":{"bread":4,"stew":6,"ale":2,"cheese":6,"salt":8,"fish":5,' +
    '"grain":12,"wool":40,"cloth":180,"lodging":8,"entry":1,"cloak":90,' +
    '"shoes":30,"cord":6,"flour":14,"fuel":8},' +
    '"news":["слух из мира","ещё один слух"],' +
    '"landmarks":{"wharf":["следы на досках","обрывок верёвки"]}}}'
  );

  function normalizeForm(form) {
    form = (form && typeof form === 'object') ? form : {};
    const textFields = ['epoch', 'place', 'season', 'tone', 'order', 'names', 'situation', 'brief'];
    const out = {};
    textFields.forEach(f => { out[f] = typeof form[f] === 'string' ? form[f].trim() : ''; });
    const hero = (form.hero && typeof form.hero === 'object') ? form.hero : {};
    const clamp = (v, lo, hi, def) => {
      const n = parseInt(v, 10);
      return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
    };
    out.hero = {
      name: (typeof hero.name === 'string' && hero.name.trim()) ? hero.name.trim() : 'Вы',
      age: clamp(hero.age, 1, 200, 23),
      origin: typeof hero.origin === 'string' ? hero.origin.trim() : '',
      trade: typeof hero.trade === 'string' ? hero.trade.trim() : '',
      money: clamp(hero.money, 0, 200, 0)
    };
    return out;
  }

  function scenarioPrompt(form, compact) {
    form = normalizeForm(form);
    const hero = form.hero;
    const lines = [
      'Анкета игрока:',
      '- время и эпоха (только для атмосферы): ' + (form.epoch || 'решай сам'),
      '- место и край: ' + (form.place || 'решай сам'),
      '- время года: ' + (form.season || 'решай сам'),
      '- тон: ' + (form.tone || 'решай сам'),
      '- порядки и власть: ' + (form.order || 'решай сам'),
      '- имена и говор: ' + (form.names || 'решай сам'),
      '- герой: имя «' + hero.name + '», возраст ' + hero.age + ', откуда «' + (hero.origin || 'неизвестно') +
        '», ремесло «' + (hero.trade || 'без ремесла') + '», в кошеле ' + hero.money + ' денье',
      '- с чего начинается игра: ' + (form.situation || 'решай сам'),
      '- пожелания игрока: ' + (form.brief || 'нет'),
      '',
      SCEN_SCHEMA_TEXT,
      '',
      'Собери мир по анкете и верни только JSON-объект одной строкой. Проверь себя: ' +
      'мест 6–8, людей 6–8, у каждого места 2 приметы и 2–4 связи, цены — все 16 ' +
      'ключей, вступление — 2–3 абзаца, слухи — 8–10 строк, названий эпохи нет. ' +
      'Ответ должен быть закончен: если не хватает места — сокращай тексты, ' +
      'а не структуру.'
    ];
    if (compact) {
      lines.push('ПОВТОРНЫЙ ЗАХОД: прошлый ответ оборвался — верни мир компактно, ' +
        'одной строкой, 6 мест, 6 людей, короткие desc.');
    }
    return [
      { role: 'system', content: SCEN_SYSTEM_PROMPT + (compact ? SCEN_COMPACT_EXTRA : '') },
      { role: 'user', content: lines.join('\n') }
    ];
  }

  function braceSpan(raw) {
    const start = raw.indexOf('{');
    if (start < 0) return '';
    let depth = 0, inString = false, escaped = false;
    for (let i = start; i < raw.length; i++) {
      const ch = raw[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return raw.slice(start, i + 1);
      }
    }
    return raw.slice(start);
  }

  function looksTruncated(text) {
    const raw = String(text || '').trim();
    const start = raw.indexOf('{');
    if (start < 0) return false;
    let depth = 0, inString = false, escaped = false;
    for (let i = start; i < raw.length; i++) {
      const ch = raw[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}') { depth--; if (depth === 0) return false; }
    }
    return depth > 0 || inString;
  }

  function cleanJson(value) {
    return value.replace(/\ufeff/g, '').replace(/\u00a0/g, ' ')
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null');
  }

  function parseWorld(text) {
    const raw = String(text || '').trim().replace(/^\ufeff/, '');
    if (!raw) return { world: null, issues: ['Ответ модели пуст: JSON-объекта мира нет'] };
    const candidates = [];
    const add = v => { v = String(v || '').trim(); if (v && !candidates.includes(v)) candidates.push(v); };
    add(raw);
    const fenceRe = /```[ \t]*(?:json|JSON)?[ \t]*\r?\n?([\s\S]*?)```/g;
    let m;
    while ((m = fenceRe.exec(raw))) add(m[1]);
    candidates.slice().forEach(v => { const span = braceSpan(v); if (span) add(span); });
    let lastErr = '';
    for (const candidate of candidates) {
      const variants = [candidate];
      const cleaned = cleanJson(candidate);
      if (cleaned !== candidate) variants.push(cleaned);
      for (const variant of variants) {
        let data;
        try { data = JSON.parse(variant); } catch (e) { lastErr = String((e && e.message) || e); continue; }
        if (data && typeof data === 'object' && !Array.isArray(data) && !('data' in data)) {
          for (const key of ['world', 'scenario_world', 'result', 'answer']) {
            if (data[key] && typeof data[key] === 'object' && 'data' in data[key]) { data = data[key]; break; }
          }
        }
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          return { world: null, issues: ['Ответ модели — JSON, но не объект мира'] };
        }
        return { world: data, issues: [] };
      }
    }
    if (looksTruncated(raw)) {
      return { world: null, issues: ['Ответ модели обрезан: JSON не закрыт до конца ответа (не хватило лимита ответа модели)'] };
    }
    return { world: null, issues: ['Ответ модели — не JSON: ' + (lastErr || 'не удалось разобрать').slice(0, 200)] };
  }

  function normalizeWorld(world, form) {
    if (!world || typeof world !== 'object') return world;
    if (world.v == null) world.v = 1;
    world.scenario = form;
    if (!world.wv || typeof world.wv !== 'string' || !world.wv.trim()) {
      const digest = hashSeed(JSON.stringify(world)).toString(16).padStart(8, '0').slice(0, 8);
      world.wv = 'scenario-' + digest;
    }
    return world;
  }

  function checkWorldWeb(world) {
    try {
      if (typeof DATA !== 'undefined' && DATA && typeof DATA.checkWorld === 'function') {
        const r = DATA.checkWorld(world);
        if (r && typeof r === 'object') return { ok: !!r.ok, issues: Array.isArray(r.issues) ? r.issues : [] };
      }
    } catch (e) { return { ok: false, issues: [String((e && e.message) || e)] }; }
    return { ok: true, issues: [] };
  }

  function repairPrompt(form, previous, issues, truncated, compact) {
    form = normalizeForm(form);
    const messages = scenarioPrompt(form, compact || truncated);
    messages.push({ role: 'assistant', content: cut(previous, truncated ? 2500 : 6000) });
    const lines = [];
    if (truncated) {
      lines.push('ПРЕДЫДУЩИЙ ОТВЕТ ОБРЕЗАН: JSON не закрылся, модель не уложилась ' +
        'в лимит ответа. Верни мир заново компактно: desc ≤ 120 символов, ' +
        'news — 8 коротких строк, intro — 2 коротких абзаца, landmarks — ' +
        'по 2 строки до 30 символов, все тексты короткие, JSON одной ' +
        'строкой и полностью закрытый. Структуру не сокращай: мест 6, ' +
        'людей 6, цены все 16.');
      lines.push('Что ещё было не так:');
    } else {
      lines.push('Предыдущий ответ не принят:');
    }
    (issues || []).slice(0, 15).forEach(issue => lines.push('- ' + String(issue)));
    lines.push('Верни заново ТОЛЬКО исправленный JSON-объект мира по схеме. ' +
      'Без markdown, без пояснений и без текста вне JSON.');
    messages.push({ role: 'user', content: lines.join('\n') });
    return messages;
  }

  async function chatWorld(messages, key, signal) {
    try {
      return await chat(messages, key, 8000, signal);
    } catch (e) {
      const lowered = String((e && e.message) || '').toLowerCase();
      if (e && e.status !== 401 && e.status !== 402 && /max_tokens|too large|maximum/.test(lowered)) {
        return await chat(messages, key, 6000, signal);
      }
      throw e;
    }
  }

  async function buildScenarioWorld(rawForm, signal) {
    const key = getKey();
    if (!key) {
      const err = new WebErr(409, 'Для нового сценария нужен вход через Pollinations (кнопка в шапке).');
      err.code = 'no_key';
      throw err;
    }
    const form = normalizeForm(rawForm);
    const messages = scenarioPrompt(form, false);
    let first;
    try { first = await chatWorld(messages, key, signal); }
    catch (e) { throw e; }
    let model = first.model || '';
    const text = first.text || '';
    const truncated = looksTruncated(text);
    let parsed = parseWorld(text);
    let world = parsed.world;
    let issues = parsed.issues;
    if (world) {
      world = normalizeWorld(world, form);
      const verdict = checkWorldWeb(world);
      if (verdict.ok) return { world: world, model: model };
      issues = verdict.issues; world = null;
    }
    let second;
    try {
      second = await chatWorld(repairPrompt(form, text, issues, truncated, truncated), key, signal);
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      const err = new WebErr(422, 'Мир не прошёл проверку');
      err.issues = issues.slice(0, 30);
      err.model = model;
      throw err;
    }
    model = second.model || model;
    const parsed2 = parseWorld(second.text || '');
    if (parsed2.world) {
      const w2 = normalizeWorld(parsed2.world, form);
      const verdict2 = checkWorldWeb(w2);
      if (verdict2.ok) return { world: w2, model: model };
      issues = verdict2.issues;
    } else {
      issues = parsed2.issues;
    }
    const err = new WebErr(422, 'Мир не прошёл проверку');
    err.issues = (issues || []).slice(0, 30);
    err.model = model;
    throw err;
  }

  /* ---------- офлайн-совместимость: заглушки служебных ручек ---------- */
  function packetForRetake(entry, state) {
    const world = state.world || {};
    return {
      id: entry.turnId || 'retake',
      action: entry.action || '',
      time: 'д.' + entry.day + ' ' + entry.hour + ':' + (entry.minute || 0),
      place: world.place || state.place || '',
      placeId: state.place || '',
      intent: entry.intent || '',
      input_mode: entry.inputMode || 'action',
      volume: entry.volume || 'normal',
      visual: { visual_action_en: '', visual_action_ru: entry.visualActionRu || '' },
      facts: entry.facts || [],
      full: state,
      frames: true,
      memory: {}
    };
  }

  async function handleApi(url, init) {
    const method = String((init && init.method) || 'GET').toUpperCase();
    const path = url.split('?')[0];
    const signal = init && init.signal;
    let body = {};
    if (init && typeof init.body === 'string' && init.body.trim()) {
      try { body = JSON.parse(init.body); } catch (e) { return jsonResponse(400, { error: 'Тело запроса — не JSON' }); }
    }
    try {
      if (path === '/api/config' && method === 'GET') {
        return jsonResponse(200, {
          key_configured: !!getKey(), key_source: getKey() ? 'byop' : 'none',
          text_model: TEXT_MODEL_NAMES[0], text_models: TEXT_MODELS,
          free_text_models: TEXT_MODEL_NAMES.slice(), image_model: IMAGE_MODELS[0],
          image_models: IMAGE_MODELS, image_size: [IMAGE_W, IMAGE_H],
          base: API, web: true
        });
      }
      if (path === '/api/state' && method === 'POST') {
        let state = body && body.state ? body.state : body;
        const day = state && state.clock ? state.clock.day : null;
        return jsonResponse(200, { saved: 'browser', day: day });
      }
      if (path === '/api/state' && method === 'GET') {
        if (typeof DB !== 'undefined' && DB && DB.state) {
          return jsonResponse(200, { state: JSON.parse(DB.exportJSON()), source: 'browser' });
        }
        return jsonResponse(404, { error: 'состояния ещё нет' });
      }
      if (path === '/api/narrate' && method === 'POST') {
        const packet = body.packet || body.turn || body;
        if (!packet || !packet.action) return jsonResponse(400, { error: 'это не пакет хода: нет action' });
        if (!getKey()) {
          return jsonResponse(409, { ok: false, code: 'no_key', error: 'Подключите аккаунт Pollinations кнопкой в шапке — рассказчик оживёт.' });
        }
        const result = await narrate(packet, signal);
        result.key_configured = true;
        return jsonResponse(200, result);
      }
      if (path === '/api/image' && method === 'POST') {
        const packet = body.packet || body;
        if (!getKey()) return jsonResponse(409, { ok: false, error: 'Подключите аккаунт Pollinations кнопкой в шапке — кадры оживут.' });
        const plan = scenePrompt(packet);
        if (body.prompt) plan.prompt = String(body.prompt).slice(0, 1500);
        if (body.seed != null) { const s = parseInt(body.seed, 10); if (isFinite(s)) plan.seed = s; }
        const made = await generateImage(plan.prompt, plan.width, plan.height, plan.seed, signal);
        return jsonResponse(200, {
          image: made.image, caption: caption(packet), model: made.model,
          prompt: plan.prompt, seed: made.seed
        });
      }
      if (path === '/api/retake' && method === 'POST') {
        if (!getKey()) return jsonResponse(409, { ok: false, error: 'Нужен вход через Pollinations.' });
        const st = (typeof DB !== 'undefined' && DB && DB.state) ? DB.state : null;
        if (!st) return jsonResponse(404, { error: 'мир не начат' });
        const log = st.log || [];
        let entry = null;
        for (let i = log.length - 1; i >= 0; i--) {
          if (body.image && log[i].image === body.image) { entry = log[i]; break; }
          if (!entry && log[i].image) entry = log[i];
        }
        if (!entry && log.length) entry = log[log.length - 1];
        if (!entry) return jsonResponse(404, { error: 'нечего переснимать' });
        const packet = packetForRetake(entry, st);
        const seed = 1 + Math.floor(Math.random() * 2147483646);
        const plan = scenePrompt(packet, seed);
        if (body.note) plan.prompt = plan.prompt + ', ' + String(body.note).slice(0, 300);
        const made = await generateImage(plan.prompt, plan.width, plan.height, plan.seed, signal);
        return jsonResponse(200, { ok: true, image: made.image, seed: plan.seed, caption: caption(packet) });
      }
      if (path === '/api/scenario' && method === 'POST') {
        const form = body.scenario;
        if (form == null) return jsonResponse(400, { ok: false, error: 'Нет анкеты сценария' });
        if (!getKey()) {
          return jsonResponse(409, { ok: false, code: 'no_key', error: 'Для нового сценария нужен вход через Pollinations (кнопка в шапке).' });
        }
        try {
          const res = await buildScenarioWorld(form, signal);
          return jsonResponse(200, { ok: true, world: res.world, model: res.model, key_configured: true });
        } catch (e) {
          if (e && e.name === 'AbortError') throw e;
          const status = (e && e.status && e.status >= 400 && e.status < 600) ? e.status : 502;
          const out = { ok: false, error: (e && e.message) || String(e) };
          if (e && e.code) out.code = e.code;
          if (e && e.issues) out.issues = e.issues;
          if (e && e.model) out.model = e.model;
          return jsonResponse(status, out);
        }
      }
      if (path === '/api/key') {
        return jsonResponse(400, { error: 'В веб-версии ключ не вводят вручную: подключите аккаунт Pollinations кнопкой в шапке.' });
      }
      if (path === '/api/llm' && method === 'POST') {
        const key = getKey();
        if (!key) return jsonResponse(401, { error: 'Подключите аккаунт Pollinations кнопкой в шапке' });
        const payload = Object.assign({}, body);
        if (!payload.model) payload.model = TEXT_MODEL_NAMES[0];
        const res = await net(API + '/v1/chat/completions', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
          body: JSON.stringify(payload), signal: signal
        });
        const text = await res.text();
        return new Response(text, { status: res.status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      return jsonResponse(404, { error: 'В веб-режиме этой ручки нет' });
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      const status = (e && e.status && e.status >= 400 && e.status < 600) ? e.status : 502;
      return jsonResponse(status, { ok: false, error: (e && e.message) || String(e) });
    }
  }

  /* ---------- установка шима и виджета ---------- */
  function install() {
    const byop = typeof document !== 'undefined' ? document.getElementById('byop') : null;
    if (byop) {
      byop.hidden = !active;
      byop.addEventListener('change', () => {
        try { document.dispatchEvent(new CustomEvent('hronika:auth')); } catch (e) { /* старый браузер */ }
      });
    }
    if (!active) return;
    if (typeof window !== 'undefined' && window.fetch) {
      netFetch = window.fetch.bind(window);
      window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : ((input && input.url) || '');
        if (url.indexOf('/api/') === 0) return handleApi(url, init || {});
        return netFetch(input, init);
      };
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
    else install();
  }

  return {
    active: active,
    getKey: getKey,
    isConnected: () => !!getKey(),
    install: install,
    _test: {
      buildMessages, narrationIssues, splitParas, scenePrompt, caption, parseWorld,
      normalizeForm, normalizeWorld, scenarioPrompt, repairPrompt, looksTruncated,
      handleApi: active ? handleApi : null
    }
  };
})();
