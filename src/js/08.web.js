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
  // start.cmd берёт первый свободный порт 8765..8775; все они — локальный
  // сервер, а не хостинг. Иначе на 8766 игра включала веб-режим и молча
  // отдавала ход движку без подключения Pollinations.
  const localServer = /^(127\.0\.0\.1|localhost|\[::1\])$/.test(host) && proto === 'http:' &&
    /^(8765|8766|8767|8768|8769|8770|8771|8772|8773|8774|8775)$/.test(port);
  const active = proto === 'https:' || (proto === 'http:' && !localServer);

  const API = 'https://gen.pollinations.ai';

  const TEXT_MODEL_NAMES = [
    'z-ai/glm-5.3-flash',
    'openai/gpt-5.6-terra',
    'nvidia/nemotron-3.5-lightning'
  ];
  const TEXT_MODELS = [
    { name: 'z-ai/glm-5.3-flash', prompt: 0.1125, completion: 0.375, paid_only: false },
    { name: 'openai/gpt-5.6-terra', prompt: 1.5, completion: 9.0, paid_only: false },
    { name: 'nvidia/nemotron-3.5-lightning', prompt: 0.045, completion: 0.165, paid_only: false }
  ];
  const IMAGE_MODELS = ['openmoss/moss-image', 'black-forest-labs/flux.2-klein-4b', 'tongyi-mai/z-image-turbo'];
  const IMAGE_W = 768, IMAGE_H = 432;

  /* ------------------------------------------------------------
     Словарь веб-адаптера (docs/I18N.md §2, §7).
     RU-значения — прежние строки игры (регресс-режим),
     EN — перевод для основного языка. Через этот словарь идут
     все ошибки/подписи игрока и каркас промптов рассказчика:
     для промпта нужен язык пакета, а I18N.t отдаёт язык интерфейса.
     ------------------------------------------------------------ */
  const WEB = {
    en: {
      'web.err.noKey': 'Connect your Pollinations account with the button in the header',
      'web.err.net': 'No connection to Pollinations: {msg}',
      'web.err.emptyModel': 'The model returned an empty answer',
      'web.err.auth': 'The Pollinations key was rejected (401). Connect your account again.',
      'web.err.balance': 'Not enough Pollen on the Pollinations balance (402). Top up at enter.pollinations.ai or connect your account again.',
      'web.err.models': 'No model answered as the narrator: {last}',
      'web.err.emptyText': 'The model returned empty text',
      'web.err.badBody': 'The request body is not JSON',
      'web.err.noState': 'there is no state yet',
      'web.err.noAction': 'this is not a turn packet: no action',
      'web.err.narrateNoKey': 'Connect your Pollinations account with the button in the header — the narrator will come alive.',
      'web.err.imageNoKey': 'Connect your Pollinations account with the button in the header — frames will come alive.',
      'web.err.retakeNoKey': 'Signing in with Pollinations is required.',
      'web.err.noWorld': 'the world has not started',
      'web.err.nothingRetake': 'there is nothing to retake',
      'web.err.noScenario': 'No scenario questionnaire',
      'web.err.scenarioNoKey': 'A new scenario needs a Pollinations sign-in (the button in the header).',
      'web.err.worldRejected': 'The world did not pass validation',
      'web.err.notImage': 'Pollinations returned something that is not an image: {type}',
      'web.err.emptyFrame': 'Pollinations returned an empty frame',
      'web.err.balanceFrame': 'Not enough Pollen on the Pollinations balance for a frame (402).',
      'web.err.readFrame': 'could not read the frame',
      'web.err.noRoute': 'This endpoint does not exist in the web build',
      'web.err.keyManual': 'In the web build the key is not typed by hand: connect your Pollinations account with the button in the header.',

      'web.msg.unknownPlace': 'an unknown place',
      'web.msg.unknown': 'unknown',
      'web.msg.decide': 'decide yourself',
      'web.msg.noOrigin': 'unknown',
      'web.msg.noTrade': 'no trade',
      'web.msg.none': 'none',
      'web.msg.you': 'You',
      'web.msg.time': 'd.{day} {hour}:{minute}',

      'web.parse.empty': 'The model answer is empty: there is no world JSON',
      'web.parse.truncated': 'The model answer is cut off: the JSON is not closed before the end of the answer (the answer limit was too small)',
      'web.parse.notJson': 'The model answer is not JSON: {err}',
      'web.parse.errUnknown': 'could not parse the answer',
      'web.parse.notObject': 'The model answer is JSON, but not a world object',

      'web.issue.epoch': 'an epoch or date the hero cannot know is named',
      'web.issue.move': "the narrator moves the hero without the player's action",
      'web.issue.speech': 'the narrator speaks for the hero',
      'web.issue.thought': 'the narrator attributes thoughts and decisions to the hero',
      'web.issue.take': 'the narrator takes objects for the hero',
      'web.issue.quote': "the player's line is retold or changed",
      'web.issue.system': 'a system phrase leaked into the prose',
      'web.issue.thoughtSpeech': 'a thought is turned into speech',
      'web.issue.cry': 'the narrator added a shout',
      'web.issue.quietCry': 'quiet speech is turned into a shout',
      'web.issue.cut': 'the answer is cut off',
      'web.issue.quoteOpen': 'an unclosed quotation mark',
      'web.issue.brokenWord': 'the phrase breaks off mid-word',
      'web.issue.name': 'a name the hero does not know yet is used: {name}',

      'web.caption.morning': 'morning',
      'web.caption.day': 'day',
      'web.caption.evening': 'evening',
      'web.caption.night': 'night',
      'web.scene.look': 'looking around',
      'web.scene.move': 'on the road',
      'web.scene.talk': 'in conversation',
      'web.scene.work': 'at work',
      'web.scene.eat': 'eating',
      'web.scene.water': 'drinking water',
      'web.scene.bread': 'eating bread',
      'web.scene.stew': 'eating stew',
      'web.scene.none': 'empty-handed',
      'web.scene.rest': 'resting',
      'web.scene.buy': 'buying',
      'web.scene.sell': 'trading',
      'web.scene.craft': 'at the craft',
      'web.scene.fight': 'a fight',
      'web.scene.flee': 'fleeing',
      'web.scene.hide': 'in hiding',
      'web.scene.take': 'a find',
      'web.scene.offer': 'handing something over',
      'web.scene.react': 'a reaction',

      'web.scen.title': 'Player questionnaire:',
      'web.scen.epoch': '- time and epoch (for atmosphere only): ',
      'web.scen.place': '- place and region: ',
      'web.scen.season': '- season: ',
      'web.scen.tone': '- tone: ',
      'web.scen.order': '- order and power: ',
      'web.scen.names': '- names and speech: ',
      'web.scen.hero': '- hero: name "{name}", age {age}, from "{origin}", trade "{trade}", purse {money} deniers',
      'web.scen.start': '- where the game starts: ',
      'web.scen.brief': '- player wishes: ',
      'web.scen.check': 'Assemble the world from the questionnaire and return only the JSON object on one line. Check yourself: 6-8 places, 6-8 people, 2 landmarks and 2-4 links for every place, all 16 price keys, the introduction is 2-3 paragraphs, the rumours are 8-10 lines, no epoch names. The answer must be complete: if space runs short, shorten the texts, not the structure.',
      'web.scen.retry': 'RETRY: the previous answer was cut off - return the world compactly, on one line, 6 places, 6 people, short desc.',
      'web.scen.prevCut': 'THE PREVIOUS ANSWER WAS CUT OFF: the JSON did not close, the model did not fit into the answer limit. Return the world again compactly: desc up to 120 characters, news - 8 short lines, intro - 2 short paragraphs, landmarks - 2 lines up to 30 characters, all texts short, the JSON on one line and fully closed. Do not cut the structure: 6 places, 6 people, all 16 prices.',
      'web.scen.prevBad': 'The previous answer was not accepted:',
      'web.scen.issuesHead': 'What else was wrong:',
      'web.scen.returnOnly': 'Return only the corrected world JSON object according to the schema. No markdown, no explanations and no text outside the JSON.',

      'web.prompt.actionHead': "## The player's action (the only thing the hero does and says; do not change)",
      'web.prompt.quote': 'The player\'s line, verbatim: "{quote}"',
      'web.prompt.howHead': '## How the player did it (do not change)',
      'web.prompt.modeVolume': 'Mode: {mode}. Volume: {volume}.',
      'web.prompt.mode.speech': 'speech aloud',
      'web.prompt.mode.thought': 'a thought to himself',
      'web.prompt.mode.look': 'observation',
      'web.prompt.mode.action': 'a physical action',
      'web.prompt.vol.silent': 'silently',
      'web.prompt.vol.quiet': 'quietly',
      'web.prompt.vol.normal': 'normal volume',
      'web.prompt.vol.loud': 'loudly',
      'web.prompt.thought': 'This is a thought: nobody hears it, nobody answers it or turns around.',
      'web.prompt.quiet': 'The player spoke quietly: nobody should turn around at a shout.',
      'web.prompt.noCry': 'The player did not shout: do not add a shout, an echo or "heard far away".',
      'web.prompt.whoHead': '## Who you are and where',
      'web.prompt.placeLine': 'Place: {place}. Time: {time}. Scale: {mode}.',
      'web.prompt.placeDesc': 'Place description: {text}',
      'web.prompt.placeDanger': 'Danger of the place: {n}.',
      'web.prompt.body': 'Body: hunger {hunger}, thirst {thirst}, fatigue {fatigue}, health {health}, mood {mood} (the lower, the worse).',
      'web.prompt.money': 'In the purse: {money} deniers.',
      'web.prompt.inv': 'Carrying: {list}.',
      'web.prompt.conditions': 'Conditions: {list}.',
      'web.prompt.nearHead': '## Nearby',
      'web.prompt.person': '- {name}, {role}, attitude {attitude}',
      'web.prompt.personUnknown': '; the hero does not know him - do not use his name',
      'web.prompt.personKnows': '; knows: {list}',
      'web.prompt.personRemembers': '; remembers: {list}',
      'web.prompt.knowHead': '## What the hero knows',
      'web.prompt.words': 'Words: {list}',
      'web.prompt.threadsHead': '## Open threads',
      'web.prompt.engineHead': '## What the engine computed (do not change)',
      'web.prompt.outcome': 'Outcome: {tier}. Turn time: {minutes} minutes.',
      'web.prompt.factsHead': 'Facts:',
      'web.prompt.worldHead': '## What is new in the world (it has already happened)',
      'web.prompt.breakdown': 'Breakdown: {list}',
      'web.prompt.body.hunger': 'hunger',
      'web.prompt.body.thirst': 'thirst',
      'web.prompt.body.fatigue': 'fatigue',
      'web.prompt.body.health': 'health',
      'web.prompt.body.warmth': 'warmth',
      'web.prompt.body.mood': 'mood',
      'web.prompt.bodyChanged': 'The body has changed since the last turn: {list}. Do not speak of the rest of the body: it has not changed.',
      'web.prompt.briefingHead': 'WORLD BRIEFING (the recorded truth, rely on it):',
      'web.prompt.recallHead': 'RECALLED MEMORY (events of this run, selected by people and place):',
      'web.prompt.recallNote': 'If the player asks about the past, rely on these records. What is not in them did not happen: do not invent shared events.',
      'web.prompt.lastTurns': 'LAST TURNS:',
      'web.prompt.turn': 'TURN:',
      'web.prompt.repair': 'THE PREVIOUS ANSWER BROKE THE RULES: {list}. Rewrite this same turn, not repeating the mistakes.',
      'web.prompt.frameAsk': 'Write a dry narrator answer: 1-2 paragraphs, 30-60 words, only the action, the consequence and bodily sensations. Do not describe the surroundings - the frame shows them. Do not contradict the briefing and do not add what is not in the facts.',
      'web.prompt.proseAsk': 'Write a literary narrator answer: 3-5 paragraphs, detailed and deep, draw the setting in words. Do not contradict the briefing and do not add what is not in the facts.',
      'web.prompt.lang': 'Write the answer in English. The epoch and country stay hidden: never name them, neither directly nor by hint.'
    },
    ru: {
      'web.err.noKey': 'Подключите аккаунт Pollinations кнопкой в шапке',
      'web.err.net': 'Нет связи с Pollinations: {msg}',
      'web.err.emptyModel': 'Пустой ответ модели',
      'web.err.auth': 'Ключ Pollinations не принят (401). Подключите аккаунт заново.',
      'web.err.balance': 'На балансе Pollinations не хватает Pollen (402). Пополните баланс на enter.pollinations.ai или подключите аккаунт заново.',
      'web.err.models': 'Рассказчик не ответил ни одной моделью: {last}',
      'web.err.emptyText': 'Модель вернула пустой текст',
      'web.err.badBody': 'Тело запроса — не JSON',
      'web.err.noState': 'состояния ещё нет',
      'web.err.noAction': 'это не пакет хода: нет action',
      'web.err.narrateNoKey': 'Подключите аккаунт Pollinations кнопкой в шапке — рассказчик оживёт.',
      'web.err.imageNoKey': 'Подключите аккаунт Pollinations кнопкой в шапке — кадры оживут.',
      'web.err.retakeNoKey': 'Нужен вход через Pollinations.',
      'web.err.noWorld': 'мир не начат',
      'web.err.nothingRetake': 'нечего переснимать',
      'web.err.noScenario': 'Нет анкеты сценария',
      'web.err.scenarioNoKey': 'Для нового сценария нужен вход через Pollinations (кнопка в шапке).',
      'web.err.worldRejected': 'Мир не прошёл проверку',
      'web.err.notImage': 'Pollinations вернул не картинку: {type}',
      'web.err.emptyFrame': 'Pollinations вернул пустой кадр',
      'web.err.balanceFrame': 'На балансе Pollinations не хватает Pollen для кадра (402).',
      'web.err.readFrame': 'не удалось прочитать кадр',
      'web.err.noRoute': 'В веб-режиме этой ручки нет',
      'web.err.keyManual': 'В веб-версии ключ не вводят вручную: подключите аккаунт Pollinations кнопкой в шапке.',

      'web.msg.unknownPlace': 'неизвестное место',
      'web.msg.unknown': 'неизвестно',
      'web.msg.decide': 'решай сам',
      'web.msg.noOrigin': 'неизвестно',
      'web.msg.noTrade': 'без ремесла',
      'web.msg.none': 'нет',
      'web.msg.you': 'Вы',
      'web.msg.time': 'д.{day} {hour}:{minute}',

      'web.parse.empty': 'Ответ модели пуст: JSON-объекта мира нет',
      'web.parse.truncated': 'Ответ модели обрезан: JSON не закрыт до конца ответа (не хватило лимита ответа модели)',
      'web.parse.notJson': 'Ответ модели — не JSON: {err}',
      'web.parse.errUnknown': 'не удалось разобрать',
      'web.parse.notObject': 'Ответ модели — JSON, но не объект мира',

      'web.issue.epoch': 'названа эпоха/дата, которых герой не знает',
      'web.issue.move': 'рассказчик сам передвигает героя',
      'web.issue.speech': 'рассказчик сам говорит за героя',
      'web.issue.thought': 'рассказчик приписывает герою мысли и решения',
      'web.issue.take': 'рассказчик сам берёт предметы за героя',
      'web.issue.quote': 'реплика игрока пересказана или изменена',
      'web.issue.system': 'в прозу попала системная фраза',
      'web.issue.thoughtSpeech': 'мысль превращена в речь',
      'web.issue.cry': 'рассказчик добавил крик',
      'web.issue.quietCry': 'тихая речь превращена в крик',
      'web.issue.cut': 'ответ оборван',
      'web.issue.quoteOpen': 'незакрытая кавычка',
      'web.issue.brokenWord': 'фраза обрывается на полуслове',
      'web.issue.name': 'названо имя, которого герой ещё не знает: {name}',

      'web.caption.morning': 'утро',
      'web.caption.day': 'день',
      'web.caption.evening': 'вечер',
      'web.caption.night': 'ночь',
      'web.scene.look': 'осмотр',
      'web.scene.move': 'дорога',
      'web.scene.talk': 'разговор',
      'web.scene.work': 'работа',
      'web.scene.eat': 'еда',
      'web.scene.water': 'питьё',
      'web.scene.bread': 'хлеб',
      'web.scene.stew': 'похлёбка',
      'web.scene.none': 'пустые руки',
      'web.scene.rest': 'сон',
      'web.scene.buy': 'покупка',
      'web.scene.sell': 'торг',
      'web.scene.craft': 'ремесло',
      'web.scene.fight': 'драка',
      'web.scene.flee': 'бегство',
      'web.scene.hide': 'укрытие',
      'web.scene.take': 'находка',
      'web.scene.offer': 'передача',
      'web.scene.react': 'реакция',

      'web.scen.title': 'Анкета игрока:',
      'web.scen.epoch': '- время и эпоха (только для атмосферы): ',
      'web.scen.place': '- место и край: ',
      'web.scen.season': '- время года: ',
      'web.scen.tone': '- тон: ',
      'web.scen.order': '- порядки и власть: ',
      'web.scen.names': '- имена и говор: ',
      'web.scen.hero': '- герой: имя «{name}», возраст {age}, откуда «{origin}», ремесло «{trade}», в кошеле {money} денье',
      'web.scen.start': '- с чего начинается игра: ',
      'web.scen.brief': '- пожелания игрока: ',
      'web.scen.check': 'Собери мир по анкете и верни только JSON-объект одной строкой. Проверь себя: мест 6–8, людей 6–8, у каждого места 2 приметы и 2–4 связи, цены — все 16 ключей, вступление — 2–3 абзаца, слухи — 8–10 строк, названий эпохи нет. Ответ должен быть закончен: если не хватает места — сокращай тексты, а не структуру.',
      'web.scen.retry': 'ПОВТОРНЫЙ ЗАХОД: прошлый ответ оборвался — верни мир компактно, одной строкой, 6 мест, 6 людей, короткие desc.',
      'web.scen.prevCut': 'ПРЕДЫДУЩИЙ ОТВЕТ ОБРЕЗАН: JSON не закрылся, модель не уложилась в лимит ответа. Верни мир заново компактно: desc ≤ 120 символов, news — 8 коротких строк, intro — 2 коротких абзаца, landmarks — по 2 строки до 30 символов, все тексты короткие, JSON одной строкой и полностью закрытый. Структуру не сокращай: мест 6, людей 6, цены все 16.',
      'web.scen.prevBad': 'Предыдущий ответ не принят:',
      'web.scen.issuesHead': 'Что ещё было не так:',
      'web.scen.returnOnly': 'Верни заново ТОЛЬКО исправленный JSON-объект мира по схеме. Без markdown, без пояснений и без текста вне JSON.',

      'web.prompt.actionHead': '## Действие игрока (единственное, что делает и говорит герой; менять нельзя)',
      'web.prompt.quote': 'Реплика игрока дословно: «{quote}»',
      'web.prompt.howHead': '## Как игрок это сделал (не менять)',
      'web.prompt.modeVolume': 'Режим: {mode}. Громкость: {volume}.',
      'web.prompt.mode.speech': 'речь вслух',
      'web.prompt.mode.thought': 'мысль про себя',
      'web.prompt.mode.look': 'наблюдение',
      'web.prompt.mode.action': 'физическое действие',
      'web.prompt.vol.silent': 'беззвучно',
      'web.prompt.vol.quiet': 'тихо',
      'web.prompt.vol.normal': 'обычная громкость',
      'web.prompt.vol.loud': 'громко',
      'web.prompt.thought': 'Это мысль: её никто не слышит, никто на неё не отвечает и не оборачивается.',
      'web.prompt.quiet': 'Игрок говорил тихо: никто не должен оборачиваться на крик.',
      'web.prompt.noCry': 'Игрок не кричал: не добавляй крик, эхо и «слышно далеко».',
      'web.prompt.whoHead': '## Кто вы и где',
      'web.prompt.placeLine': 'Место: {place}. Время: {time}. Масштаб: {mode}.',
      'web.prompt.placeDesc': 'Описание места: {text}',
      'web.prompt.placeDanger': 'Опасность места: {n}.',
      'web.prompt.body': 'Тело: голод {hunger}, жажда {thirst}, усталость {fatigue}, здоровье {health}, дух {mood} (чем меньше, тем хуже).',
      'web.prompt.money': 'В кошеле: {money} денье.',
      'web.prompt.inv': 'При себе: {list}.',
      'web.prompt.conditions': 'Состояния: {list}.',
      'web.prompt.nearHead': '## Рядом',
      'web.prompt.person': '- {name}, {role}, отношение {attitude}',
      'web.prompt.personUnknown': '; герой его не знает — имени не называй',
      'web.prompt.personKnows': '; знает: {list}',
      'web.prompt.personRemembers': '; помнит: {list}',
      'web.prompt.knowHead': '## Что герой знает',
      'web.prompt.words': 'Слова: {list}',
      'web.prompt.threadsHead': '## Открытые нити',
      'web.prompt.engineHead': '## Что посчитал движок (менять нельзя)',
      'web.prompt.outcome': 'Исход: {tier}. Время хода: {minutes} минут.',
      'web.prompt.factsHead': 'Факты:',
      'web.prompt.worldHead': '## Что нового в мире (это уже случилось)',
      'web.prompt.breakdown': 'Разбор: {list}',
      'web.prompt.body.hunger': 'голод',
      'web.prompt.body.thirst': 'жажда',
      'web.prompt.body.fatigue': 'усталость',
      'web.prompt.body.health': 'здоровье',
      'web.prompt.body.warmth': 'тепло',
      'web.prompt.body.mood': 'дух',
      'web.prompt.bodyChanged': 'Тело изменилось с прошлого хода: {list}. Об остальном теле не говори: оно не менялось.',
      'web.prompt.briefingHead': 'БРИФИНГ МИРА (записанная правда, опирайся на него):',
      'web.prompt.recallHead': 'НАЙДЕННАЯ ПАМЯТЬ (события этого прохождения, отобраны по людям и месту):',
      'web.prompt.recallNote': 'Если игрок спрашивает о прошлом, опирайся на эти записи. Чего в них нет — того не было: не выдумывай совместных событий.',
      'web.prompt.lastTurns': 'ПОСЛЕДНИЕ ХОДЫ:',
      'web.prompt.turn': 'ХОД:',
      'web.prompt.repair': 'ПРЕДЫДУЩИЙ ОТВЕТ НАРУШИЛ ПРАВИЛА: {list}. Перепиши этот же ход заново, не повторяя ошибок.',
      'web.prompt.frameAsk': 'Напиши сухой ответ рассказчика: 1–2 абзаца, 30–60 слов, только действие, следствие и телесные ощущения. Окружение не описывай — его показывает кадр. Не противоречь брифингу и не добавляй того, чего в фактах нет.',
      'web.prompt.proseAsk': 'Напиши литературный ответ рассказчика: 3–5 абзацев, подробно и глубоко, обстановку рисуй текстом. Не противоречь брифингу и не добавляй того, чего в фактах нет.',
      'web.prompt.lang': 'Пиши по-русски. Эпоха и страна скрыты: не называй их ни прямо, ни намёком.'
    }
  };
  I18N.add(WEB);

  /* Язык: явный код → иначе язык интерфейса (у I18N дефолт en). */
  const LANGS = ['en', 'ru'];
  function normLang(value) {
    const v = String(value == null ? '' : value).trim().toLowerCase();
    if (LANGS.indexOf(v) >= 0) return v;
    if (/^ru[-_]/.test(v) || v === 'russian' || v === 'русский') return 'ru';
    if (/^en[-_]/.test(v) || v === 'english') return 'en';
    return '';
  }
  function reqLang(value) {
    const given = normLang(value);
    if (given) return given;
    try {
      if (typeof I18N !== 'undefined' && I18N && typeof I18N.lang === 'function') return normLang(I18N.lang()) || 'en';
    } catch (e) { /* без I18N — английский */ }
    return 'en';
  }
  const T = (key, vars) => I18N.t(key, vars);
  function tr(lang, key, vars) {
    const l = lang === 'ru' ? 'ru' : 'en';
    let s = (WEB[l] && WEB[l][key] != null) ? WEB[l][key] : null;
    if (s == null && WEB.en[key] != null) s = WEB.en[key];
    if (s == null) s = I18N.t(key);
    if (vars) Object.keys(vars).forEach(k => { s = String(s).split('{' + k + '}').join(String(vars[k])); });
    return s;
  }
  /* Подпись-слово из словаря: нет ключа → само значение (прежнее поведение). */
  function word(lang, prefix, value) {
    const key = prefix + String(value);
    const set = WEB[lang] || WEB.en;
    return set[key] != null ? set[key] : String(value);
  }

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
  const SYSTEM_PROMPT_FRAME_RU = (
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
  const SYSTEM_PROMPT_PROSE_RU = (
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

  const SYSTEM_PROMPT_FRAME_EN = (
    'You are the voice of the world in a historical simulation. The turn frame is already drawn and shows ' +
    'the setting: light, people, things, weather. Do not describe the surroundings — they are visible. ' +
    'Your work is a short, dry protocol of the turn: what the hero did, what came of it, what he now knows ' +
    'or feels in his body. ' +
    'The epoch and country stay hidden: the player knows neither the age, nor the city, nor the country, ' +
    'and you never name them — neither directly nor by hint. ' +
    'Write in English, in the second person, in the present tense. One or two paragraphs, 30–60 words. ' +
    'Short phrases: action, consequence, bodily sensation. No landscapes, metaphors, comparisons or epithets, ' +
    'no inner monologues or reasoning. ' +
    'Forbidden: changing numbers, time, money, objects, the state of the body or relationships; introducing ' +
    'new people, events or finds; offering choices, hinting at or judging the player\'s moves; explaining ' +
    'the rules of the game; describing what the hero cannot know. Engine facts are authoritative: never ' +
    'contradict them. Do not attribute words, thoughts or decisions to the hero. ' +
    'Render the locals\' speech as unintelligible: sound, pace, gesture, face. ' +
    'The hero does and says only what the player wrote: do not move him, do not make him enter, sit, ' +
    'decide or answer. If the player said a line, quote it verbatim and show only the reaction; do not ' +
    'retell it or change its manner. Do not repeat the state of the body if it has not changed: mention ' +
    'a symptom once and show its consequence. Call strangers by role or appearance until the hero knows ' +
    'a name. No meta phrases, system phrases, instructions or hints. Do not end with a question.'
  );
  const SYSTEM_PROMPT_PROSE_EN = (
    'You are the voice of the world in a historical simulation. You are not a host and not an author: ' +
    'the outcome of the turn is already computed by the engine, and the briefing records what happened. ' +
    'That is the truth; it cannot be changed. Engine facts are authoritative: never contradict them. ' +
    'Your work is to describe how the person in the hero\'s body lives through it: what he sees, hears, ' +
    'feels, who is near and how they behave. ' +
    'There is no frame: the world exists only in your text, so you draw the setting — in detail, densely, ' +
    'bodily: light and cold, smells, sounds, the weight of things, the texture of walls, wet cloth, wood, hands. ' +
    'The epoch and country stay hidden: the player knows neither the age, nor the city, nor the country, ' +
    'and you never name them — neither directly nor by hint. ' +
    'Write in English, in the second person, in the present tense, 3–5 paragraphs, without lists, headings ' +
    'or markdown. ' +
    'Forbidden: changing numbers, time, money, objects, the state of the body or relationships; introducing ' +
    'new people, events or finds; offering choices, hinting at or judging the player\'s moves; explaining ' +
    'the rules of the game; describing what the hero cannot know — other people\'s thoughts, secret motives, ' +
    'what happens in other places. ' +
    'Do not attribute words, thoughts or decisions to the hero that he did not utter. ' +
    'Render the locals\' speech as unintelligible: sound, pace, intonation, gestures, face; only the words ' +
    'the hero has already learned can be understood. Restrained, without pathos or lectures about the epoch. ' +
    'The hero does and says only what the player wrote: do not move him, do not make him enter, sit, ' +
    'decide or answer. If the player said a line, quote it verbatim and show only the reaction; do not ' +
    'retell it or change its manner. Do not repeat the state of the body if it has not changed: mention ' +
    'a symptom once and show its consequence. Call strangers by role or appearance until the hero knows ' +
    'a name. No meta phrases, system phrases, instructions or hints. Do not end with a question.'
  );

  /* Язык промпта — из пакета (packet.lang), иначе язык интерфейса. */
  function systemPrompt(variant, lang) {
    const ru = lang === 'ru';
    if (variant === 'frame') return ru ? SYSTEM_PROMPT_FRAME_RU : SYSTEM_PROMPT_FRAME_EN;
    return ru ? SYSTEM_PROMPT_PROSE_RU : SYSTEM_PROMPT_PROSE_EN;
  }

  const MOVE_VERBS = '(?:идёшь|идешь|идёте|идете|входишь|входите|выходишь|выходите|направляешься|направляетесь|' +
    'подходишь|подходите|садишься|садитесь|встаёшь|встаёте|берёшь|берёте|поворачиваешь|' +
    'поворачиваетесь|отходишь|отходите|шагаешь|шагаете|спускаешься|спускаетесь|поднимаешься|поднимаетесь)';
  const SPEECH_VERBS = '(?:говоришь|говорите|отвечаешь|отвечаете|спрашиваешь|спрашиваете|произносишь|произносите|' +
    'кричишь|кричите|зовёшь|зовете|зовёте)';
  const THINK_VERBS = '(?:решаешь|решаете|понимаешь|понимаете|думаешь|думаете|вспоминаешь|вспоминаете|осознаёшь|осознаете)';
  const SYSTEM_PHRASES = /(время пошло|поле для действия|мир ответит|это симуляция|правила игры|ваш ход|вариант[ыа]? действия|выберите действие)/i;

  /* EN-правила (docs/I18N.md §5): эпоха, управление героем, системные фразы.
     Эпоха ловится по словам, а не по кириллическим корням; 14xx — век,
     но не сумма («1400 deniers» не считается датой). */
  const EN_MOVE_VERBS = '(?:walk|go|enter|leave|step|head|approach|move)';
  const EN_SPEECH_VERBS = '(?:say|speak|answer|ask|tell|reply|shout)';
  const EN_THINK_VERBS = '(?:think|decide|realise|realize|remember|understand)';
  const EN_TAKE_VERBS = '(?:take|grab|pick)';
  const EN_SYSTEM_PHRASES = /(time has come|field for action|the world will answer|this is a simulation|game rules|your turn|choose an action|action options|no action taken)/i;
  const EN_EPOCH = /(centur(?:y|ies)|medieval|middle ages|antiquit|Flanders|Flemish|Ghent|Bruges|\b1[3-5]\d\d\b(?![^.]{0,24}(?:deniers?|pence|shillings?|marks?|pounds?)))/i;

  function leadEn(verbs) {
    return new RegExp('(?:^|[^a-z])you\\s+(?:' + verbs + ')\\b', 'i');
  }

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
    const lang = reqLang(packet.lang);
    const L = (key, vars) => tr(lang, key, vars);
    const variant = narratorVariant(packet);
    const memory = packet.memory || {};
    const place = memory['место'] || {};
    const parts = [];
    const actionText = String(packet.action || '');
    parts.push(L('web.prompt.actionHead'));
    parts.push('«' + actionText + '»');
    const quote = quoteOf(actionText);
    if (quote) parts.push(L('web.prompt.quote', { quote: quote }));
    const mode = packet.input_mode || 'action';
    const volume = packet.volume || 'normal';
    parts.push(L('web.prompt.howHead'));
    parts.push(L('web.prompt.modeVolume', {
      mode: word(lang, 'web.prompt.mode.', mode),
      volume: word(lang, 'web.prompt.vol.', volume)
    }));
    if (mode === 'thought') parts.push(L('web.prompt.thought'));
    else if (volume === 'quiet') parts.push(L('web.prompt.quiet'));
    else if (volume !== 'loud') parts.push(L('web.prompt.noCry'));

    parts.push(L('web.prompt.whoHead'));
    parts.push(L('web.prompt.placeLine', {
      place: place['имя'] || packet.place || L('web.msg.unknown'),
      time: packet.time || '?',
      mode: packet.mode || '?'
    }));
    if (place['описание']) parts.push(L('web.prompt.placeDesc', { text: cut(place['описание'], 400) }));
    if (place['опасность'] != null && place['опасность'] !== '?') {
      parts.push(L('web.prompt.placeDanger', { n: place['опасность'] }));
    }
    const state = packet.state || {};
    if (state.needs) {
      const n = state.needs;
      parts.push(L('web.prompt.body', {
        hunger: n.hunger, thirst: n.thirst, fatigue: n.fatigue, health: n.health, mood: n.mood
      }));
    }
    if (state.money != null) parts.push(L('web.prompt.money', { money: state.money }));
    if (state.inv && state.inv.length) parts.push(L('web.prompt.inv', { list: state.inv.map(String).join(', ') }));
    if (state.conditions && state.conditions.length) parts.push(L('web.prompt.conditions', { list: state.conditions.map(String).join(', ') }));

    const nearby = memory['рядом'] || [];
    if (nearby.length) {
      parts.push(L('web.prompt.nearHead'));
      nearby.forEach(person => {
        let line = L('web.prompt.person', {
          name: person['имя'], role: person['роль'], attitude: person['отношение']
        });
        if (person['знаком'] === false) line += L('web.prompt.personUnknown');
        if (person['знает']) line += L('web.prompt.personKnows', { list: person['знает'].map(String).join('; ') });
        if (person['помнит']) line += L('web.prompt.personRemembers', { list: person['помнит'].map(String).join('; ') });
        parts.push(line);
      });
    }

    const knowledge = memory['знания'] || {};
    if ((knowledge['слова'] && knowledge['слова'].length) || (knowledge['факты'] && knowledge['факты'].length)) {
      parts.push(L('web.prompt.knowHead'));
      if (knowledge['слова'] && knowledge['слова'].length) {
        parts.push(L('web.prompt.words', { list: knowledge['слова'].map(String).join(', ') }));
      }
      (knowledge['факты'] || []).forEach(fact => parts.push('- ' + cut(fact, 300)));
    }

    if (memory['нити'] && memory['нити'].length) {
      parts.push(L('web.prompt.threadsHead'));
      memory['нити'].forEach(item => parts.push('- ' + cut(item, 260)));
    }

    const facts = packet.facts || [];
    parts.push(L('web.prompt.engineHead'));
    parts.push(L('web.prompt.outcome', { tier: packet.tier || '?', minutes: packet.minutes || '?' }));
    if (facts.length) {
      parts.push(L('web.prompt.factsHead'));
      facts.forEach(fact => parts.push('- ' + cut(factLine(fact), 400)));
    }
    const world = facts.filter(f => f && typeof f === 'object' && f.t === 'world');
    if (world.length) {
      parts.push(L('web.prompt.worldHead'));
      world.forEach(fact => parts.push('- ' + cut(factLine(fact), 300)));
    }
    if (packet.breakdown && packet.breakdown.length) {
      parts.push(L('web.prompt.breakdown', { list: packet.breakdown.map(String).join('; ') }));
    }
    const delta = packet.delta || {};
    const changes = [];
    Object.keys(delta).forEach(k => {
      const v = parseInt(delta[k], 10);
      if (isFinite(v) && v) changes.push(word(lang, 'web.prompt.body.', k) + ' ' + (v > 0 ? '+' : '') + v);
    });
    if (changes.length) {
      parts.push(L('web.prompt.bodyChanged', { list: changes.join(', ') }));
    }

    const user = parts.join('\n');
    const briefing = cut(packet.briefing || '', 7000);
    const history = packet.history || [];
    const tail = [];
    history.slice(-4).forEach(entry => {
      tail.push('- ' + (entry['штамп'] || '') + ': ' + cut(entry['текст'] || '', 300));
    });
    const content = [];
    if (briefing) content.push(L('web.prompt.briefingHead') + '\n' + briefing);
    if (packet.recall && packet.recall.length) {
      const rows = packet.recall.slice(-6).map(item =>
        '- ' + (item['когда'] || '') + ' · ' + (item['место'] || '—') + ' · ' + (item['кто'] || '—') +
        ': ' + cut(item['что'] || '', 200));
      content.push(L('web.prompt.recallHead') + '\n' + rows.join('\n') + '\n' + L('web.prompt.recallNote'));
    }
    if (tail.length) content.push(L('web.prompt.lastTurns') + '\n' + tail.join('\n'));
    content.push(L('web.prompt.turn') + '\n' + user);
    if (packet.repair) {
      content.push(L('web.prompt.repair', { list: packet.repair.map(String).join('; ') }));
    }
    if (variant === 'frame') content.push(L('web.prompt.frameAsk'));
    else content.push(L('web.prompt.proseAsk'));
    /* Язык ответа и скрытая эпоха — в каждом запросе, а не только в system. */
    content.push(L('web.prompt.lang'));
    return [
      { role: 'system', content: systemPrompt(variant, lang) },
      { role: 'user', content: content.join('\n\n') }
    ];
  }

  function narrationIssues(packet, paras) {
    packet = packet || {};
    const lang = reqLang(packet.lang);
    const isEn = lang === 'en';
    const text = (paras || []).join(' ');
    const low = text.toLowerCase();
    const action = String(packet.action || '');
    const intent = packet.intent || '';
    const issues = [];
    const say = (key, vars) => issues.push(tr(lang, key, vars));

    /* Эпоха и дата — EN-правило; RU-правила остаются прежними. */
    if (isEn && EN_EPOCH.test(text)) say('web.issue.epoch');

    if (isEn) {
      if (leadEn(EN_MOVE_VERBS).test(low)) {
        const moves = ['move', 'flee', 'hide'].indexOf(intent) >= 0 ||
          new RegExp(EN_MOVE_VERBS, 'i').test(action);
        if (!moves) say('web.issue.move');
      }
      if (leadEn(EN_SPEECH_VERBS).test(low)) {
        if (intent !== 'talk' && !quoteOf(action)) say('web.issue.speech');
      }
      if (leadEn(EN_THINK_VERBS).test(low)) say('web.issue.thought');
      if (new RegExp('(?:^|[^a-z])you\\s+' + EN_TAKE_VERBS, 'i').test(low)) {
        if (['take', 'buy', 'craft', 'work'].indexOf(intent) < 0) say('web.issue.take');
      }
    } else {
      if (leadRe(MOVE_VERBS).test(low)) {
        if (intent !== 'move' && intent !== 'flee' && intent !== 'hide' && !new RegExp(MOVE_VERBS, 'i').test(action.toLowerCase())) {
          say('web.issue.move');
        }
      }
      if (leadRe(SPEECH_VERBS).test(low)) {
        if (intent !== 'talk' && !quoteOf(action)) say('web.issue.speech');
      }
      if (leadRe(THINK_VERBS).test(low)) say('web.issue.thought');
      if (new RegExp('(?:^|[^а-яёa-z])(?:вы|ты)\\s+(?:берёшь|берете|берёте|хватаешь|хватаете)', 'i').test(low)) {
        if (['take', 'buy', 'craft', 'work'].indexOf(intent) < 0) say('web.issue.take');
      }
    }

    const quote = quoteOf(action);
    if (quote) {
      const first = quote.toLowerCase().split(/\s+/).slice(0, 3).join(' ');
      if (first && low.indexOf(first) < 0) say('web.issue.quote');
    }

    if (isEn ? EN_SYSTEM_PHRASES.test(text) : SYSTEM_PHRASES.test(text)) say('web.issue.system');

    const mode = packet.input_mode || 'action';
    const volume = packet.volume || 'normal';
    if (mode === 'thought' && (isEn
      ? leadEn('(?:say|speak|ask|answer|shout|whisper|tell|reply)').test(low)
      : new RegExp('(?:^|[^а-яёa-z])(?:вы|ты)\\s+(?:говорите|сказали|спрашиваете|кричите|произносите|зовёте|зовете)', 'i').test(low))) {
      say('web.issue.thoughtSpeech');
    }
    if (isEn) {
      if (volume !== 'loud' && /(louder than|across the whole|heard far away|(?:^|[^a-z])you\s+(?:shout|yell|scream|bellow|roar))/i.test(low)) {
        say('web.issue.cry');
      }
      if (volume === 'quiet' && /(?:^|[^a-z])you\s+(?:shout|yell|scream)/i.test(low)) {
        say('web.issue.quietCry');
      }
    } else {
      if (volume !== 'loud' && /(громче, чем|на весь|слышно далеко|кричит|заорал|орёт|орал)/i.test(low)) {
        say('web.issue.cry');
      }
      if (volume === 'quiet' && /(громко|крикнул|заорал|на весь)/i.test(low)) {
        say('web.issue.quietCry');
      }
    }

    const tail = text.trim();
    if (tail && !/[.!?…»"]$/.test(tail)) say('web.issue.cut');
    const openQuote = isEn
      ? (text.match(/"/g) || []).length % 2 === 1
      : (text.match(/«/g) || []).length !== (text.match(/»/g) || []).length;
    if (openQuote) say('web.issue.quoteOpen');
    if (/(^|\s)[а-яёА-ЯЁ]{1,2}$/.test(tail) || (isEn && /(^|\s)[A-Za-z]{1,2}$/.test(tail))) say('web.issue.brokenWord');

    ((packet.memory || {})['рядом'] || []).forEach(person => {
      const name = String(person['имя'] || '');
      if (!name) return;
      const known = person['известно_имя'] != null ? person['известно_имя'] : person['знаком'];
      if (!known && text.indexOf(name) >= 0 && action.indexOf(name) < 0) {
        say('web.issue.name', { name: name });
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
    if (!key) throw new WebErr(409, T('web.err.noKey'));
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
      throw new WebErr(0, T('web.err.net', { msg: (e && e.message) || e }));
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
    if (!content) throw new WebErr(502, T('web.err.emptyModel'));
    return content;
  }

  async function chat(messages, key, maxTokens, signal, models) {
    if (!key) throw new WebErr(409, T('web.err.noKey'));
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
        if (status === 401) throw new WebErr(401, T('web.err.auth'));
        if (status === 402) sawNoBalance = true;
        errors.push(model + ' — ' + (status || '?') + ' ' + ((e && e.message) || e));
      }
    }
    if (sawNoBalance) {
      throw new WebErr(402, T('web.err.balance'));
    }
    const last = errors[errors.length - 1] || '';
    throw new WebErr(502, T('web.err.models', { last: last.slice(0, 300) }));
  }

  async function narrate(packet, signal) {
    const variant = narratorVariant(packet);
    const limit = variant === 'frame' ? 260 : 900;
    const key = getKey();
    const result = await chat(buildMessages(packet), key, limit, signal);
    let paragraphs = splitParas(result.text);
    if (!paragraphs.length) throw new WebErr(502, T('web.err.emptyText'));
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
  // Канон и сгенерированные миры одеваются по-разному: современный герой в
  // ветровке уместен только в исходном мире, иначе визуал тянет любой сеттинг
  // к позднему средневековью (аудит 19.12.2026, §5).
  const CANON_WV = 'cloth-town-1';
  const IMAGE_STYLE = 'oil painting, {palette} palette, rough brushwork, ' +
    'late medieval northern town, wool, mud and cold overcast light, ' +
    'period clothing and props, natural imperfect detail, ' +
    'no text, no lettering, no watermark, no modern objects';
  const IMAGE_STYLE_ANY = 'oil painting, {palette} palette, rough brushwork, ' +
    'the world of the scene, clothing and props of its place and time, ' +
    'natural imperfect detail, no text, no lettering, no watermark';
  const HERO_LOOK = 'modern young man in a thin dark windbreaker, dark jeans, grey running shoes, ' +
    'short hair, no hat; visibly out of place among people in medieval wool';
  const HERO_LOOK_ANY = 'a lone traveller in simple clothes that belong to this world, ' +
    'unremarkable appearance, no anachronistic props';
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
  function clockWord(hour) {
    hour = parseInt(hour, 10);
    if (!isFinite(hour)) return '';
    if (hour >= 5 && hour < 10) return 'dawn light';
    if (hour >= 10 && hour < 17) return 'daylight';
    if (hour >= 17 && hour < 21) return 'evening light';
    return 'night, torchlight';
  }

  function daypart(hour, lang) {
    hour = parseInt(hour, 10);
    if (!isFinite(hour)) return '';
    lang = reqLang(lang);
    if (hour >= 5 && hour < 12) return tr(lang, 'web.caption.morning');
    if (hour >= 12 && hour < 17) return tr(lang, 'web.caption.day');
    if (hour >= 17 && hour < 21) return tr(lang, 'web.caption.evening');
    return tr(lang, 'web.caption.night');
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
    const canonWorld = !full.wv || String(full.wv) === CANON_WV;
    let look = canonWorld ? HERO_LOOK : HERO_LOOK_ANY;
    if (names.indexOf('Плащ') >= 0 || /(^|[^a-z])cloak/i.test(names)) look += ', with a coarse wool cloak over the modern clothes';
    if (names.indexOf('Башмаки') >= 0 || /(^|[^a-z])shoes?/i.test(names)) look += ', in plain leather shoes';
    bits.push('hero: ' + look);
    if (place.en) bits.push('setting: ' + place.en);
    else {
      const placeName = (memory['место'] || {})['имя'] || '';
      if (placeName) bits.push('setting: ' + placeName);
    }
    if (place.not) bits.push('avoid: ' + place.not);
    if (visual.visual_negative_en) bits.push('avoid: ' + visual.visual_negative_en);
    // Еда и питьё не должны тонуть в случайных «товарах»: модель принимает
    // такую подсказку за разрешение дорисовать хлеб, миску и стакан.
    const focus = visual.eat_kind
      ? (visual.eat_kind === 'water'
        ? "the hero's hands and mouth, water only"
        : "the hero's hands and the food he actually holds")
      : pick(FOCUS, rnd);
    bits.push('focus: ' + focus);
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
    bits.push((canonWorld ? IMAGE_STYLE : IMAGE_STYLE_ANY).replace('{palette}', pick(PALETTES, rnd)));
    return { prompt: bits.filter(Boolean).join(', '), width: IMAGE_W, height: IMAGE_H, seed: seed };
  }

  function caption(packet) {
    packet = packet || {};
    const lang = reqLang(packet.lang);
    const memory = packet.memory || {};
    const place = (memory['место'] || {})['имя'] || packet.place || tr(lang, 'web.msg.unknownPlace');
    const clock = (packet.full || {}).clock || {};
    const part = daypart(clock.hour, lang);
    const visual = packet.visual || {};
    const sceneKey = packet.intent === 'eat' && visual.eat_kind ? visual.eat_kind : (packet.intent || '');
    const scene = (WEB[lang] && WEB[lang]['web.scene.' + sceneKey]) || '';
    const tail = [part, scene].filter(Boolean).join(', ');
    let base = tail ? (place + '. ' + tail) : String(place);
    const visualText = (visual.visual_action_ru || visual.visual_action_en || '');
    if (visualText && tail.indexOf(visualText) < 0) base += '. ' + visualText.charAt(0).toUpperCase() + visualText.slice(1);
    return base;
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error(T('web.err.readFrame')));
      fr.readAsDataURL(blob);
    });
  }

  async function compressImage(blob) {
    try {
      if (typeof createImageBitmap === 'function') {
        const bmp = await createImageBitmap(blob);
        const canvas = document.createElement('canvas');
            // Превью для хранения: 480×270, q0.6 (P1-3). Полный кадр в сейве не нужен.
        const ratio = Math.min(1, 480 / bmp.width, 270 / bmp.height);
        canvas.width = Math.max(1, Math.round(bmp.width * ratio));
        canvas.height = Math.max(1, Math.round(bmp.height * ratio));
        canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
        if (bmp.close) bmp.close();
        return canvas.toDataURL('image/jpeg', 0.6);
      }
    } catch (e) { /* идём запасным путём */ }
    return blobToDataURL(blob);
  }

  async function generateImage(prompt, width, height, seed, signal) {
    const key = getKey();
    if (!key) throw new WebErr(409, T('web.err.noKey'));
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
      throw new WebErr(0, T('web.err.net', { msg: (e && e.message) || e }));
    }
    if (!res.ok) {
      const msg = await readError(res);
      if (res.status === 402) throw new WebErr(402, T('web.err.balanceFrame'));
      throw new WebErr(res.status, msg);
    }
    const type = res.headers.get('content-type') || '';
    if (!/^image\//i.test(type)) throw new WebErr(502, T('web.err.notImage', { type: type }));
    const blob = await res.blob();
    if (blob.size < 1000) throw new WebErr(502, T('web.err.emptyFrame'));
    let dataUrl = await compressImage(blob);
    // P1-3: в состояние идёт короткая ссылка, сам кадр — в отдельное хранилище.
    if (typeof FRAMES !== 'undefined' && FRAMES.capture) {
      try { dataUrl = await FRAMES.capture(dataUrl); } catch (e) { /* остаёмся на data:URL */ }
    }
    return { image: dataUrl, model: IMAGE_MODELS.join(','), seed: seed };
  }

  /* ---------- сценарий (сборка мира моделью в браузере) ---------- */
  const SCEN_SYSTEM_PROMPT_RU = (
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
  const SCEN_COMPACT_EXTRA_RU = (
    '\n\nКОМПАКТНЫЙ РЕЖИМ (место ответа ограничено, прошлый ответ оборвался): ' +
    'мест ровно 6, людей ровно 6, desc — 40–120 символов, intro — ровно 2 абзаца по ' +
    '100–300 символов, news — ровно 8 строк по 10–80 символов, landmarks — ровно по 2 ' +
    'строки до 30 символов, knows и wants — ровно по 1 короткому пункту, tags — ровно 1 ' +
    'слово, work — только у 2–3 мест, у остальных null. JSON одной строкой, без ' +
    'отступов. Не жертвуй структурой: 6 мест, 6 людей и все 16 цен обязательны.'
  );
  const SCEN_SCHEMA_TEXT_RU = (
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

  /* EN-зеркало сценария: промпт уходит модели на языке запроса (EN default). */
  const SCEN_SYSTEM_PROMPT_EN = (
    'You are the world-builder for a historical simulation game. From the player questionnaire ' +
    'you assemble, once, the tables of a small local world and return exactly one JSON object.\n' +
    'Rules:\n' +
    '1. The answer is only a JSON object: no markdown, no ```, no explanations before or after.\n' +
    '2. Save space: write the JSON on one line, without indentation and extra spaces; ' +
    'descriptions are one short sentence; do not repeat anything.\n' +
    '3. Keys and strings in double quotes, numbers as numbers, empty values as null.\n' +
    '4. Hidden epoch: the player must not learn the time or the place. In displayed strings ' +
    '(title, name, short, desc, intro, news, landmarks, npcs.name/role/desc) these words and roots ' +
    'are forbidden: century, centuries, medieval, antiquity, Rome, Flanders, Flemish, Ghent, Bruges, ' +
    'county, duchy, XIV, XV and any four-digit years (1000-1999). ' +
    'Do not name countries, cities, peoples or years. Use "man", "woman", "passer-by", "someone" ' +
    'instead of any word that names an epoch.\n' +
    '5. Name places locally and in English: "wharf", "cloth hall", "market", "tavern", "gate", ' +
    '"church", "dye house", "mill". No capitals and no countries.\n' +
    '6. places: 6-8 places (extra ones only inflate the answer). id - latin letters, digits and hyphen, ' +
    '2-20 characters. name - 2-40 characters, names do not repeat. links - 2-4 ids of existing places, ' +
    'no self-link; the graph of places is connected from start.place. ' +
    'danger - 0-5. desc - 40-200 characters, one sentence.\n' +
    '7. npcs: 6-8 people. id - as for places. name - 2-30 characters, names do not repeat. ' +
    'place - an existing place. attitude - from -20 to 20. knows and wants - 1-3 short lines each. ' +
    'Every person belongs to a place, every place has people.\n' +
    '8. start: place - an existing place; day - 1-3; hour - 0-23; minute - 0-59; ' +
    'money - the hero money from the questionnaire (0-200); conditions - 0-3 lines; inv - null ' +
    '(the standard set) or 1-4 items {"id","name","qty","note"}.\n' +
    '9. prices: exactly 16 keys - bread, stew, ale, cheese, salt, fish, grain, wool, ' +
    'cloth, lodging, entry, cloak, shoes, cord, flour, fuel; numbers 1-5000.\n' +
    '10. intro: 2-3 paragraphs, each up to 400 characters, second person, present tense; ' +
    'the hero is already in the world and knows nothing yet.\n' +
    '11. news: 8-10 lines of 10-160 characters - local rumours, without dates or years.\n' +
    '12. landmarks: exactly 2 short lines up to 50 characters for every place.\n' +
    '13. scenario: put an empty object {} - the client will insert the questionnaire itself; ' +
    'do not copy it into the answer, it saves space.\n' +
    '14. wv: the string "scenario-" and 8 latin hexadecimal digits.\n' +
    '15. epoch, place, season, order, names - for your own atmosphere only, do not put them into ' +
    'displayed strings.\n' +
    '16. The answer must be complete JSON: if space runs short, shorten the texts, but not the ' +
    'structure (do not reduce the number of places, people and all 16 prices).'
  );
  const SCEN_COMPACT_EXTRA_EN = (
    '\n\nCOMPACT MODE (the answer space is limited, the previous answer was cut off): ' +
    'exactly 6 places, exactly 6 people, desc - 40-120 characters, intro - exactly 2 paragraphs of ' +
    '100-300 characters, news - exactly 8 lines of 10-80 characters, landmarks - exactly 2 ' +
    'lines up to 30 characters, knows and wants - exactly 1 short item each, tags - exactly 1 ' +
    'word, work - only for 2-3 places, null for the rest. JSON on one line, without indentation. ' +
    'Do not sacrifice the structure: 6 places, 6 people and all 16 prices are required.'
  );
  const SCEN_SCHEMA_TEXT_EN = (
    'Answer schema (all keys are required; the example shows one place and one person - ' +
    'in the answer there are 6-8). Write it on one line too, without indentation:\n' +
    '{"v":1,"wv":"scenario-3f7a1c2d","title":"Port and cloth",' +
    '"scenario":{},"data":{' +
    '"start":{"place":"wharf","day":1,"hour":6,"minute":10,"money":0,' +
    '"conditions":["chilled"],"inv":null},' +
    '"intro":["first paragraph","second paragraph"],' +
    '"places":{"wharf":{"name":"River wharf","short":"wharf",' +
    '"desc":"a plank deck on piles, bales and ropes","tags":["river"],' +
    '"links":["market","hall"],"danger":2,' +
    '"work":{"pay":30,"name":"hauling bales"},"npcs":["wouter"]}},' +
    '"npcs":{"wouter":{"name":"Wouter","role":"dock foreman",' +
    '"desc":"elderly, with a stick","attitude":-10,"knows":["who pays"],' +
    '"wants":["order"],"place":"wharf"}},' +
    '"prices":{"bread":4,"stew":6,"ale":2,"cheese":6,"salt":8,"fish":5,' +
    '"grain":12,"wool":40,"cloth":180,"lodging":8,"entry":1,"cloak":90,' +
    '"shoes":30,"cord":6,"flour":14,"fuel":8},' +
    '"news":["a rumour from the world","another rumour"],' +
    '"landmarks":{"wharf":["tracks on the boards","a scrap of rope"]}}}'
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
      name: (typeof hero.name === 'string' && hero.name.trim()) ? hero.name.trim() : T('web.msg.you'),
      age: clamp(hero.age, 1, 200, 23),
      origin: typeof hero.origin === 'string' ? hero.origin.trim() : '',
      trade: typeof hero.trade === 'string' ? hero.trade.trim() : '',
      money: clamp(hero.money, 0, 200, 0)
    };
    return out;
  }

  function scenarioPrompt(form, compact, lang) {
    form = normalizeForm(form);
    lang = reqLang(lang);
    const hero = form.hero;
    const L = (key, vars) => tr(lang, key, vars);
    const lines = [
      L('web.scen.title'),
      L('web.scen.epoch') + (form.epoch || L('web.msg.decide')),
      L('web.scen.place') + (form.place || L('web.msg.decide')),
      L('web.scen.season') + (form.season || L('web.msg.decide')),
      L('web.scen.tone') + (form.tone || L('web.msg.decide')),
      L('web.scen.order') + (form.order || L('web.msg.decide')),
      L('web.scen.names') + (form.names || L('web.msg.decide')),
      L('web.scen.hero', {
        name: hero.name, age: hero.age,
        origin: hero.origin || L('web.msg.noOrigin'),
        trade: hero.trade || L('web.msg.noTrade'),
        money: hero.money
      }),
      L('web.scen.start') + (form.situation || L('web.msg.decide')),
      L('web.scen.brief') + (form.brief || L('web.msg.none')),
      '',
      lang === 'ru' ? SCEN_SCHEMA_TEXT_RU : SCEN_SCHEMA_TEXT_EN,
      '',
      L('web.scen.check')
    ];
    if (compact) lines.push(L('web.scen.retry'));
    const system = (lang === 'ru' ? SCEN_SYSTEM_PROMPT_RU : SCEN_SYSTEM_PROMPT_EN) +
      (compact ? (lang === 'ru' ? SCEN_COMPACT_EXTRA_RU : SCEN_COMPACT_EXTRA_EN) : '');
    return [
      { role: 'system', content: system },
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
    if (!raw) return { world: null, issues: [T('web.parse.empty')] };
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
          return { world: null, issues: [T('web.parse.notObject')] };
        }
        return { world: data, issues: [] };
      }
    }
    if (looksTruncated(raw)) {
      return { world: null, issues: [T('web.parse.truncated')] };
    }
    return { world: null, issues: [T('web.parse.notJson', { err: (lastErr || T('web.parse.errUnknown')).slice(0, 200) })] };
  }

  function normalizeWorld(world, form, lang) {
    if (!world || typeof world !== 'object') return world;
    if (world.v == null) world.v = 1;
    world.scenario = form;
    world.lang = reqLang(lang || world.lang);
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

  function repairPrompt(form, previous, issues, truncated, compact, lang) {
    form = normalizeForm(form);
    lang = reqLang(lang);
    const messages = scenarioPrompt(form, compact || truncated, lang);
    messages.push({ role: 'assistant', content: cut(previous, truncated ? 2500 : 6000) });
    const lines = [];
    if (truncated) {
      lines.push(tr(lang, 'web.scen.prevCut'));
      lines.push(tr(lang, 'web.scen.issuesHead'));
    } else {
      lines.push(tr(lang, 'web.scen.prevBad'));
    }
    (issues || []).slice(0, 15).forEach(issue => lines.push('- ' + String(issue)));
    lines.push(tr(lang, 'web.scen.returnOnly'));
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

  async function buildScenarioWorld(rawForm, signal, lang) {
    const key = getKey();
    lang = reqLang(lang);
    if (!key) {
      const err = new WebErr(409, T('web.err.scenarioNoKey'));
      err.code = 'no_key';
      throw err;
    }
    const form = normalizeForm(rawForm);
    const messages = scenarioPrompt(form, false, lang);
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
      world = normalizeWorld(world, form, lang);
      const verdict = checkWorldWeb(world);
      if (verdict.ok) return { world: world, model: model };
      issues = verdict.issues; world = null;
    }
    let second;
    try {
      second = await chatWorld(repairPrompt(form, text, issues, truncated, truncated, lang), key, signal);
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      const err = new WebErr(422, T('web.err.worldRejected'));
      err.issues = issues.slice(0, 30);
      err.model = model;
      throw err;
    }
    model = second.model || model;
    const parsed2 = parseWorld(second.text || '');
    if (parsed2.world) {
      const w2 = normalizeWorld(parsed2.world, form, lang);
      const verdict2 = checkWorldWeb(w2);
      if (verdict2.ok) return { world: w2, model: model };
      issues = verdict2.issues;
    } else {
      issues = parsed2.issues;
    }
    const err = new WebErr(422, T('web.err.worldRejected'));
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
      time: T('web.msg.time', { day: entry.day, hour: entry.hour, minute: entry.minute || 0 }),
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
      try { body = JSON.parse(init.body); } catch (e) { return jsonResponse(400, { error: T('web.err.badBody') }); }
    }
    try {
      if (path === '/api/config' && method === 'GET') {
        return jsonResponse(200, {
          key_configured: !!getKey(), key_source: getKey() ? 'byop' : 'none',
          text_model: TEXT_MODEL_NAMES[0], text_models: TEXT_MODELS,
          free_text_models: TEXT_MODEL_NAMES.slice(), image_model: IMAGE_MODELS[0],
          image_models: IMAGE_MODELS, image_size: [IMAGE_W, IMAGE_H],
          base: API, web: true, lang: I18N.lang()
        });
      }
      if (path === '/api/state' && method === 'POST') {
        let state = body && body.state ? body.state : body;
        const day = state && state.clock ? state.clock.day : null;
        return jsonResponse(200, { saved: 'browser', day: day, lang: I18N.lang() });
      }
      if (path === '/api/state' && method === 'GET') {
        if (typeof DB !== 'undefined' && DB && DB.state) {
          return jsonResponse(200, { state: JSON.parse(DB.exportJSON()), source: 'browser' });
        }
        return jsonResponse(404, { error: T('web.err.noState') });
      }
      if (path === '/api/narrate' && method === 'POST') {
        const packet = body.packet || body.turn || body;
        if (!packet || !packet.action) return jsonResponse(400, { error: T('web.err.noAction') });
        if (!getKey()) {
          return jsonResponse(401, { ok: false, code: 'no_key', error: T('web.err.narrateNoKey') });
        }
        const result = await narrate(packet, signal);
        result.key_configured = true;
        result.lang = reqLang(packet.lang);
        return jsonResponse(200, result);
      }
      if (path === '/api/image' && method === 'POST') {
        const packet = body.packet || body;
        if (!getKey()) return jsonResponse(409, { ok: false, code: 'no_key', error: T('web.err.imageNoKey') });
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
        if (!getKey()) return jsonResponse(409, { ok: false, code: 'no_key', error: T('web.err.retakeNoKey') });
        const st = (typeof DB !== 'undefined' && DB && DB.state) ? DB.state : null;
        if (!st) return jsonResponse(404, { error: T('web.err.noWorld') });
        const log = st.log || [];
        let entry = null;
        for (let i = log.length - 1; i >= 0; i--) {
          if (body.image && log[i].image === body.image) { entry = log[i]; break; }
          if (!entry && log[i].image) entry = log[i];
        }
        if (!entry && log.length) entry = log[log.length - 1];
        if (!entry) return jsonResponse(404, { error: T('web.err.nothingRetake') });
        const packet = packetForRetake(entry, st);
        const seed = 1 + Math.floor(Math.random() * 2147483646);
        const plan = scenePrompt(packet, seed);
        if (body.note) plan.prompt = plan.prompt + ', ' + String(body.note).slice(0, 300);
        const made = await generateImage(plan.prompt, plan.width, plan.height, plan.seed, signal);
        return jsonResponse(200, { ok: true, image: made.image, seed: plan.seed, caption: caption(packet) });
      }
      if (path === '/api/scenario' && method === 'POST') {
        const form = body.scenario;
        if (form == null) return jsonResponse(400, { ok: false, error: T('web.err.noScenario') });
        if (!getKey()) {
          return jsonResponse(409, { ok: false, code: 'no_key', error: T('web.err.scenarioNoKey') });
        }
        const lang = reqLang(body.lang || (form && form.lang));
        try {
          const res = await buildScenarioWorld(form, signal, lang);
          return jsonResponse(200, { ok: true, world: res.world, model: res.model, key_configured: true, lang: lang });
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
        return jsonResponse(400, { error: T('web.err.keyManual') });
      }
      if (path === '/api/llm' && method === 'POST') {
        const key = getKey();
        if (!key) return jsonResponse(401, { error: T('web.err.noKey') });
        const payload = Object.assign({}, body);
        if (!payload.model) payload.model = TEXT_MODEL_NAMES[0];
        const res = await net(API + '/v1/chat/completions', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
          body: JSON.stringify(payload), signal: signal
        });
        const text = await res.text();
        return new Response(text, { status: res.status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      return jsonResponse(404, { error: T('web.err.noRoute') });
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
