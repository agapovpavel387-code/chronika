/* ============================================================
   06. ИНТЕРФЕЙС
   ============================================================ */
const UI = (() => {
  const $ = id => document.getElementById(id);
  const S = () => DB.state;
  const SET_KEY = 'chronica.settings.v1';
  let settings = { bridge: true, timeout: 120, frames: true };
  let busy = false;
  let bridgeWarned = false;
  let lastRes = null;
  let lastSaveKind = 'local';
  let modalKind = '';
  let langHintKey = '';

  /* ---------------- Язык: словарь интерфейса ----------------
     Контракт docs/I18N.md §2: все строки UI идут через I18N.t, оба языка
     обязательны, ru — прежние строки дословно (регресс-режим). */
  I18N.add({
    en: {
      'ui.save.local': 'in the browser',
      'ui.save.localTitle': 'Saved in this browser.',
      'ui.save.pending': 'sending…',
      'ui.save.pendingTitle': 'Sending the world state to the server.',
      'ui.save.synced': 'on the server',
      'ui.save.syncedTitle': 'The server confirmed the world record in project/memory.',
      'ui.save.error': 'save error',
      'ui.save.errorTitle': 'The server returned an error: the state is saved only in this browser.',
      'ui.save.offline': 'no server',
      'ui.save.offlineTitle': 'The server is unreachable: the world lives only in this browser.',

      'ui.toast.close': 'Close notification',
      'ui.weather.storm': 'storm', 'ui.weather.cloud': 'cloudy', 'ui.weather.clear': 'clear',
      'ui.chronicle.dayStamp': 'd.{n}',
      'ui.chronicle.emptyStrong': 'Empty so far',
      'ui.chronicle.empty': 'The world has not said a word yet. Enter your first action below.',
      'ui.entry.why': 'why it turned out this way',
      'ui.entry.you': 'You',
      'ui.entry.developing': 'developing…',
      'ui.entry.retake': 'retake',
      'ui.entry.narrator': 'narrator',
      'ui.entry.engine': 'engine',
      'ui.entry.late': ' · later',
      'ui.entry.frameFailed': 'the frame did not load',
      'ui.retake.prompt': 'What should change in the frame? You can leave it empty.',
      'ui.retake.done': 'Frame retaken',
      'ui.retake.queued': 'Retake requested — the frame will arrive with the next ping',
      'ui.retake.failWeb': 'Retake failed: check your Pollinations sign-in',
      'ui.retake.failLocal': 'Retake works only via start.cmd',
      'ui.err.server': 'server answered {n}',

      'ui.need.hunger': 'Sated', 'ui.need.thirst': 'Watered', 'ui.need.fatigue': 'Rested',
      'ui.need.health': 'Healthy', 'ui.need.warmth': 'Warm', 'ui.need.mood': 'Spirits',
      'ui.conditions.prefix': 'Conditions: ',
      'ui.conditions.none': 'Nothing hurts. Yet.',
      'ui.inv.empty': 'Empty',
      'ui.know.words': 'Words', 'ui.know.people': 'People', 'ui.know.rumors': 'Overheard',
      'ui.know.noWords': 'none', 'ui.know.noPeople': 'no one', 'ui.know.noRumors': 'nothing',

      'ui.panel.deadTitle': 'The record ends',
      'ui.panel.deadText': 'The body could not hold. Stories like this end more often than one would like: no villain, no feat — the water simply ran out before you reached it.',
      'ui.panel.snapshot': 'Return to a snapshot',
      'ui.panel.restart': 'Start over',
      'ui.panel.restartConfirm': 'Start a new record? The current one will be erased.',
      'ui.panel.ended': 'The record has ended',
      'ui.prod.title': 'Workshop',
      'ui.prod.shift': 'the shift settles at sunset',
      'ui.prod.workers': 'Workers', 'ui.prod.price': 'Price per item', 'ui.prod.demand': 'Demand per day',
      'ui.prod.cash': 'Cash box', 'ui.prod.stock': 'Stock', 'ui.prod.stockEmpty': 'empty',
      'ui.prod.buy': 'Buy raw stock', 'ui.prod.make': 'Produce', 'ui.prod.hire': 'Hire', 'ui.prod.raise': 'Raise the price',
      'ui.prod.day': 'Day', 'ui.prod.made': 'Made', 'ui.prod.sold': 'Sold',
      'ui.prod.firstShift': 'The first shift is not closed yet. Money is counted at sunset: raw stock, spoilage, the worker pay, rent.',
      'ui.prod.debt': 'The cash box is in the red: nothing to pay with, the worker grumbles.',
      'ui.realm.title': 'The realm',
      'ui.realm.month': 'month {n}',
      'ui.realm.treasury': 'Treasury', 'ui.realm.tax': 'Tax', 'ui.realm.unrest': 'Unrest',
      'ui.realm.legitimacy': 'Legitimacy', 'ui.realm.army': 'Army',
      'ui.realm.lastMonth': 'For the month: +{income} in levies, −{upkeep} in upkeep.',
      'ui.realm.land': 'Land', 'ui.realm.people': 'People', 'ui.realm.garrison': 'Garrison',
      'ui.realm.tax15': 'Tax 15%', 'ui.realm.recruit': 'Recruit soldiers', 'ui.realm.road': 'Road', 'ui.realm.campaign': 'Campaign',
      'ui.trade.title': 'Trade', 'ui.trade.market': 'market', 'ui.trade.purse': 'Purse', 'ui.trade.day': 'Day',
      'ui.trade.good': 'Good', 'ui.trade.price': 'Price',
      'ui.trade.bread': 'Bread', 'ui.trade.stew': 'Stew', 'ui.trade.wine': 'Wine, a cup', 'ui.trade.lodging': 'Lodging',
      'ui.trade.note': 'The money is enough to stop thinking only about food. It is time to open a business: a bakery or a workshop.',
      'ui.trade.openBakery': 'Open a bakery', 'ui.trade.openWorkshop': 'Cloth workshop',
      'ui.survival.title': 'Survival', 'ui.survival.day': 'day {n}',
      'ui.survival.note1': 'For now only one thing counts: living to the next day. Work at the wharf, water, food, a place to lie down.',
      'ui.survival.hunger': 'Hunger', 'ui.survival.thirst': 'Thirst',
      'ui.survival.work': 'Look for work', 'ui.survival.water': 'Water', 'ui.survival.food': 'Food',
      'ui.survival.note2': 'Every action eats time. The longer you go without food and water, the worse things go.',
      'ui.news.title': 'On the street they say',

      'ui.chip.look': 'look around',
      'ui.chip.say': 'say a few words to him',
      'ui.chip.back': 'step back to the water',
      'ui.chip.wharf.work': 'ask the foreman for work', 'ui.chip.wharf.talk': 'talk to the docker',
      'ui.chip.clothhall.talk': 'talk to the broker', 'ui.chip.clothhall.look': 'look at the cloth',
      'ui.chip.market.buy': 'buy some bread', 'ui.chip.market.prices': 'ask the vendor about prices',
      'ui.chip.tavern.order': 'order some stew', 'ui.chip.tavern.lodging': 'ask the hostess about lodging',
      'ui.chip.weavers.work': 'ask the weaver for work', 'ui.chip.weavers.look': 'look at the loom',
      'ui.chip.fullers.hire': 'hire on to turn the wheel', 'ui.chip.fullers.water': 'ask about the water',
      'ui.chip.dyeworks.hire': 'hire on at the dyeworks', 'ui.chip.dyeworks.dye': 'ask about the dye',
      'ui.chip.gates.directions': 'ask the guard for directions', 'ui.chip.gates.pass': 'go through the gate',
      'ui.chip.belfry.look': 'look at the town hall', 'ui.chip.belfry.talk': 'talk to the councillor',
      'ui.chip.church.talk': 'talk to the monk', 'ui.chip.church.bread': 'ask for bread',
      'ui.chip.begijnhof.water': 'ask for water', 'ui.chip.begijnhof.lodging': 'ask about lodging',
      'ui.chip.country.road': 'walk along the road', 'ui.chip.country.look': 'look over the field',

      'ui.cmd.prod.buy': 'buy 4 raw stock', 'ui.cmd.prod.make': 'produce', 'ui.cmd.prod.hire': 'hire a worker',
      'ui.cmd.prod.price': 'price {n}',
      'ui.cmd.realm.tax': 'tax 15', 'ui.cmd.realm.recruit': 'recruit 100 soldiers',
      'ui.cmd.realm.road': 'road to Ostia', 'ui.cmd.realm.campaign': 'campaign',
      'ui.cmd.trade.bakery': 'open a bakery', 'ui.cmd.trade.workshop': 'open a cloth workshop',
      'ui.cmd.survival.work': 'go to the wharf and ask for work',
      'ui.cmd.survival.water': 'find water and drink', 'ui.cmd.survival.food': 'go to the tavern and eat',

      /* Живой город: карта, сцена, пульс и улицы у поля ввода.
         Ключи разметки (ui.map.title/here/hint/aria, ui.pulse.title) живут
         в 00.i18n.js: их применяет I18N.applyDom к статической разметке. */
      'ui.map.go': 'go — {place}', 'ui.map.none': 'No way out from here.',
      'ui.pulse.title': 'Town pulse', 'ui.pulse.people': 'People', 'ui.pulse.bread': 'Bread',
      'ui.pulse.treasury': 'Treasury', 'ui.pulse.deeds': 'Deeds today',
      'ui.pulse.mill': 'Mill', 'ui.pulse.bakery': 'Bakery',
      'ui.pulse.quiet': 'Nothing has happened here yet.',
      'ui.pulse.last': 'Last: {where}, {time}',
      'ui.stage.ok': 'working', 'ui.stage.strained': 'strained', 'ui.stage.arrears': 'in arrears',
      'ui.stage.insolvent': 'insolvent', 'ui.stage.halted': 'halted', 'ui.stage.unknown': 'unknown',
      'ui.day.sep': 'Day {n}',
      'ui.scene.danger': 'danger {n}', 'ui.scene.people': 'people around: {n}',
      'ui.tod.night': 'night', 'ui.tod.morning': 'morning', 'ui.tod.noon': 'midday',
      'ui.tod.evening': 'evening', 'ui.tod.late': 'late evening',
      'ui.empty.start': 'Start with one step',
      'ui.empty.look': 'look around', 'ui.empty.work': 'ask for work',

      'ui.send.write': 'Write', 'ui.send.busy': 'The world answers',
      'ui.pending.waiting': 'the narrator is taking this turn',
      'ui.pending.sayMyself': 'speak for myself',
      'ui.pending.engine': 'the engine speaks',
      'ui.pending.stillWriting': 'the narrator is still writing',
      'ui.act.over': 'The record has ended: start over or return to a snapshot',
      'ui.narrate.rules': 'The narrator broke the rules of the world — the engine replaced the text',
      'ui.narrate.lateRules': 'The late narrator reply failed the check — the engine text was kept',
      'ui.narrate.lateUpdated': 'The narrator answered — the record was updated',
      'ui.narrate.lastUpdated': 'The narrator answered — the last record was updated',
      'ui.narrate.prefix': 'Narrator: ',
      'ui.narrate.framePrefix': 'The frame failed: ',
      'ui.narrate.frameNoServer': 'The frame failed: the server did not answer',
      'ui.narrate.noAnswer': 'The narrator did not answer — the engine speaks',
      'ui.narrate.notConnected': 'The narrator is not connected: the engine speaks. start.cmd is needed',
      'ui.auth.connected': 'Pollinations account connected — the narrator and frames are alive',
      'ui.auth.disconnected': 'Pollinations account disconnected — the engine speaks',

      'ui.modal.settings': 'Settings', 'ui.modal.memory': 'World memory', 'ui.modal.snapshots': 'Snapshots',
      'ui.snap.none': 'No snapshots: the world has not begun.',
      'ui.snap.restore': 'Restore',
      'ui.snap.none2': 'No snapshots. A snapshot is a point you can roll back to.',
      'ui.snap.confirm': 'Return to this snapshot? The current record will be replaced.',
      'ui.snap.done': 'Rolled back to the snapshot',
      'ui.snap.made': 'Snapshot made',

      'ui.set.bridgeWeb': 'Narrator and frames — via Pollinations',
      'ui.set.bridgeWebHelp': 'Pollinations BYOP sign-in: requests go straight from the browser with the key of this tab and spend your Pollen balance. Numbers and death are always counted by the engine: the narrator only describes. While the account is not connected or the model is silent, the engine speaks, and the record shows who exactly.',
      'ui.set.bridgeLocal': 'Narrator — live, via the bridge',
      'ui.set.bridgeLocalHelp': 'The turn goes to turn.json, the reply is read from reply.json. Launch via start.cmd is needed. Numbers and death are always counted by the engine: the narrator only describes. While it is silent, the engine speaks, and the record shows who exactly.',
      'ui.set.timeout': 'Wait for the reply, seconds',
      'ui.set.account': 'Pollinations account',
      'ui.set.checking': 'checking…',
      'ui.set.accountHelp': 'Sign in with the button in the header. Pollinations issues the key after your consent; it is stored only in this tab (sessionStorage) and spends your Pollen balance. After closing the tab, sign in again. Without sign-in the game works offline: the narrator is the engine, no frames.',
      'ui.set.key': 'Pollinations key',
      'ui.set.saveKey': 'Save key', 'ui.set.removeKey': 'Remove',
      'ui.set.keyHelp': 'The key is from enter.pollinations.ai/keys. It lies on the server in project/pollinations.key and is never returned to the browser. Without a key the narrator works free (45 seconds between replies), no frames.',
      'ui.set.snapNow': 'Make a snapshot',
      'ui.set.pushState': 'Save state.json',
      'ui.set.export': 'Download file', 'ui.set.import': 'Load state',
      'ui.set.webNote': 'The world and the chronicle are stored in the localStorage of this browser and are not sent anywhere except Pollinations requests with a connected account. “Download file” saves a backup copy.',
      'ui.set.localNote': 'When launched via start.cmd the state and the chronicle are written to project/memory automatically — “Save state.json” is needed only for a manual rebuild of the briefing. Without a server use “Download file”.',
      'ui.set.view': 'View', 'ui.set.viewFrame': 'With frames', 'ui.set.viewProse': 'Text only',
      'ui.set.viewHelp': 'With frames: the setting is shown by an image, the narrator writes dryly and briefly — only the action, the consequence and bodily sensations. Text only: no images, the narrator paints the world in words — in detail and literarily.',
      'ui.set.scenario': 'Scenario', 'ui.set.scenarioBtn': 'Scenario and runs',
      'ui.set.scenarioHelp': 'Your world by the form, the ready-made canon and the list of runs. The same screen is opened by the “Scenario” button in the header.',
      'ui.set.save': 'Save', 'ui.set.saved': 'Settings saved',
      'ui.set.framesOn': 'With frames: the text is dry, the setting is shown by an image',
      'ui.set.framesOff': 'Text only: the narrator describes the world in detail',
      'ui.set.lang': 'Interface language',
      'ui.set.langHelp': 'The interface switches at once; the recorded chronicle and generated worlds stay in the language they were written in.',
      'ui.set.insertKey': 'Paste the sk_… key',
      'ui.set.keySaved': 'The key is saved on the server',
      'ui.set.keyRemoved': 'The key is removed — free mode',
      'ui.set.failed': 'Failed: ',
      'ui.set.noWorld': 'The world has not begun: choose a scenario',
      'ui.set.saving': 'Saving',
      'ui.set.stateSaved': 'state.json saved (day {n})',
      'ui.set.needServer': 'Failed: launch via start.cmd is needed',
      'ui.set.exportPrefix': 'chronica-day-',
      'ui.set.loaded': 'State loaded',
      'ui.set.resetConfirm': 'Erase the current record and start over?',
      'ui.set.reset': 'Start over',
      'ui.set.resetNote': 'Start over erases the current record in this browser. First make a snapshot or download the state.',

      'ui.pol.accountOn': 'Pollinations account: connected',
      'ui.pol.accountOff': 'Pollinations account: not connected — sign in with the button in the header',
      'ui.pol.narrator': ' · narrator: ', 'ui.pol.frames': ' · frames: ', 'ui.pol.view': ' · view: ',
      'ui.pol.framesOn': 'with frames', 'ui.pol.framesOff': 'text only',
      'ui.pol.keyYes': 'Key: present · ', 'ui.pol.keyNo': 'No key · ',
      'ui.pol.perMillion': ' $ per 1M',
      'ui.pol.noInternet': 'No connection to Pollinations: check the internet',
      'ui.pol.noServer': 'The server does not answer: start.cmd is needed',

      'ui.mem.notStarted': 'The world has not begun: choose a scenario — a ready-made world or a form.',
      'ui.mem.nothing': 'Nothing recorded yet.',
      'ui.mem.none': 'none', 'ui.mem.quiet': 'quiet', 'ui.mem.noone': 'no one',
      'ui.mem.integrityOk': 'integrity: ok', 'ui.mem.integrity': 'integrity: ',
      'ui.mem.noViolations': 'no contradictions caught',
      'ui.mem.lead': 'This is what the game remembers regardless of the model: words, people, rumours, facts. Nothing disappears from here between turns. ',
      'ui.mem.schema': 'Schema v', 'ui.mem.records': ' · records ', 'ui.mem.archive': ' · in the archive ',
      'ui.mem.words': 'Words', 'ui.mem.people': 'People', 'ui.mem.rumors': 'Rumours',
      'ui.mem.facts': 'Facts', 'ui.mem.check': 'Narration check',
      'ui.mem.webNote': 'The web version stores the world only in the localStorage of this browser; the history of turns is available here and in the file downloaded via “Settings → Download file”.',
      'ui.mem.restore': 'Take the world from the server',
      'ui.mem.localNote': 'The turn journal and the briefing lie in project/memory: state.json, chronicle.jsonl, briefing.md. If the browser lost the save, the world rises from here.',
      'ui.mem.briefing': 'briefing for the narrator',
      'ui.mem.full': 'full state (JSON)',
      'ui.mem.restoreConfirm': 'Replace the current world with the one recorded in the server memory?',
      'ui.mem.noStateServer': 'the server has no state',
      'ui.mem.restored': 'World restored from the server memory: day {n}',
      'ui.mem.worldLang': 'World language: {lang}',
      'ui.mem.langRu': 'Russian', 'ui.mem.langEn': 'English',
      'ui.mem.attitudeUp': 'well disposed', 'ui.mem.attitudeDown': 'not disposed',

      'ui.lang.nameEn': 'English', 'ui.lang.nameRu': 'Русский',
      'ui.lang.wordEn': 'English', 'ui.lang.wordRu': 'Russian',
      'ui.lang.worldMismatch': 'This world was written in {lang}. The interface can be switched; the world stays as it was written.',
      'ui.lang.switchTo': 'Switch interface language to {lang}',

      'ui.intro.factLang': 'The language around is unfamiliar: short words, hard consonants.',
      'ui.intro.factPhone': 'A phone in the pocket: 12%, no network. No charger.',
      'ui.world.defaultTitle': 'Chronika'
    },
    ru: {
      'ui.save.local': 'в браузере',
      'ui.save.localTitle': 'Сохранено в этом браузере.',
      'ui.save.pending': 'отправляю…',
      'ui.save.pendingTitle': 'Отправляю состояние мира на сервер.',
      'ui.save.synced': 'на сервере',
      'ui.save.syncedTitle': 'Сервер подтвердил запись мира в project/memory.',
      'ui.save.error': 'ошибка записи',
      'ui.save.errorTitle': 'Сервер ответил ошибкой: состояние сохранено только в этом браузере.',
      'ui.save.offline': 'без сервера',
      'ui.save.offlineTitle': 'Сервер недоступен: мир хранится только в этом браузере.',

      'ui.toast.close': 'Закрыть уведомление',
      'ui.weather.storm': 'гроза', 'ui.weather.cloud': 'облачно', 'ui.weather.clear': 'ясно',
      'ui.chronicle.dayStamp': 'д.{n}',
      'ui.chronicle.emptyStrong': 'Пока пусто',
      'ui.chronicle.empty': 'Мир ещё не сказал ни слова. Введите первое действие внизу.',
      'ui.entry.why': 'почему так вышло',
      'ui.entry.you': 'Вы',
      'ui.entry.developing': 'проявляется…',
      'ui.entry.retake': 'переснять',
      'ui.entry.narrator': 'рассказчик',
      'ui.entry.engine': 'движок',
      'ui.entry.late': ' · позже',
      'ui.entry.frameFailed': 'кадр не открылся',
      'ui.retake.prompt': 'Что изменить в кадре? Можно оставить пустым.',
      'ui.retake.done': 'Кадр переснят',
      'ui.retake.queued': 'Попросил переснять — кадр придёт со следующим пингом',
      'ui.retake.failWeb': 'Переснять не вышло: проверьте вход через Pollinations',
      'ui.retake.failLocal': 'Переснять можно только через start.cmd',
      'ui.err.server': 'сервер ответил {n}',

      'ui.need.hunger': 'Сыт', 'ui.need.thirst': 'Пит', 'ui.need.fatigue': 'Отдохнул',
      'ui.need.health': 'Здоров', 'ui.need.warmth': 'Согрет', 'ui.need.mood': 'Духом',
      'ui.conditions.prefix': 'Состояния: ',
      'ui.conditions.none': 'Ничего не болит. Пока.',
      'ui.inv.empty': 'Пусто',
      'ui.know.words': 'Слова', 'ui.know.people': 'Люди', 'ui.know.rumors': 'Услышано',
      'ui.know.noWords': 'ни одного', 'ui.know.noPeople': 'никого', 'ui.know.noRumors': 'ничего',

      'ui.panel.deadTitle': 'Запись окончена',
      'ui.panel.deadText': 'Тело не выдержало. Так заканчиваются такие истории чаще, чем хочется: без злодея, без подвига — просто вода кончилась раньше, чем вы дошли до неё.',
      'ui.panel.snapshot': 'Вернуться к снимку',
      'ui.panel.restart': 'Начать заново',
      'ui.panel.restartConfirm': 'Начать новую запись? Текущая будет стёрта.',
      'ui.panel.ended': 'Запись окончена',
      'ui.prod.title': 'Производство',
      'ui.prod.shift': 'смена считается на закате',
      'ui.prod.workers': 'Работников', 'ui.prod.price': 'Цена за штуку', 'ui.prod.demand': 'Спрос в день',
      'ui.prod.cash': 'Касса', 'ui.prod.stock': 'Склад', 'ui.prod.stockEmpty': 'пусто',
      'ui.prod.buy': 'Закупить сырьё', 'ui.prod.make': 'Произвести', 'ui.prod.hire': 'Нанять', 'ui.prod.raise': 'Поднять цену',
      'ui.prod.day': 'День', 'ui.prod.made': 'Сделано', 'ui.prod.sold': 'Продано',
      'ui.prod.firstShift': 'Первая смена ещё не закрыта. Деньги считаются на закате: сырьё, порча, плата работнику, аренда.',
      'ui.prod.debt': 'Касса в минусе: платить нечем, работник ворчит.',
      'ui.realm.title': 'Государство',
      'ui.realm.month': 'месяц {n}',
      'ui.realm.treasury': 'Казна', 'ui.realm.tax': 'Налог', 'ui.realm.unrest': 'Смута',
      'ui.realm.legitimacy': 'Легитимность', 'ui.realm.army': 'Войско',
      'ui.realm.lastMonth': 'За месяц: +{income} сборов, −{upkeep} содержания.',
      'ui.realm.land': 'Земля', 'ui.realm.people': 'Люди', 'ui.realm.garrison': 'Гарнизон',
      'ui.realm.tax15': 'Налог 15%', 'ui.realm.recruit': 'Набрать воинов', 'ui.realm.road': 'Дорога', 'ui.realm.campaign': 'Поход',
      'ui.trade.title': 'Оборот', 'ui.trade.market': 'рынок', 'ui.trade.purse': 'Кошель', 'ui.trade.day': 'День',
      'ui.trade.good': 'Товар', 'ui.trade.price': 'Цена',
      'ui.trade.bread': 'Хлеб', 'ui.trade.stew': 'Похлёбка', 'ui.trade.wine': 'Вино, кружка', 'ui.trade.lodging': 'Ночлег',
      'ui.trade.note': 'Денег хватает, чтобы не думать только о еде. Пора открывать дело: пекарню или мастерскую.',
      'ui.trade.openBakery': 'Открыть пекарню', 'ui.trade.openWorkshop': 'Мастерская',
      'ui.survival.title': 'Выживание', 'ui.survival.day': 'день {n}',
      'ui.survival.note1': 'Пока считается только одно: дожить до следующего дня. Работа на пристани, вода, еда, место, где лечь.',
      'ui.survival.hunger': 'Голод', 'ui.survival.thirst': 'Жажда',
      'ui.survival.work': 'Искать работу', 'ui.survival.water': 'Вода', 'ui.survival.food': 'Еда',
      'ui.survival.note2': 'Каждое действие съедает время. Чем дольше вы без еды и воды, тем хуже идут дела.',
      'ui.news.title': 'На улице говорят',

      'ui.chip.look': 'осмотреться',
      'ui.chip.say': 'сказать ему несколько слов',
      'ui.chip.back': 'отступить к воде',
      'ui.chip.wharf.work': 'просить работу у артельщика', 'ui.chip.wharf.talk': 'заговорить с грузчиком',
      'ui.chip.clothhall.talk': 'заговорить с маклером', 'ui.chip.clothhall.look': 'посмотреть на сукно',
      'ui.chip.market.buy': 'купить хлеба', 'ui.chip.market.prices': 'спросить торговку о ценах',
      'ui.chip.tavern.order': 'заказать похлёбку', 'ui.chip.tavern.lodging': 'спросить хозяйку о ночлеге',
      'ui.chip.weavers.work': 'просить работу у ткача', 'ui.chip.weavers.look': 'посмотреть на станок',
      'ui.chip.fullers.hire': 'наняться крутить колесо', 'ui.chip.fullers.water': 'спросить про воду',
      'ui.chip.dyeworks.hire': 'наняться в красильню', 'ui.chip.dyeworks.dye': 'спросить про краску',
      'ui.chip.gates.directions': 'спросить у стражника дорогу', 'ui.chip.gates.pass': 'пройти за ворота',
      'ui.chip.belfry.look': 'посмотреть на ратушу', 'ui.chip.belfry.talk': 'заговорить с советником',
      'ui.chip.church.talk': 'заговорить с монахом', 'ui.chip.church.bread': 'попросить хлеба',
      'ui.chip.begijnhof.water': 'попросить воды', 'ui.chip.begijnhof.lodging': 'спросить о ночлеге',
      'ui.chip.country.road': 'идти по дороге', 'ui.chip.country.look': 'осмотреться на поле',

      'ui.cmd.prod.buy': 'закупить 4', 'ui.cmd.prod.make': 'произвести', 'ui.cmd.prod.hire': 'нанять работника',
      'ui.cmd.prod.price': 'цена {n}',
      'ui.cmd.realm.tax': 'налог 15', 'ui.cmd.realm.recruit': 'набрать 100 воинов',
      'ui.cmd.realm.road': 'дорога в Остии', 'ui.cmd.realm.campaign': 'поход',
      'ui.cmd.trade.bakery': 'открыть пекарню', 'ui.cmd.trade.workshop': 'открыть мастерскую сетей',
      'ui.cmd.survival.work': 'идти на пристань и просить работу',
      'ui.cmd.survival.water': 'найти воду и напиться', 'ui.cmd.survival.food': 'идти в таверну и поесть',

      /* Живой город: карта, сцена, пульс и улицы у поля ввода.
         Ключи разметки (ui.map.title/here/hint/aria, ui.pulse.title) живут
         в 00.i18n.js: их применяет I18N.applyDom к статической разметке. */
      'ui.map.go': 'идти — {place}', 'ui.map.none': 'Отсюда нет выхода.',
      'ui.pulse.title': 'Пульс города', 'ui.pulse.people': 'Жителей', 'ui.pulse.bread': 'Хлеб',
      'ui.pulse.treasury': 'Казна', 'ui.pulse.deeds': 'Дел за день',
      'ui.pulse.mill': 'Мельница', 'ui.pulse.bakery': 'Пекарня',
      'ui.pulse.quiet': 'Здесь пока ничего не случилось.',
      'ui.pulse.last': 'Последнее: {where}, {time}',
      'ui.stage.ok': 'работает', 'ui.stage.strained': 'в напряжении', 'ui.stage.arrears': 'с долгами',
      'ui.stage.insolvent': 'неплатёжеспособна', 'ui.stage.halted': 'стоит', 'ui.stage.unknown': 'неизвестно',
      'ui.day.sep': 'День {n}',
      'ui.scene.danger': 'опасность {n}', 'ui.scene.people': 'рядом людей: {n}',
      'ui.tod.night': 'ночь', 'ui.tod.morning': 'утро', 'ui.tod.noon': 'полдень',
      'ui.tod.evening': 'вечер', 'ui.tod.late': 'поздний вечер',
      'ui.empty.start': 'Начните с одного шага',
      'ui.empty.look': 'осмотреться', 'ui.empty.work': 'просить работу',

      'ui.send.write': 'Записать', 'ui.send.busy': 'Мир отвечает',
      'ui.pending.waiting': 'ход у рассказчика',
      'ui.pending.sayMyself': 'сказать самому',
      'ui.pending.engine': 'говорит движок',
      'ui.pending.stillWriting': 'рассказчик ещё пишет',
      'ui.act.over': 'Запись окончена: начните заново или вернитесь к снимку',
      'ui.narrate.rules': 'Рассказчик нарушил правила мира — текст заменён движком',
      'ui.narrate.lateRules': 'Поздний ответ рассказчика не прошёл проверку — оставлен текст движка',
      'ui.narrate.lateUpdated': 'Рассказчик ответил — запись обновлена',
      'ui.narrate.lastUpdated': 'Рассказчик ответил — последняя запись обновлена',
      'ui.narrate.prefix': 'Рассказчик: ',
      'ui.narrate.framePrefix': 'Кадр не вышел: ',
      'ui.narrate.frameNoServer': 'Кадр не вышел: сервер не ответил',
      'ui.narrate.noAnswer': 'Рассказчик не ответил — говорит движок',
      'ui.narrate.notConnected': 'Рассказчик не подключён: говорит движок. Нужен start.cmd',
      'ui.auth.connected': 'Аккаунт Pollinations подключён — рассказчик и кадры ожили',
      'ui.auth.disconnected': 'Аккаунт Pollinations отключён — говорит движок',

      'ui.modal.settings': 'Настройки', 'ui.modal.memory': 'Память мира', 'ui.modal.snapshots': 'Снимки',
      'ui.snap.none': 'Снимков нет: мир ещё не начат.',
      'ui.snap.restore': 'Вернуться',
      'ui.snap.none2': 'Снимков нет. Снимок — точка, к которой можно откатиться.',
      'ui.snap.confirm': 'Вернуться к этому снимку? Текущая запись будет заменена.',
      'ui.snap.done': 'Откатились к снимку',
      'ui.snap.made': 'Снимок сделан',

      'ui.set.bridgeWeb': 'Рассказчик и кадры — через Pollinations',
      'ui.set.bridgeWebHelp': 'Вход через Pollinations BYOP: запросы идут прямо из браузера с вашим ключом этой вкладки и тратят ваш баланс Pollen. Числа и смерть всегда считает движок: рассказчик только описывает. Пока аккаунт не подключён или модель молчит — говорит движок, и в записи видно, кто именно.',
      'ui.set.bridgeLocal': 'Рассказчик — живой, через мост',
      'ui.set.bridgeLocalHelp': 'Ход уходит в turn.json, ответ читается из reply.json. Нужен запуск через start.cmd. Числа и смерть всегда считает движок: рассказчик только описывает. Пока он молчит — говорит движок, и в записи видно, кто именно.',
      'ui.set.timeout': 'Ждать ответа, секунд',
      'ui.set.account': 'Аккаунт Pollinations',
      'ui.set.checking': 'проверяю…',
      'ui.set.accountHelp': 'Вход — кнопкой в шапке экрана. Ключ выдаёт Pollinations после вашего согласия; он хранится только в этой вкладке (sessionStorage) и тратит ваш баланс Pollen. После закрытия вкладки войдите заново. Без входа игра работает офлайн: рассказчик — движок, кадров нет.',
      'ui.set.key': 'Ключ Pollinations',
      'ui.set.saveKey': 'Сохранить ключ', 'ui.set.removeKey': 'Убрать',
      'ui.set.keyHelp': 'Ключ с enter.pollinations.ai/keys. Лежит на сервере в project/pollinations.key и в браузер не возвращается. Без ключа рассказчик работает бесплатно (45 секунд между ответами), кадров нет.',
      'ui.set.snapNow': 'Сделать снимок',
      'ui.set.pushState': 'Сохранить state.json',
      'ui.set.export': 'Скачать файл', 'ui.set.import': 'Загрузить состояние',
      'ui.set.webNote': 'Мир и хроника хранятся в localStorage этого браузера и никуда не отправляются, кроме запросов к Pollinations при подключённом аккаунте. «Скачать файл» сохраняет резервную копию.',
      'ui.set.localNote': 'При запуске через start.cmd состояние и хроника пишутся сами в project/memory — «Сохранить state.json» нужен только для ручной пересборки памятки. Без сервера используйте «Скачать файл».',
      'ui.set.view': 'Вид игры', 'ui.set.viewFrame': 'С кадром', 'ui.set.viewProse': 'Без кадра',
      'ui.set.viewHelp': 'С кадром: обстановку показывает изображение, рассказчик пишет сухо и коротко — только действие, следствие и телесные ощущения. Без кадра: изображений нет, рассказчик рисует мир текстом — подробно и литературно.',
      'ui.set.scenario': 'Сценарий', 'ui.set.scenarioBtn': 'Сценарий и прохождения',
      'ui.set.scenarioHelp': 'Свой мир по анкете, готовый канон и список прохождений. Тот же экран открывает кнопка «Сценарий» в шапке.',
      'ui.set.save': 'Сохранить', 'ui.set.saved': 'Настройки сохранены',
      'ui.set.framesOn': 'С кадром: текст сухой, обстановку показывает изображение',
      'ui.set.framesOff': 'Без кадра: рассказчик описывает мир подробно',
      'ui.set.lang': 'Язык интерфейса',
      'ui.set.langHelp': 'Интерфейс переключается сразу; записанная хроника и созданные миры остаются на языке записи.',
      'ui.set.insertKey': 'Вставьте ключ sk_…',
      'ui.set.keySaved': 'Ключ сохранён на сервере',
      'ui.set.keyRemoved': 'Ключ убран — бесплатный режим',
      'ui.set.failed': 'Не вышло: ',
      'ui.set.noWorld': 'Мир ещё не начат: выберите сценарий',
      'ui.set.saving': 'Сохраняю',
      'ui.set.stateSaved': 'state.json сохранён (день {n})',
      'ui.set.needServer': 'Не вышло: нужен запуск через start.cmd',
      'ui.set.exportPrefix': 'chronica-день-',
      'ui.set.loaded': 'Состояние загружено',
      'ui.set.resetConfirm': 'Стереть текущую запись и начать сначала?',
      'ui.set.reset': 'Начать заново',
      'ui.set.resetNote': 'Начать заново стирает текущую запись в этом браузере. Сначала сделайте снимок или выгрузите состояние.',

      'ui.pol.accountOn': 'Аккаунт Pollinations: подключён',
      'ui.pol.accountOff': 'Аккаунт Pollinations: не подключён — вход кнопкой в шапке',
      'ui.pol.narrator': ' · рассказчик: ', 'ui.pol.frames': ' · кадры: ', 'ui.pol.view': ' · вид: ',
      'ui.pol.framesOn': 'с кадром', 'ui.pol.framesOff': 'без кадра',
      'ui.pol.keyYes': 'Ключ: есть · ', 'ui.pol.keyNo': 'Ключа нет · ',
      'ui.pol.perMillion': ' $ за 1M',
      'ui.pol.noInternet': 'Нет связи с Pollinations: проверьте интернет',
      'ui.pol.noServer': 'Сервер не отвечает: нужен start.cmd',

      'ui.mem.notStarted': 'Мир ещё не начат: выберите сценарий — готовый мир или анкету.',
      'ui.mem.nothing': 'Пока ничего не записано.',
      'ui.mem.none': 'ни одного', 'ui.mem.quiet': 'тихо', 'ui.mem.noone': 'никого',
      'ui.mem.integrityOk': 'целостность: ок', 'ui.mem.integrity': 'целостность: ',
      'ui.mem.noViolations': 'противоречий не поймано',
      'ui.mem.lead': 'Это то, что игра помнит независимо от модели: слова, люди, слухи, факты. Отсюда ничего не пропадает между ходами. ',
      'ui.mem.schema': 'Схема v', 'ui.mem.records': ' · записей ', 'ui.mem.archive': ' · в архиве ',
      'ui.mem.words': 'Слова', 'ui.mem.people': 'Люди', 'ui.mem.rumors': 'Слухи',
      'ui.mem.facts': 'Факты', 'ui.mem.check': 'Проверка рассказа',
      'ui.mem.webNote': 'Веб-версия хранит мир только в localStorage этого браузера; история ходов доступна здесь же и в файле, скачанном через «Настройки → Скачать файл».',
      'ui.mem.restore': 'Взять мир с сервера',
      'ui.mem.localNote': 'Журнал ходов и брифинг лежат в project/memory: state.json, chronicle.jsonl, briefing.md. Если браузер потерял сохранение, мир поднимается отсюда.',
      'ui.mem.briefing': 'брифинг для рассказчика',
      'ui.mem.full': 'полное состояние (JSON)',
      'ui.mem.restoreConfirm': 'Заменить текущий мир тем, что записан в памяти сервера?',
      'ui.mem.noStateServer': 'на сервере нет состояния',
      'ui.mem.restored': 'Мир восстановлен из памяти сервера: день {n}',
      'ui.mem.worldLang': 'Язык мира: {lang}',
      'ui.mem.langRu': 'русский', 'ui.mem.langEn': 'английский',
      'ui.mem.attitudeUp': 'расположен', 'ui.mem.attitudeDown': 'не расположен',

      'ui.lang.nameEn': 'English', 'ui.lang.nameRu': 'Русский',
      'ui.lang.wordEn': 'английском', 'ui.lang.wordRu': 'русском',
      'ui.lang.worldMismatch': 'Этот мир записан на {lang}. Интерфейс можно переключить, а мир останется как записан.',
      'ui.lang.switchTo': 'Переключить язык интерфейса на {lang}',

      'ui.intro.factLang': 'Язык вокруг незнакомый: слова короткие, согласные жёсткие.',
      'ui.intro.factPhone': 'В кармане телефон: 12 %, сети нет. Зарядки нет.',
      'ui.world.defaultTitle': 'Хроника'
    }
  });


  /* Второй блок словаря: экран сценария и переключатель языка. */
  I18N.add({
    en: {
      'ui.act.placeholder': 'What do you do?',
      'ui.scen.title': 'Scenario',
      'ui.scen.later': 'Later',
      'ui.scen.close': 'Close',
      'ui.scen.leadForm': 'The world is built once: time, place, order, people, the beginning. An empty field means “decide for me”.',
      'ui.scen.world': 'World',
      'ui.scen.epoch': 'Epoch and time',
      'ui.scen.epochHelp': 'for example: the end of a century, a trading town by a big river',
      'ui.scen.place': 'Place',
      'ui.scen.placeHelp': 'a provincial river port, a mountain monastery, a border outpost',
      'ui.scen.season': 'Season',
      'ui.scen.seasonAny': 'decide for me',
      'ui.scen.seasonSpring': 'spring',
      'ui.scen.seasonSummer': 'summer',
      'ui.scen.seasonAutumn': 'autumn',
      'ui.scen.seasonWinter': 'winter',
      'ui.scen.tone': 'Tone',
      'ui.scen.toneHelp': 'grim survival, a warm tale, a dry protocol',
      'ui.scen.order': 'Who rules here',
      'ui.scen.orderHelp': 'a guild council, heavy taxes',
      'ui.scen.names': 'Names and speech',
      'ui.scen.namesHelp': 'short craft names, a speech with hissing sounds',
      'ui.scen.hero': 'Hero',
      'ui.scen.heroName': 'Name',
      'ui.scen.heroNameHelp': 'in play the hero is always “you”',
      'ui.scen.heroAge': 'Age',
      'ui.scen.heroOrigin': 'Where from',
      'ui.scen.heroOriginHelp': 'where the hero came from to this world',
      'ui.scen.heroTrade': 'Trade',
      'ui.scen.heroTradeHelp': 'a carpenter, able to count',
      'ui.scen.heroMoney': 'Starting money',
      'ui.scen.heroMoneyHelp': 'deniers, 0–200',
      'ui.scen.heroDefault': 'You',
      'ui.scen.begin': 'Beginning',
      'ui.scen.situation': 'How it begins',
      'ui.scen.situationHelp': 'I wake up alone at the wharf, no money, strangers around',
      'ui.scen.brief': 'Free description',
      'ui.scen.briefHelp': 'everything important about the world: up to 1200 characters',
      'ui.scen.back': 'Back',
      'ui.scen.build': 'Build world',
      'ui.scen.buildNote': 'The narrator builds the new world; a key and start.cmd are needed for that. The ready-made world and runs are created in the browser, without a key.',
      'ui.scen.waiting': 'The narrator is building the world',
      'ui.scen.waitNote': 'One model pass: places, people, prices, rumours, the beginning. Usually less than a minute.',
      'ui.scen.cancel': 'Cancel',
      'ui.scen.cancelled': 'Build cancelled — the form is intact',
      'ui.scen.previewNew': 'new world',
      'ui.scen.newWorldTitle': 'New world',
      'ui.scen.previewEdit': 'editing',
      'ui.scen.titleLabel': 'World title',
      'ui.scen.places': 'Places',
      'ui.scen.people': 'People',
      'ui.scen.prices': 'Prices',
      'ui.scen.priceBread': 'bread',
      'ui.scen.priceAle': 'ale',
      'ui.scen.priceCloth': 'cloth',
      'ui.scen.noPrices': 'not set',
      'ui.scen.start': 'Start',
      'ui.scen.startPlace': 'Starting place',
      'ui.scen.startHour': 'Starting hour',
      'ui.scen.day': 'day {n}',
      'ui.scen.notSet': 'not set',
      'ui.scen.intro': 'Intro',
      'ui.scen.introNone': 'No intro set.',
      'ui.scen.toneMeta': 'tone: {tone}',
      'ui.scen.workLabel': 'work: {name}',
      'ui.scen.retry': 'Build again',
      'ui.scen.edit': 'Edit',
      'ui.scen.beginBtn': 'Begin',
      'ui.scen.editCancel': 'Cancel',
      'ui.scen.editSave': 'Save edits',
      'ui.scen.editNote': 'The edit is checked by the same validator as on the server: place and people names must stay distinct and meaningful.',
      'ui.scen.noPlaces': 'no places',
      'ui.scen.noPeople': 'no people',
      'ui.scen.startCardLead': 'Each scenario is a separate life: its own world, its own hero, its own record. Time and names remain here; in the prose they are not spoken.',
      'ui.scen.presetKind': 'ready-made world',
      'ui.scen.presetTitle': 'The river cloth town',
      'ui.scen.presetText': 'The canon of the game: the wharf, the cloth hall, the market. Without a narrator and without a key — you can play at once.',
      'ui.scen.presetGo': 'play the canon',
      'ui.scen.newKind': 'your scenario',
      'ui.scen.newTitle': 'Build a world',
      'ui.scen.newText': 'The form: time, place, order, hero, the beginning. The narrator will build the world tables once.',
      'ui.scen.newGo': 'fill the form',
      'ui.scen.worlds': 'My runs',
      'ui.scen.draftSaved': 'form draft saved',
      'ui.scen.worldsLead': 'There can be several runs: each has its own world and its own record. “Current” is the world open in the game.',
      'ui.scen.noWorlds': 'No runs yet. Create the first one — a ready-made world or a form.',
      'ui.scen.current': 'current',
      'ui.scen.continue': 'Continue',
      'ui.scen.delete': 'Delete',
      'ui.scen.deleteConfirm': 'Delete this run? The record of this world will disappear.',
      'ui.scen.newRun': 'New run',
      'ui.scen.failed': 'Failed',
      'ui.scen.retryBuild': 'Build again',
      'ui.scen.errorNoNet': 'No connection to Pollinations',
      'ui.scen.errorNoNetText': 'The narrator builds the new world through your Pollinations account. Check the internet and the sign-in with the button in the header; the form is saved — no need to fill it again.',
      'ui.scen.errorNoServer': 'The server does not answer',
      'ui.scen.errorNoServerText': 'The narrator builds the new world: start.cmd and a key are needed. The form is saved — no need to fill it again.',
      'ui.scen.errorBadWorld': 'The world came back with errors',
      'ui.scen.errorNeedKey': 'A Pollinations key is needed for a new scenario',
      'ui.scen.errorNeedKeyWeb': 'The form is saved in this tab. Connect a Pollinations account with the button in the header; the ready-made world starts without sign-in too.',
      'ui.scen.errorNeedKeyLocal': 'The form is saved in this tab. The key is pasted in the settings; the ready-made world starts without it too.',
      'ui.scen.errorNotBuilt': 'The world was not built',
      'ui.scen.errorEdit': 'The edit failed the check',
      'ui.scen.editAccepted': 'Edit accepted',
      'ui.scen.presetFailed': 'The ready-made world did not open',
      'ui.scen.startedPreset': 'The river cloth town — the record has begun',
      'ui.scen.startedWorld': 'The world “{title}” — the record has begun',
      'ui.scen.worldNotStarted': 'The world did not start',
      'ui.scen.storageRejected': 'the storage did not accept the world',
      'ui.scen.runNotOpened': 'The run did not open',
      'ui.scen.runNoState': 'its state was not found',
      'ui.scen.runOpened': 'The run is open',
      'ui.scen.checkSilent': 'the world check said nothing',
      'ui.scen.settings': 'Settings',
      'ui.scen.unknownWorld': 'new'
    },
    ru: {
      'ui.act.placeholder': 'Что вы делаете?',
      'ui.scen.title': 'Сценарий',
      'ui.scen.later': 'Позже',
      'ui.scen.close': 'Закрыть',
      'ui.scen.leadForm': 'Мир собирается один раз: время, место, порядок, люди, начало. Пустое поле значит «решай сам».',
      'ui.scen.world': 'Мир',
      'ui.scen.epoch': 'Эпоха и время',
      'ui.scen.epochHelp': 'например: конец XIV века, торговый город у большой реки',
      'ui.scen.place': 'Место',
      'ui.scen.placeHelp': 'провинциальный порт на реке, горный монастырь, степная застава',
      'ui.scen.season': 'Сезон',
      'ui.scen.seasonAny': 'решай сам',
      'ui.scen.seasonSpring': 'весна',
      'ui.scen.seasonSummer': 'лето',
      'ui.scen.seasonAutumn': 'осень',
      'ui.scen.seasonWinter': 'зима',
      'ui.scen.tone': 'Тон',
      'ui.scen.toneHelp': 'жёсткое выживание, тёплая сказка, сухой протокол',
      'ui.scen.order': 'Кто здесь правит',
      'ui.scen.orderHelp': 'совет цехов, налоги тяжёлые',
      'ui.scen.names': 'Имена и говор',
      'ui.scen.namesHelp': 'короткие ремесленные имена, говор с шипящими',
      'ui.scen.hero': 'Герой',
      'ui.scen.heroName': 'Имя',
      'ui.scen.heroNameHelp': 'в игре герой всё равно «Вы»',
      'ui.scen.heroAge': 'Возраст',
      'ui.scen.heroOrigin': 'Откуда',
      'ui.scen.heroOriginHelp': 'откуда герой пришёл в этот мир',
      'ui.scen.heroTrade': 'Ремесло',
      'ui.scen.heroTradeHelp': 'плотник, умеет считать',
      'ui.scen.heroMoney': 'Деньги на старте',
      'ui.scen.heroMoneyHelp': 'денье, 0–200',
      'ui.scen.heroDefault': 'Вы',
      'ui.scen.begin': 'Начало',
      'ui.scen.situation': 'С чего начинается',
      'ui.scen.situationHelp': 'просыпаюсь один на пристани, денег нет, вокруг чужие',
      'ui.scen.brief': 'Свободное описание',
      'ui.scen.briefHelp': 'всё, что важно рассказать о мире: до 1200 символов',
      'ui.scen.back': 'Назад',
      'ui.scen.build': 'Собрать мир',
      'ui.scen.buildNote': 'Новый мир собирает рассказчик, для этого нужен ключ и start.cmd. Готовый мир и прохождения создаются в браузере и без ключа.',
      'ui.scen.waiting': 'Рассказчик собирает мир',
      'ui.scen.waitNote': 'Один заход модели: места, люди, цены, слухи, начало. Обычно меньше минуты.',
      'ui.scen.cancel': 'Отменить',
      'ui.scen.cancelled': 'Сборка отменена — анкета на месте',
      'ui.scen.previewNew': 'новый мир',
      'ui.scen.newWorldTitle': 'Новый мир',
      'ui.scen.previewEdit': 'правка',
      'ui.scen.titleLabel': 'Название мира',
      'ui.scen.places': 'Места',
      'ui.scen.people': 'Люди',
      'ui.scen.prices': 'Цены',
      'ui.scen.priceBread': 'хлеб',
      'ui.scen.priceAle': 'эль',
      'ui.scen.priceCloth': 'сукно',
      'ui.scen.noPrices': 'не заданы',
      'ui.scen.start': 'Старт',
      'ui.scen.startPlace': 'Стартовое место',
      'ui.scen.startHour': 'Час начала',
      'ui.scen.day': 'день {n}',
      'ui.scen.notSet': 'не задано',
      'ui.scen.intro': 'Интро',
      'ui.scen.introNone': 'Интро не задано.',
      'ui.scen.toneMeta': 'тон: {tone}',
      'ui.scen.workLabel': 'работа: {name}',
      'ui.scen.retry': 'Собрать заново',
      'ui.scen.edit': 'Поправить',
      'ui.scen.beginBtn': 'Начать',
      'ui.scen.editCancel': 'Отмена',
      'ui.scen.editSave': 'Сохранить правку',
      'ui.scen.editNote': 'Правка проверяется тем же валидатором, что и на сервере: названия мест и людей должны остаться разными и осмысленными.',
      'ui.scen.noPlaces': 'нет мест',
      'ui.scen.noPeople': 'нет людей',
      'ui.scen.startCardLead': 'Каждый сценарий — отдельная жизнь: свой мир, свой герой, своя запись. Время и названия остаются здесь, в прозе их не произносят.',
      'ui.scen.presetKind': 'готовый мир',
      'ui.scen.presetTitle': 'Речной суконный город',
      'ui.scen.presetText': 'Канон игры: пристань, суконный двор, рынок. Без рассказачика и без ключа — можно играть сразу.',
      'ui.scen.presetGo': 'играть в каноне',
      'ui.scen.newKind': 'свой сценарий',
      'ui.scen.newTitle': 'Собрать мир',
      'ui.scen.newText': 'Анкета: время, место, порядок, герой, начало. Рассказчик один раз соберёт таблицы мира.',
      'ui.scen.newGo': 'заполнить анкету',
      'ui.scen.worlds': 'Мои прохождения',
      'ui.scen.draftSaved': 'черновик анкеты сохранён',
      'ui.scen.worldsLead': 'Прохождений может быть несколько: у каждого свой мир и своя запись. «Идёт» — тот мир, что открыт в игре.',
      'ui.scen.noWorlds': 'Прохождений пока нет. Создайте первое — готовый мир или анкету.',
      'ui.scen.current': 'идёт',
      'ui.scen.continue': 'Продолжить',
      'ui.scen.delete': 'Удалить',
      'ui.scen.deleteConfirm': 'Удалить это прохождение? Запись этого мира пропадёт.',
      'ui.scen.newRun': 'Новое прохождение',
      'ui.scen.failed': 'Не вышло',
      'ui.scen.retryBuild': 'Собрать ещё раз',
      'ui.scen.errorNoNet': 'Нет связи с Pollinations',
      'ui.scen.errorNoNetText': 'Новый мир собирает рассказчик через ваш аккаунт Pollinations. Проверьте интернет и вход кнопкой в шапке; анкета сохранена — заполнять заново не нужно.',
      'ui.scen.errorNoServer': 'Сервер не отвечает',
      'ui.scen.errorNoServerText': 'Новый мир собирает рассказчик: нужен start.cmd и ключ. Анкета сохранена — заполнять заново не нужно.',
      'ui.scen.errorBadWorld': 'Мир вернулся с ошибками',
      'ui.scen.errorNeedKey': 'Для нового сценария нужен ключ Pollinations',
      'ui.scen.errorNeedKeyWeb': 'Анкета сохранена в этой вкладке. Подключите аккаунт Pollinations кнопкой в шапке; готовый мир запускается и без входа.',
      'ui.scen.errorNeedKeyLocal': 'Анкета сохранена в этой вкладке. Ключ вставляется в настройках; готовый мир запускается и без него.',
      'ui.scen.errorNotBuilt': 'Мир не собрался',
      'ui.scen.errorEdit': 'Правка не прошла проверку',
      'ui.scen.editAccepted': 'Правка принята',
      'ui.scen.presetFailed': 'Готовый мир не открылся',
      'ui.scen.startedPreset': 'Речной суконный город — запись начата',
      'ui.scen.startedWorld': 'Мир «{title}» — запись начата',
      'ui.scen.worldNotStarted': 'Мир не начался',
      'ui.scen.storageRejected': 'хранилище не приняло мир',
      'ui.scen.runNotOpened': 'Прохождение не открылось',
      'ui.scen.runNoState': 'его состояние не нашлось',
      'ui.scen.runOpened': 'Прохождение открыто',
      'ui.scen.checkSilent': 'проверка мира промолчала',
      'ui.scen.settings': 'Настройки',
      'ui.scen.unknownWorld': 'новый'
    }
  });

  const T = (key, vars) => I18N.t(key, vars);
  const otherLang = () => (I18N.lang() === 'ru' ? 'en' : 'ru');
  const nameOfLang = code => T(code === 'ru' ? 'ui.lang.nameRu' : 'ui.lang.nameEn');
  const wordOfLang = code => T(code === 'ru' ? 'ui.lang.wordRu' : 'ui.lang.wordEn');
  const dateLocale = () => (I18N.lang() === 'ru' ? 'ru-RU' : 'en-GB');

  // Название предмета по стабильному id: так смена языка работает и для старых
  // сейвов (02.db.js регистрирует db.inv.<id>.name/note, RU — прежние строки).
  function invField(item, field) {
    if (!item) return '';
    if (item.id) {
      const key = 'db.inv.' + item.id + '.' + field;
      if (I18N.has(key)) return T(key);
    }
    return item[field] || '';
  }

  // Веб-альфа (08.web.js): запросы идут прямо в Pollinations через BYOP-виджет.
  // Без входа в этой вкладке игра честно остаётся офлайн: говорит движок.
  const webMode = () => (typeof HRONIKA_WEB !== 'undefined' && HRONIKA_WEB.active);
  const liveNarrator = () => settings.bridge && (!webMode() || HRONIKA_WEB.isConnected());

  /* ---------------- Индикатор сохранения ----------------
     Показываем только то, что действительно знаем: «на сервере» — лишь после
     ответа сервера; без сервера честно говорим, что мир живёт в браузере. */
  const SAVE_STATES = ['local', 'pending', 'synced', 'error', 'offline'];

  function setSave(kind) {
    const el = $('saveState');
    if (!el) return;
    lastSaveKind = SAVE_STATES.indexOf(kind) >= 0 ? kind : 'local';
    const key = 'ui.save.' + lastSaveKind;
    el.setAttribute('data-state', lastSaveKind);
    el.textContent = T(key);
    el.title = T(key + 'Title');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SET_KEY);
      if (raw) Object.assign(settings, JSON.parse(raw));
    } catch (e) { /* defaults */ }
  }
  function saveSettings() {
    try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  function toast(msg, kind) {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    const text = document.createElement('span');
    text.textContent = msg;
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'toast-x';
    x.setAttribute('aria-label', T('ui.toast.close'));
    x.textContent = '×';
    let closed = false;
    const hide = () => {
      if (closed) return;
      closed = true;
      el.style.opacity = '0';
      el.style.transition = 'opacity .25s';
      setTimeout(() => el.remove(), 260);
    };
    x.addEventListener('click', hide);
    el.appendChild(text);
    el.appendChild(x);
    box.appendChild(el);
    setTimeout(hide, 6000);
  }

  /* ---------------- Хроника ---------------- */
  // Кадр лежит в lore/images. С сервера — через /media/, из файла — в переносимой
  // папке media/ рядом с HTML (её наполняет сборка build.py), без случайных путей.
  function mediaURL(name) {
    if (!name) return '';
    // P1-3: кадр из отдельного хранилища; если ключ вытеснен — пусто, и
    // bindFrames покажет «кадр не открылся» вместо падения хроники.
    if (typeof FRAMES !== 'undefined' && FRAMES.isRef(name)) return FRAMES.read(name) || '';
    if (/^data:image\//.test(name) || /^https?:\/\//.test(name)) return name;
    if (webMode()) return name; // на хостинге кадры приходят готовыми data:URL или именем из media/
    if (location.protocol === 'file:') return 'media/' + encodeURIComponent(name);
    return '/media/' + encodeURIComponent(name);
  }

  function entryHTML(e) {
    const stamp = '<div class="stamp"><b>' + T('ui.chronicle.dayStamp', { n: e.day }) + '</b>' + String(e.hour).padStart(2, '0') + ':' + String(e.minute || 0).padStart(2, '0') + '</div>';
    const paras = (e.paras || []).map(p => {
      const m = /^\*(.+)\*$/.exec(p);
      return m ? '<p class="state">' + esc(m[1]) + '</p>' : '<p>' + esc(p) + '</p>';
    }).join('');
    let why = '';
    if (e.breakdown && e.breakdown.length) {
      why = '<details class="why"><summary>' + T('ui.entry.why') + '</summary><ul>' +
        e.breakdown.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul></details>';
    }
    const act = e.action
      ? '<p class="act"><span>' + T('ui.entry.you') + '</span> ' + esc(e.action) + '</p>'
      : '';
    const frame = e.image
      ? '<figure class="frame"><div class="frame-box"><img alt="" src="' + mediaURL(e.image) + '">' +
        '<span class="frame-note">' + T('ui.entry.developing') + '</span></div>' +
        '<figcaption><span>' + esc(e.caption || '') + '</span>' +
        '<button class="linkish" type="button" data-retake="' + esc(e.image) + '">' + T('ui.entry.retake') + '</button></figcaption></figure>'
      : '';
    // e.source и e.kind приходят в том числе из импортированного сохранения:
    // в class попадают только известные значения, иначе это HTML-инъекция.
    const src = (e.source === 'model' || e.source === 'engine') ? e.source : '';
    const kind = String(e.kind || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
    const sign = src
      ? '<div class="sign ' + src + '">' + (src === 'model' ? T('ui.entry.narrator') : T('ui.entry.engine')) + (e.late ? T('ui.entry.late') : '') + '</div>'
      : '';
    return '<article class="entry ' + kind + '">' + stamp + act + paras + frame + why + sign + '</article>';
  }

  function scrollToEnd() {
    const box = $('chronicle');
    const last = box.lastElementChild;
    if (!last) return;
    try { last.scrollIntoView({ block: 'end' }); } catch (e) { box.scrollTop = box.scrollHeight; }
  }

  function daySepHTML(day) {
    return '<div class="day-sep"><span>' + esc(T('ui.day.sep', { n: day })) + '</span></div>';
  }

  // Пустой мир не должен быть тупиком: три первых шага прямо в записи.
  function starterActions() {
    const st = S();
    const p = DATA.places[st.place] || {};
    const links = (Array.isArray(p.links) ? p.links : []).filter(id => DATA.places[id]);
    const list = [{ text: T('ui.empty.look') }];
    if (links.length) list.push({ text: T('ui.map.go', { place: placeShort(links[0]) }) });
    list.push({ text: T('ui.empty.work') });
    return list;
  }

  function renderChronicle() {
    const box = $('chronicle');
    const log = S().log;
    if (!log.length) {
      const starters = starterActions();
      box.innerHTML = '<div class="empty-state"><strong>' + T('ui.chronicle.emptyStrong') + '</strong>' +
        T('ui.chronicle.empty') +
        '<div class="starters"><div class="starters-lab">' + esc(T('ui.empty.start')) + '</div>' +
        starters.map(s => '<button class="chip" type="button" data-cmd="' + esc(s.text) + '">' + esc(s.text) + '</button>').join('') +
        '</div></div>';
      box.querySelectorAll('[data-cmd]').forEach(b => {
        b.addEventListener('click', () => submit(b.getAttribute('data-cmd')));
      });
      return;
    }
    let lastDay = null;
    const parts = [];
    log.forEach(e => {
      if (e && e.day != null && e.day !== lastDay) {
        lastDay = e.day;
        parts.push(daySepHTML(e.day));
      }
      parts.push(entryHTML(e));
    });
    box.innerHTML = parts.join('');
    bindFrames();
  }

  function bindFrames() {
    document.querySelectorAll('.frame-box img').forEach(img => {
      const box = img.parentElement;
      if (img.complete && img.naturalWidth) { box.classList.add('ready'); return; }
      img.addEventListener('load', () => box.classList.add('ready'));
      img.addEventListener('error', () => {
        box.classList.add('failed');
        const n = box.querySelector('.frame-note');
        if (n) {
          n.textContent = T('ui.entry.frameFailed');
          n.title = img.getAttribute('src') || '';
        }
      });
    });
    document.querySelectorAll('[data-retake]').forEach(b => {
      b.addEventListener('click', () => retake(b.getAttribute('data-retake')));
    });
  }

  async function retake(image) {
    const note = prompt(T('ui.retake.prompt'), '');
    if (note === null) return;
    try {
      const r = await fetch('/api/retake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: image, note: note })
      });
      if (!r.ok) throw new Error(T('ui.err.server', { n: r.status }));
      const j = await r.json().catch(() => ({}));
      if (j && j.image) {
        const entry = S().log.find(x => x.image === image);
        if (entry) {
          entry.image = j.image;
          if (j.caption) entry.caption = j.caption;
          DB.save();
        }
        renderChronicle();
        toast(T('ui.retake.done'));
      } else {
        toast(T('ui.retake.queued'));
      }
    } catch (e) {
      toast(webMode() ? T('ui.retake.failWeb') : T('ui.retake.failLocal'), 'err');
    }
  }

  function addEntry(e) {
    // id, перенос старых записей в сжатый архив и сохранение — в DB.pushEntry
    DB.pushEntry(e);
    renderChronicle();
    scrollToEnd();
    return e;
  }

  /* ---------------- Панели состояния ---------------- */
  function renderClock() {
    $('clock').textContent = ENG.clockLabel();
    const w = S().world.weather;
    const word = w === 'storm' ? T('ui.weather.storm') : w === 'cloud' ? T('ui.weather.cloud') : T('ui.weather.clear');
    $('weather').textContent = word + ', ' + Math.round(S().world.temp) + '°';
    $('modeChip').textContent = ENG.modeLabel();
    // Полоска суток в шапке: видно, сколько дня уже прожито.
    const fill = $('dayfill');
    if (fill) {
      const c = S().clock;
      const done = ((Number(c.hour) || 0) * 60 + (Number(c.minute) || 0)) / 1440;
      fill.style.width = (Math.max(0, Math.min(1, done)) * 100).toFixed(2) + '%';
    }
  }

  function renderNeeds() {
    const n = S().hero.needs;
    const rows = [
      [T('ui.need.hunger'), 'hunger'], [T('ui.need.thirst'), 'thirst'], [T('ui.need.fatigue'), 'fatigue'],
      [T('ui.need.health'), 'health'], [T('ui.need.warmth'), 'warmth'], [T('ui.need.mood'), 'mood']
    ];
    $('needs').innerHTML = rows.map(([lab, key]) => {
      const v = Math.round(n[key]);
      const warn = v < 30 ? ' warn' : '';
      return '<div class="gauge"><span class="lab">' + lab + '</span><span class="val">' + v + '</span>' +
        '<div class="track"><div class="fill' + warn + '" style="width:' + Math.max(0, Math.min(100, v)) + '%"></div></div></div>';
    }).join('');
    const conds = S().hero.conditions.concat(S().hero.wounds.map(w => w.name));
    $('conditionHint').textContent = conds.length ? T('ui.conditions.prefix') + conds.join(', ') : T('ui.conditions.none');
  }

  function renderInv() {
    const inv = S().hero.inv;
    $('inv').innerHTML = inv.length
      ? inv.map(i => {
          const name = esc(invField(i, 'name'));
          const note = invField(i, 'note');
          return '<li><span>' + name + (note ? ' <em>' + esc(note) + '</em>' : '') + '</span><span class="n">' + i.qty + '</span></li>';
        }).join('')
      : '<li><span class="empty">' + T('ui.inv.empty') + '</span></li>';
    $('money').textContent = Math.round(S().hero.money.deniers);
  }

  function renderKnow() {
    const k = S().knowledge;
    const met = Object.values(S().people).filter(p => p.met);
    const block = (lab, arr, empty) =>
      '<div class="k-block"><div class="k-lab">' + lab + '</div>' +
      (arr.length ? arr.map(x => esc(x)).join('<br>') : '<span class="empty">' + empty + '</span>') + '</div>';
    $('know').innerHTML =
      block(T('ui.know.words'), k.words, T('ui.know.noWords')) +
      block(T('ui.know.people'), met.map(p => p.name + ' — ' + p.role), T('ui.know.noPeople')) +
      block(T('ui.know.rumors'), k.rumors.slice(0, 3), T('ui.know.noRumors'));
  }

  /* ---------------- Живой город: сцена, карта, пульс, улицы ----------------
     Всё читается из уже посчитанного состояния: движок не меняется, карта
     строится из связей мест пака, поэтому работает и для миров сценария. */
  const MAP_POS = {
    country: [88, 10], gates: [74, 22], church: [58, 18], begijnhof: [82, 40],
    belfry: [44, 24], clothhall: [24, 32], market: [46, 48], tavern: [66, 50],
    wharf: [16, 64], weavers: [32, 76], fullers: [54, 86], dyeworks: [72, 66]
  };

  function placeShort(id) {
    const p = (typeof DATA !== 'undefined' && DATA.places) ? DATA.places[id] : null;
    return (p && (p.short || p.name)) || String(id || '');
  }

  function placeName(id) {
    const p = (typeof DATA !== 'undefined' && DATA.places) ? DATA.places[id] : null;
    return (p && (p.name || p.short)) || String(id || '');
  }

  function mapFallback(i, n) {
    const a = (Math.PI * 2 * i) / Math.max(1, n) - Math.PI / 2;
    return [50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34];
  }

  function todWord() {
    const h = Number(S().clock.hour) || 0;
    if (h < 5) return T('ui.tod.night');
    if (h < 10) return T('ui.tod.morning');
    if (h < 15) return T('ui.tod.noon');
    if (h < 19) return T('ui.tod.evening');
    if (h < 23) return T('ui.tod.late');
    return T('ui.tod.night');
  }

  function clockOfT(value) {
    const tt = Math.max(0, Math.floor(Number(value) || 0));
    return { day: Math.floor(tt / 1440) + 1, hour: Math.floor((tt % 1440) / 60), minute: tt % 1440 % 60 };
  }

  function stageWord(stage) {
    const known = ['ok', 'strained', 'arrears', 'insolvent', 'halted'];
    return T('ui.stage.' + (known.indexOf(stage) >= 0 ? stage : 'unknown'));
  }

  function renderScene() {
    const box = $('scene');
    if (!box) return;
    const st = S();
    const p = DATA.places[st.place] || {};
    const danger = Math.max(0, Math.min(5, Number(p.danger) || 0));
    let dots = '';
    for (let i = 0; i < 5; i++) dots += '<i' + (i < danger ? ' class="on"' : '') + '></i>';
    const near = (typeof ENG !== 'undefined' && ENG.npcsHere) ? ENG.npcsHere().length : 0;
    box.innerHTML = '<div class="scene-name">' + esc(placeName(st.place)) + '</div>' +
      '<div class="scene-meta">' +
      '<span class="tod">' + esc(todWord()) + '</span>' +
      '<span class="dots" title="' + esc(T('ui.scene.danger', { n: danger })) + '">' + dots + '</span>' +
      '<span>' + esc(T('ui.scene.people', { n: near })) + '</span>' +
      '</div>';
  }

  function renderMap() {
    const box = $('townmap');
    if (!box) return;
    const places = DATA.places || {};
    const ids = Object.keys(places);
    const st = S();
    if (ids.length < 2) { box.innerHTML = ''; return; }
    const pos = {};
    ids.forEach((id, i) => { pos[id] = MAP_POS[id] || mapFallback(i, ids.length); });
    const here = st.place;
    const links = (places[here] && Array.isArray(places[here].links)) ? places[here].links : [];
    const near = {};
    links.forEach(id => { if (places[id]) near[id] = true; });
    const seen = {};
    let roads = '';
    ids.forEach(id => {
      const ls = places[id] && places[id].links;
      (Array.isArray(ls) ? ls : []).forEach(to => {
        if (!places[to] || !pos[to] || !pos[id]) return;
        const key = id < to ? id + '|' + to : to + '|' + id;
        if (seen[key]) return;
        seen[key] = true;
        const hot = (id === here && near[to]) || (to === here && near[id]);
        roads += '<line class="road' + (hot ? ' hot' : '') + '" x1="' + pos[id][0] + '" y1="' + pos[id][1] +
          '" x2="' + pos[to][0] + '" y2="' + pos[to][1] + '"/>';
      });
    });
    let nodes = '';
    ids.forEach(id => {
      const cls = id === here ? ' here' : (near[id] ? ' near' : ' far');
      nodes += '<g class="node' + cls + '" data-place="' + esc(id) + '" tabindex="' + (id === here ? '-1' : '0') +
        '" role="button" aria-label="' + esc(placeShort(id)) + '">' +
        '<rect x="' + (pos[id][0] - 2.4).toFixed(2) + '" y="' + (pos[id][1] - 2.4).toFixed(2) +
        '" width="4.8" height="4.8"/>' +
        (id === here ? '<circle class="halo" cx="' + pos[id][0] + '" cy="' + pos[id][1] + '" r="6.4"/>' : '') +
        '</g>';
    });
    box.innerHTML = '<svg viewBox="0 0 100 100" focusable="false">' +
      roads + nodes + '</svg>';
    box.querySelectorAll('.node[data-place]').forEach(node => {
      const id = node.getAttribute('data-place');
      const go = () => { if (id === S().place) return; submit(T('ui.map.go', { place: placeShort(id) })); };
      node.addEventListener('click', go);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); go(); }
      });
    });
    const cap = $('mapHere');
    if (cap) cap.textContent = placeShort(here);
  }

  function renderStreets() {
    const box = $('streets');
    if (!box) return;
    const st = S();
    const p = DATA.places[st.place] || {};
    const links = (Array.isArray(p.links) ? p.links : []).filter(id => DATA.places[id]);
    if (!links.length) {
      box.innerHTML = '<span class="street none">' + esc(T('ui.map.none')) + '</span>';
      return;
    }
    box.innerHTML = links.slice(0, 6).map(id =>
      '<button class="street" type="button" data-cmd="' + esc(T('ui.map.go', { place: placeShort(id) })) + '">' +
      esc(placeShort(id)) + '</button>').join('');
    box.querySelectorAll('[data-cmd]').forEach(b => {
      b.addEventListener('click', () => submit(b.getAttribute('data-cmd')));
    });
  }

  function renderPulse() {
    const box = $('pulse');
    if (!box) return;
    const st = S();
    const list = (st.agents && st.agents.list) ? st.agents.list : null;
    let people = '—';
    if (list) {
      let alive = 0;
      Object.keys(list).forEach(id => { if (list[id] && list[id].alive) alive++; });
      people = alive;
    }
    const econ = (st.econ2 && st.econ2.firms) ? st.econ2 : null;
    const price = econ ? econ.price.bread
      : ((st.world && st.world.prices) ? st.world.prices.bread : null);
    const rows = [];
    rows.push([T('ui.pulse.people'), people]);
    if (price != null) rows.push([T('ui.pulse.bread'), Number(price).toFixed(1)]);
    if (econ) {
      rows.push([T('ui.pulse.treasury'), Math.round(econ.town.money)]);
      rows.push([T('ui.pulse.mill'), stageWord(econ.firms.mill.stage)]);
      rows.push([T('ui.pulse.bakery'), stageWord(econ.firms.bakery.stage)]);
    }
    const journal = (st.agents && Array.isArray(st.agents.journal)) ? st.agents.journal : [];
    const dayStart = (Math.max(1, Number(st.clock.day) || 1) - 1) * 1440;
    let today = 0;
    journal.forEach(r => { if (r && Number(r.t) >= dayStart) today++; });
    rows.push([T('ui.pulse.deeds'), today]);
    let html = '<div class="kv">' + rows.map(row =>
      '<span>' + esc(row[0]) + '</span><b>' + esc(String(row[1])) + '</b>').join('') + '</div>';
    const last = journal.length ? journal[journal.length - 1] : null;
    if (last && Number.isFinite(Number(last.t))) {
      const c = clockOfT(last.t);
      const where = last.place ? placeShort(last.place) : '';
      const time = String(c.hour).padStart(2, '0') + ':' + String(c.minute).padStart(2, '0');
      html += '<p class="note">' + esc(T('ui.pulse.last', { where: where || '—', time: time })) + '</p>';
    } else {
      html += '<p class="note">' + esc(T('ui.pulse.quiet')) + '</p>';
    }
    box.innerHTML = html;
  }

  function renderPanel() {
    const st = S();
    const mode = ENG.mode();
    const panel = $('panel');
    let html = '';

    if (st.dead) {
      panel.innerHTML = '<div class="panel-head"><h2>' + T('ui.panel.deadTitle') + '</h2></div>' +
        '<p class="note" style="color:#c4735d">' + T('ui.panel.deadText') + '</p>' +
        '<div class="panel-actions"><button class="chip" data-act="snapshots">' + T('ui.panel.snapshot') + '</button>' +
        '<button class="chip" data-act="restart">' + T('ui.panel.restart') + '</button></div>';
      panel.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
        if (b.getAttribute('data-act') === 'restart') {
          if (!confirm(T('ui.panel.restartConfirm'))) return;
          DB.reset(); seedIntro(); renderAll(); renderChronicle(); return;
        }
        openModal('snapshots', snapshotsHTML());
        bindSnapshots();
      }));
      $('action').disabled = true;
      $('send').disabled = true;
      $('action').placeholder = T('ui.panel.ended');
      return;
    }

    if (mode === 'workshop' && st.business) {
      const b = st.business;
      const t = MODES.TYPES[b.type];
      const base = st.world.prices[t.out] || t.basePrice;
      const demand = Math.round(t.demand * Math.max(0.25, Math.min(1.7, 1 / Math.pow(b.price / base, 1.6))) * (st.world.marketDay ? 1.5 : 1));
      html += '<div class="panel-head"><h2>' + T('ui.prod.title') + '</h2><span class="small">' + esc(b.name) + '</span></div>';
      html += '<div class="badge">' + T('ui.prod.shift') + '</div>';
      html += '<div class="kv">' +
        '<span>' + T('ui.prod.workers') + '</span><b>' + b.workers + '</b>' +
        '<span>' + T('ui.prod.price') + '</span><b>' + b.price + '</b>' +
        '<span>' + T('ui.prod.demand') + '</span><b>' + demand + '</b>' +
        '<span>' + T('ui.prod.cash') + '</span><b>' + Math.round(b.cash) + '</b>' +
        '<span>' + T('ui.prod.stock') + '</span><b>' + Object.keys(b.stock).filter(k => b.stock[k] > 0).map(k => k + ': ' + Math.round(b.stock[k])).join(', ') || T('ui.prod.stockEmpty') + '</b>' +
        '</div>';
      html += '<div class="panel-actions">' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.prod.buy')) + '">' + T('ui.prod.buy') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.prod.make')) + '">' + T('ui.prod.make') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.prod.hire')) + '">' + T('ui.prod.hire') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.prod.price', { n: b.price + 0.5 })) + '">' + T('ui.prod.raise') + '</button>' +
        '</div>';
      if (b.ledger.length) {
        html += '<table class="ledger"><thead><tr><th>' + T('ui.prod.day') + '</th><th>' + T('ui.prod.made') + '</th><th>' + T('ui.prod.sold') + '</th><th class="n">' + T('ui.prod.cash') + '</th></tr></thead><tbody>' +
          b.ledger.slice(0, 6).map(l => '<tr><td>' + l.day + '</td><td>' + l.made + '</td><td>' + l.sold + '</td><td class="n ' + (l.cash >= 0 ? 'pos' : 'neg') + '">' + Math.round(l.cash) + '</td></tr>').join('') +
          '</tbody></table>';
      } else {
        html += '<p class="note">' + T('ui.prod.firstShift') + '</p>';
      }
      if (b.warnDebt) html += '<p class="note" style="color:#c4735d">' + T('ui.prod.debt') + '</p>';
    } else if (st.realm) {
      const r = st.realm;
      html += '<div class="panel-head"><h2>' + T('ui.realm.title') + '</h2><span class="small">' + T('ui.realm.month', { n: r.month }) + '</span></div>';
      html += '<div class="kv">' +
        '<span>' + T('ui.realm.treasury') + '</span><b>' + Math.round(r.treasury) + '</b>' +
        '<span>' + T('ui.realm.tax') + '</span><b>' + r.taxRate + '%</b>' +
        '<span>' + T('ui.realm.unrest') + '</span><b>' + Math.round(r.unrest) + '</b>' +
        '<span>' + T('ui.realm.legitimacy') + '</span><b>' + Math.round(r.legitimacy) + '</b>' +
        '<span>' + T('ui.realm.army') + '</span><b>' + r.army + '</b>' +
        '</div>';
      if (r.lastMonth) {
        html += '<p class="note">' + T('ui.realm.lastMonth', { income: r.lastMonth.income, upkeep: r.lastMonth.upkeep }) + '</p>';
      }
      html += '<table class="ledger"><thead><tr><th>' + T('ui.realm.land') + '</th><th>' + T('ui.realm.people') + '</th><th>' + T('ui.realm.unrest') + '</th><th class="n">' + T('ui.realm.garrison') + '</th></tr></thead><tbody>' +
        r.provinces.map(p => '<tr><td>' + esc(p.name) + '</td><td>' + p.pop + '</td><td>' + Math.round(p.unrest) + '</td><td class="n">' + p.garrison + '</td></tr>').join('') +
        '</tbody></table>';
      html += '<div class="panel-actions">' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.realm.tax')) + '">' + T('ui.realm.tax15') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.realm.recruit')) + '">' + T('ui.realm.recruit') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.realm.road')) + '">' + T('ui.realm.road') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.realm.campaign')) + '">' + T('ui.realm.campaign') + '</button>' +
        '</div>';
    } else if (mode === 'trade') {
      const p = st.world.prices;
      let breadPrice = p.bread;
      if (typeof ECON2 !== 'undefined' && ECON2) {
        try { breadPrice = ECON2.ensure(st).price.bread; } catch (e) { breadPrice = p.bread; }
      }
      html += '<div class="panel-head"><h2>' + T('ui.trade.title') + '</h2><span class="small">' + T('ui.trade.market') + '</span></div>';
      html += '<div class="kv"><span>' + T('ui.trade.purse') + '</span><b>' + Math.round(st.hero.money.deniers) + '</b><span>' + T('ui.trade.day') + '</span><b>' + st.clock.day + '</b></div>';
      html += '<table class="ledger"><thead><tr><th>' + T('ui.trade.good') + '</th><th class="n">' + T('ui.trade.price') + '</th></tr></thead><tbody>' +
        '<tr><td>' + T('ui.trade.bread') + '</td><td class="n">' + Number(breadPrice).toFixed(1) + '</td></tr>' +
        '<tr><td>' + T('ui.trade.stew') + '</td><td class="n">' + (p.stew || 2) + '</td></tr>' +
        '<tr><td>' + T('ui.trade.wine') + '</td><td class="n">' + (p.wine_cup || 2) + '</td></tr>' +
        '<tr><td>' + T('ui.trade.lodging') + '</td><td class="n">' + (p.lodging || 3) + '</td></tr>' +
        '</tbody></table>';
      html += '<p class="note">' + T('ui.trade.note') + '</p>';
      html += '<div class="panel-actions"><button class="chip" data-cmd="' + esc(T('ui.cmd.trade.bakery')) + '">' + T('ui.trade.openBakery') + '</button><button class="chip" data-cmd="' + esc(T('ui.cmd.trade.workshop')) + '">' + T('ui.trade.openWorkshop') + '</button></div>';
    } else {
      html += '<div class="panel-head"><h2>' + T('ui.survival.title') + '</h2><span class="small">' + T('ui.survival.day', { n: st.clock.day }) + '</span></div>';
      html += '<p class="note">' + T('ui.survival.note1') + '</p>';
      html += '<div class="kv"><span>' + T('ui.survival.hunger') + '</span><b>' + Math.round(100 - st.hero.needs.hunger) + '</b><span>' + T('ui.survival.thirst') + '</span><b>' + Math.round(100 - st.hero.needs.thirst) + '</b></div>';
      html += '<div class="panel-actions">' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.survival.work')) + '">' + T('ui.survival.work') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.survival.water')) + '">' + T('ui.survival.water') + '</button>' +
        '<button class="chip" data-cmd="' + esc(T('ui.cmd.survival.food')) + '">' + T('ui.survival.food') + '</button>' +
        '</div>';
      html += '<p class="note">' + T('ui.survival.note2') + '</p>';
    }

    // новости дня — общие для всех режимов
    const news = st.world.news.slice(0, 2);
    if (news.length) {
      html += '<div class="panel-head" style="margin-top:18px"><h2>' + T('ui.news.title') + '</h2></div>' +
        news.map(n => '<p class="note">— ' + esc(n.text) + '</p>').join('');
    }
    panel.innerHTML = html;
    panel.querySelectorAll('[data-cmd]').forEach(b => {
      b.addEventListener('click', () => submit(b.getAttribute('data-cmd')));
    });
  }

  function renderChips() {
    const st = S();
    const base = [
      T('ui.chip.look'), T('ui.chip.say'), T('ui.chip.back')
    ];
    const byPlace = {
      wharf: [T('ui.chip.wharf.work'), T('ui.chip.wharf.talk')],
      clothhall: [T('ui.chip.clothhall.talk'), T('ui.chip.clothhall.look')],
      market: [T('ui.chip.market.buy'), T('ui.chip.market.prices')],
      tavern: [T('ui.chip.tavern.order'), T('ui.chip.tavern.lodging')],
      weavers: [T('ui.chip.weavers.work'), T('ui.chip.weavers.look')],
      fullers: [T('ui.chip.fullers.hire'), T('ui.chip.fullers.water')],
      dyeworks: [T('ui.chip.dyeworks.hire'), T('ui.chip.dyeworks.dye')],
      gates: [T('ui.chip.gates.directions'), T('ui.chip.gates.pass')],
      belfry: [T('ui.chip.belfry.look'), T('ui.chip.belfry.talk')],
      church: [T('ui.chip.church.talk'), T('ui.chip.church.bread')],
      begijnhof: [T('ui.chip.begijnhof.water'), T('ui.chip.begijnhof.lodging')],
      country: [T('ui.chip.country.road'), T('ui.chip.country.look')]
    };
    const extra = byPlace[st.place] || [];
    const chips = extra.concat(base).slice(0, 5);
    $('chips').innerHTML = chips.map(c => '<button class="chip" type="button" data-cmd="' + esc(c) + '">' + esc(c) + '</button>').join('');
    $('chips').querySelectorAll('[data-cmd]').forEach(b => {
      b.addEventListener('click', () => submit(b.getAttribute('data-cmd')));
    });
  }

  function renderAll() {
    renderClock(); renderScene(); renderNeeds(); renderInv(); renderMap();
    renderKnow(); renderPulse(); renderPanel(); renderChips(); renderStreets();
  }

  /* ---------------- Ход ---------------- */
  function setBusy(v) {
    busy = v;
    $('send').disabled = v;
    $('action').disabled = v;
    $('send').textContent = v ? T('ui.send.busy') : T('ui.send.write');
  }

  async function submit(text) {
    if (busy) return;
    if (S().dead) { toast(T('ui.act.over'), 'warn'); return; }
    text = String(text || '').trim();
    if (!text) return;
    setBusy(true);
    const beforeNeeds = Object.assign({}, S().hero.needs);
    const res = ENG.act(text);
    lastRes = res;
    const delta = diffNeeds(beforeNeeds, S().hero.needs);
    const draw = settings.frames && shouldDraw(S(), res);
    const offline = NARR.compose(res);

    // Кнопка «сказать самому» живёт в ожидающей записи и работает всегда:
    // и с сервером, и без него — она отменяет ожидание ответа рассказчика.
    const ctl = new AbortController();
    let cancelled = false;
    const pendingId = 'pending-' + Date.now();
    const box = $('chronicle');
    const pend = document.createElement('article');
    pend.className = 'entry sys';
    pend.id = pendingId;
    pend.innerHTML = '<div class="stamp"><b>' + T('ui.chronicle.dayStamp', { n: S().clock.day }) + '</b>' + String(S().clock.hour).padStart(2, '0') + ':' + String(S().clock.minute).padStart(2, '0') + '</div>' +
      '<p class="pending">' + T('ui.pending.waiting') + '<span class="dots"></span> <button class="linkish" type="button" data-cancel>' + T('ui.pending.sayMyself') + '</button></p>';
    box.appendChild(pend);
    scrollToEnd();
    const cancelBtn = pend.querySelector('[data-cancel]');
    if (cancelBtn) cancelBtn.addEventListener('click', () => {
      cancelled = true;
      try { ctl.abort(); } catch (e) { /* уже отменено */ }
      const line = pend.querySelector('.pending');
      if (line) line.textContent = T('ui.pending.engine');
    });

    const turnId = 'd' + S().clock.day + '-' + Date.now().toString(36);
    // Не оставляем игрока в тишине: без входа Pollinations отвечает движок.
    if (webMode() && !HRONIKA_WEB.isConnected() && !bridgeWarned) {
      toast(T('ui.auth.disconnected'), 'warn');
      bridgeWarned = true;
    }
    let reply = null;
    if (liveNarrator() && !cancelled) {
      reply = await askNarrator(res, text, pend, turnId, draw, delta, {
        signal: ctl.signal,
        cancelled: () => cancelled
      });
    }

    // Правило: текст рассказчика не показывается, пока не прошёл проверку.
    // При нарушении — один корректирующий заход; если и он плох, говорит движок.
    let paras = reply ? reply.paras : offline.paragraphs;
    let violations = [];
    let fallbackShot = null;
    if (reply) {
      const first = MEMO.verify(paras, res, S());
      if (!first.ok) {
        // Кадр уже снят по состоянию мира — он не зависит от забракованного текста,
        // поэтому в запасном варианте оставляем его, а не выбрасываем впустую.
        fallbackShot = { image: reply.image, caption: reply.caption };
        const fixed = cancelled ? null : await askNarrator(res, text, pend, turnId, false, delta, {
          signal: ctl.signal,
          cancelled: () => cancelled,
          repair: first.issues
        });
        if (fixed) {
          const second = MEMO.verify(fixed.paras, res, S());
          if (second.ok) { reply = fixed; paras = fixed.paras; }
          else { violations = second.issues; reply = null; }
        } else {
          violations = first.issues;
          reply = null;
        }
        if (violations.length) {
          paras = offline.paragraphs;
          toast(T('ui.narrate.rules'), 'warn');
        }
      }
    }

    const p = document.getElementById(pendingId);
    if (p) p.remove();

    const entry = {
      kind: res.tier === 'fail' ? 'warn' : (ENG.need('health') < 30 ? 'danger' : ''),
      paras: paras,
      breakdown: res.breakdown,
      source: reply ? 'model' : 'engine',
      model: reply && reply.model ? reply.model : null,
      image: reply && reply.image ? reply.image : (fallbackShot && fallbackShot.image ? fallbackShot.image : null),
      caption: reply && reply.caption ? reply.caption : (fallbackShot && fallbackShot.caption ? fallbackShot.caption : null),
      turnId: turnId,
      action: text,
      intent: res.intent,
      inputMode: res.input_mode,
      volume: res.volume,
      visualActionRu: res.visual ? res.visual.visual_action_ru : '',
      tier: res.tier,
      place: S().place
    };

    if (violations.length) {
      entry.violations = violations;
      S().mem.violations.push({ at: Date.now(), turnId: turnId, issues: violations });
      if (S().mem.violations.length > 50) S().mem.violations.shift();
    }

    const saved = addEntry(entry);
    persistTurn(saved);
    if (liveNarrator() && !reply && !cancelled) watchLate(turnId, saved);

    setBusy(false);
    renderAll();
    $('action').value = '';
    updateCounter();
    try { $('action').focus({ preventScroll: true }); } catch (e) { $('action').focus(); }
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function applyReply(entry, j) {
    // Поздний ответ тоже не показываем без проверки: правила те же, что и в ходе.
    const fake = {
      text: entry.action || '',
      intent: entry.intent || '',
      input_mode: entry.inputMode || '',
      volume: entry.volume || '',
      facts: [],
      tier: entry.tier || 'ok'
    };
    const check = MEMO.verify(j.paras, fake, S());
    if (!check.ok) {
      S().mem.violations.push({ at: Date.now(), turnId: entry.turnId, issues: check.issues });
      if (S().mem.violations.length > 50) S().mem.violations.shift();
      DB.save();
      toast(T('ui.narrate.lateRules'), 'warn');
      return;
    }
    entry.paras = j.paras;
    entry.image = j.image || null;
    entry.caption = j.caption || null;
    entry.source = 'model';
    entry.late = true;
    DB.save();
    renderChronicle();
    persistTurn(entry, 'reply');
  }

  // Отправляет полное состояние и запись хода в память на сервере.
  // Без сервера молчит: игра остаётся рабочей как обычный файл.
  async function persistTurn(entry, stage) {
    setSave('pending');
    try {
      const body = {
        state: JSON.parse(DB.exportJSON()),
        entry: entry || null,
        stage: stage || 'settled'
      };
      const r = await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!r.ok) { setSave('error'); return; }
      const j = await r.json().catch(() => ({}));
      if (S().mem) S().mem.lastPersist = Date.now();
      setSave(j && j.saved === 'browser' ? 'local' : 'synced');
    } catch (e) {
      // моста нет — это нормально, но интерфейс не должен врать про сервер
      setSave('offline');
    }
  }

  // Если я ответил позже таймаута — запись всё равно перепишется, а не останется «движком».
  async function watchLate(id, entryRef) {
    const until = Date.now() + 6 * 60 * 1000;
    while (Date.now() < until) {
      await sleep(5000);
      try {
        const r = await fetch('/api/reply?id=' + encodeURIComponent(id), { cache: 'no-store' });
        const j = await r.json();
        if (j && !j.pending && j.paras && j.paras.length) {
          applyReply(entryRef, j);
          toast(T('ui.narrate.lateUpdated'));
          return;
        }
      } catch (e) { return; }
    }
  }

  // После перезагрузки проверяем последние записи, которые остались без ответа.
  async function recheckLatest() {
    const cand = S().log.filter(e => e.source === 'engine' && e.turnId).slice(-3);
    for (const e of cand) {
      try {
        const r = await fetch('/api/reply?id=' + encodeURIComponent(e.turnId), { cache: 'no-store' });
        const j = await r.json();
        if (j && !j.pending && j.paras && j.paras.length) applyReply(e, j);
      } catch (err) { return; }
    }
  }

  // Запись без turnId (сделана до обновления) — подбираем по последнему ходу.
  async function recoverLast() {
    const st = S();
    const last = st.log[st.log.length - 1];
    if (!last || last.source !== 'engine' || last.turnId) return;
    try {
      const r = await fetch('/api/latest', { cache: 'no-store' });
      const info = await r.json();
      if (!info || !info.id) return;
      const rr = await fetch('/api/reply?id=' + encodeURIComponent(info.id), { cache: 'no-store' });
      const rep = await rr.json();
      if (rep && !rep.pending && rep.paras && rep.paras.length) {
        last.turnId = info.id;
        applyReply(last, rep);
        toast(T('ui.narrate.lastUpdated'));
      }
    } catch (e) { /* моста нет — молчим */ }
  }

  function diffNeeds(before, after) {
    const out = {};
    Object.keys(after || {}).forEach(k => {
      const d = Math.round(((after[k] || 0) - ((before || {})[k] || 0)) * 10) / 10;
      if (d) out[k] = d;
    });
    return out;
  }

  // Новый кадр нужен, когда в сцене есть визуальная дельта: место, поза,
  // предметы или человек. Мысль и повторный разговор кадр не тратят.
  // Отдельное правило: у каждого места в режиме кадра должен быть хотя бы
  // один кадр — иначе первое «осмотреться» на новом месте остаётся без
  // картинки и режим кадра выглядит пустым.
  function shouldDraw(st, res) {
    const v = res && res.visual;
    if (!settings.frames || !v) return false;
    const log = st.log || [];
    if (!log.some(e => e.image && e.place === st.place)) return true;
    if (!v.needs_frame) return false;
    const last = log[log.length - 1];
    if (!last) return true;
    if (last.place !== st.place) return true;
    if (v.location_changed) return true;
    // та же поза и та же сцена — второй раз не рисуем
    if (last.visualActionRu && last.visualActionRu === v.visual_action_ru) return false;
    return true;
  }

  function packet(res, text, id, draw, delta) {
    const st = S();
    const memory = MEMO.relevant(st, text);
    return {
      id,
      at: new Date().toISOString(),
      lang: I18N.lang(),
      run: st.run || '',
      action: text,
      intent: res.intent,
      input_mode: res.input_mode,
      volume: res.volume,
      quote: res.quote || '',
      visual: res.visual || null,
      tier: res.tier,
      minutes: res.minutes,
      time: ENG.clockLabel(),
      place: ENG.place().name,
      placeId: st.place,
      delta: delta || {},
      mode: ENG.modeLabel(),
      facts: res.facts,
      breakdown: res.breakdown,
      personIds: (memory.рядом || []).map(p => p.id).filter(Boolean),
      people: memory.рядом,
      // Полный контекст, чтобы рассказчик не «вспоминал», а читал.
      memory: memory,
      briefing: MEMO.briefing(st),
      state: {
        needs: st.hero.needs,
        money: Math.round(st.hero.money.deniers),
        inv: st.hero.inv.map(i => (invField(i, 'name') || i.name) + ' ×' + i.qty),
        conditions: st.hero.conditions,
        business: st.business ? { name: st.business.name, workers: st.business.workers, price: st.business.price } : null,
        realm: st.realm ? { provinces: st.realm.provinces.length, treasury: Math.round(st.realm.treasury) } : null
      },
      full: JSON.parse(DB.exportJSON()),
      wantImage: !!draw,
      frames: !!draw,
      history: st.log.slice(-6).map(e => ({
        штамп: T('ui.chronicle.dayStamp', { n: e.day }) + ' ' + String(e.hour).padStart(2, '0') + ':' + String(e.minute || 0).padStart(2, '0'),
        вид: e.kind || '',
        текст: (e.paras || []).join(' ')
      }))
    };
  }

  // Короткий POST с таймаутом: модель может думать долго.
  // outer — внешний сигнал отмены (кнопка «сказать самому»).
  async function postJSON(url, body, timeoutMs, outer) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 60000);
    const relay = () => { try { ctrl.abort(); } catch (e) {} };
    if (outer) {
      if (outer.aborted) relay();
      else outer.addEventListener('abort', relay, { once: true });
    }
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      const j = await r.json().catch(() => ({}));
      return { ok: r.ok, status: r.status, data: j || {} };
    } finally {
      clearTimeout(timer);
      if (outer) outer.removeEventListener('abort', relay);
    }
  }

  async function askNarrator(res, text, pend, id, draw, delta, opts) {
    opts = opts || {};
    if (webMode() && !HRONIKA_WEB.isConnected()) return null;
    const pk = Object.assign(packet(res, text, id, draw, delta), opts.repair ? { repair: opts.repair } : {});

    // 1) Серверный рассказчик на Pollinations: брифинг уже внутри пакета.
    try {
      const r = await postJSON('/api/narrate', { packet: pk }, 75000, opts.signal);
      if (r.ok && r.data.paras && r.data.paras.length) {
        let image = null, caption = null;
        let paras = r.data.paras;
        if (draw) {
          let imageOk = false;
          try {
            const ir = await postJSON('/api/image', { packet: pk }, 90000, opts.signal);
            if (ir.ok && ir.data.image) { image = ir.data.image; caption = ir.data.caption || null; imageOk = true; }
            else if (ir.data && ir.data.error) toast(T('ui.narrate.framePrefix') + ir.data.error, 'warn');
          } catch (e) {
            toast(T('ui.narrate.frameNoServer'), 'warn');
          }
          if (!imageOk) {
            // Кадра нет — сухой текст остался бы без мира: просим литературный вариант того же хода.
            try {
              const r2 = await postJSON('/api/narrate',
                { packet: Object.assign({}, pk, { frames: false, variant: 'prose' }) }, 75000, opts.signal);
              if (r2.ok && r2.data.paras && r2.data.paras.length) paras = r2.data.paras;
            } catch (e) { /* пусть остаётся сухой текст */ }
          }
        }
        return { paras: paras, image: image, caption: caption, model: r.data.model || null };
      }
      if (r.status !== 404) {
        const msg = (r.data && r.data.error) || T('ui.err.server', { n: r.status });
        toast(T('ui.narrate.prefix') + msg, 'warn');
        return null;   // сервер жив, но модель не ответила — движок не ждём
      }
    } catch (e) {
      if (opts.cancelled && opts.cancelled()) return null;
      if (webMode()) {
        toast(T('ui.narrate.noAnswer'), 'warn');
        return null;
      }
      /* сервера нет — пробуем старый мост ниже */
    }

    // 2) Старый мост: turn.json → рассказчик → reply.json (сервер без /api/narrate).
    try {
      const r = await fetch('/api/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pk),
        signal: opts.signal
      });
      if (!r.ok) throw new Error(T('ui.err.server', { n: r.status }));
    } catch (e) {
      if (!bridgeWarned) {
        toast(T('ui.narrate.notConnected'), 'warn');
        bridgeWarned = true;
      }
      return null;
    }
    const started = Date.now();
    while (Date.now() - started < settings.timeout * 1000 && !(opts.cancelled && opts.cancelled())) {
      await sleep(1200);
      try {
        const rr = await fetch('/api/reply?id=' + encodeURIComponent(id), { cache: 'no-store', signal: opts.signal });
        const j = await rr.json();
        if (j && !j.pending && j.paras && j.paras.length) return j;
      } catch (e) { /* ждём дальше */ }
      const line = pend.querySelector('.pending');
      if (line && Date.now() - started > 15000) line.firstChild.textContent = T('ui.pending.stillWriting');
    }
    return null;
  }

  /* ---------------- Модальные окна ---------------- */
  function openModal(kind, html) {
    modalKind = kind || 'settings';
    $('modalTitle').textContent = T('ui.modal.' + modalKind);
    $('modalBody').innerHTML = html;
    $('modal').hidden = false;
    const first = $('modalBody').querySelector('input,button,select,textarea');
    if (first) first.focus();
  }
  function closeModal() {
    $('modal').hidden = true;
    modalKind = '';
    // Настройки открывались из экрана сценария — возвращаем игрока на экран.
    if (scen.fromSettings) {
      scen.fromSettings = false;
      openScenario(scen.step || 'form');
    }
  }

  function snapshotsHTML() {
    const st = S();
    if (!st) return '<p class="note">' + T('ui.snap.none') + '</p>';
    return st.snapshots.map((s, i) =>
      '<div class="snap"><span>' + esc(s.label) + ' <span class="meta">' + new Date(s.at).toLocaleString(dateLocale()) + '</span></span>' +
      '<button class="btn mini" data-restore="' + i + '">' + T('ui.snap.restore') + '</button></div>').join('') ||
      '<p class="note">' + T('ui.snap.none2') + '</p>';
  }

  function bindSnapshots() {
    document.querySelectorAll('[data-restore]').forEach(b => {
      b.addEventListener('click', () => {
        const i = parseInt(b.getAttribute('data-restore'), 10);
        if (!confirm(T('ui.snap.confirm'))) return;
        if (DB.restore(i)) { renderAll(); renderChronicle(); closeModal(); toast(T('ui.snap.done')); }
      });
    });
  }

  function settingsHTML() {
    const web = webMode();
    const narratorField = web
      ? '<div class="field"><label><input type="checkbox" id="bridgeOn" ' + (settings.bridge ? 'checked' : '') + '> ' + T('ui.set.bridgeWeb') + '</label>' +
        '<span class="help">' + T('ui.set.bridgeWebHelp') + '</span></div>'
      : '<div class="field"><label><input type="checkbox" id="bridgeOn" ' + (settings.bridge ? 'checked' : '') + '> ' + T('ui.set.bridgeLocal') + '</label>' +
        '<span class="help">' + T('ui.set.bridgeLocalHelp') + '</span></div>' +
        '<div class="field"><label for="bridgeTimeout">' + T('ui.set.timeout') + '</label><input id="bridgeTimeout" type="number" min="10" max="180" value="' + settings.timeout + '"></div>';
    const keyField = web
      ? '<div class="field"><label>' + T('ui.set.account') + '</label><div class="note" id="polStatus">' + T('ui.set.checking') + '</div>' +
        '<span class="help">' + T('ui.set.accountHelp') + '</span></div>'
      : '<div class="field"><label>' + T('ui.set.key') + '</label><div class="note" id="polStatus">' + T('ui.set.checking') + '</div>' +
        '<div class="row"><input id="polKey" type="password" placeholder="sk_…" style="flex:1;min-width:160px">' +
        '<button class="btn" id="polSave" type="button">' + T('ui.set.saveKey') + '</button>' +
        '<button class="btn ghost" id="polClear" type="button">' + T('ui.set.removeKey') + '</button></div>' +
        '<span class="help">' + T('ui.set.keyHelp') + '</span></div>';
    const stateRow = web
      ? '<div class="row"><button class="btn" id="snapNow" type="button">' + T('ui.set.snapNow') + '</button>' +
        '<button class="btn ghost" id="exportBtn" type="button">' + T('ui.set.export') + '</button>' +
        '<button class="btn ghost" id="importBtn" type="button">' + T('ui.set.import') + '</button>' +
        '<input type="file" id="importFile" accept=".json,application/json" hidden></div>' +
        '<p class="note">' + T('ui.set.webNote') + '</p>'
      : '<div class="row"><button class="btn" id="snapNow" type="button">' + T('ui.set.snapNow') + '</button>' +
        '<button class="btn" id="pushState" type="button">' + T('ui.set.pushState') + '</button>' +
        '<button class="btn ghost" id="exportBtn" type="button">' + T('ui.set.export') + '</button>' +
        '<button class="btn ghost" id="importBtn" type="button">' + T('ui.set.import') + '</button>' +
        '<input type="file" id="importFile" accept=".json,application/json" hidden></div>' +
        '<p class="note">' + T('ui.set.localNote') + '</p>';
    // Переключатель языка: тот же I18N.setLang, что и у кнопки #btnLang в шапке.
    const langField = '<div class="field"><label for="langSelect">' + T('ui.set.lang') + '</label>' +
      '<select id="langSelect" aria-label="' + esc(T('ui.set.lang')) + '">' +
      I18N.langs().map(code => '<option value="' + esc(code) + '"' + (code === I18N.lang() ? ' selected' : '') + '>' + esc(nameOfLang(code)) + '</option>').join('') +
      '</select>' +
      '<span class="help">' + T('ui.set.langHelp') + '</span></div>';
    return '' +
      narratorField +
      langField +
      '<div class="field"><label>' + T('ui.set.view') + '</label>' +
      '<div class="view-modes">' +
      '<button type="button" class="btn mode-btn' + (settings.frames ? ' active' : '') + '" data-view="frame">' + T('ui.set.viewFrame') + '</button>' +
      '<button type="button" class="btn mode-btn' + (!settings.frames ? ' active' : '') + '" data-view="prose">' + T('ui.set.viewProse') + '</button>' +
      '</div>' +
      '<span class="help">' + T('ui.set.viewHelp') + '</span></div>' +
      '<div class="field"><label>' + T('ui.set.scenario') + '</label>' +
      '<div class="row"><button class="btn" id="scenarioFromSettings" type="button">' + T('ui.set.scenarioBtn') + '</button></div>' +
      '<span class="help">' + T('ui.set.scenarioHelp') + '</span></div>' +
      '<div class="sep"></div>' +
      keyField +
      '<div class="row"><button class="btn" id="saveSettings" type="button">' + T('ui.set.save') + '</button></div>' +
      '<div class="sep"></div>' +
      stateRow +
      '<div class="sep"></div>' + snapshotsHTML() +
      '<div class="sep"></div>' +
      '<div class="row"><button class="btn" id="resetBtn" type="button">' + T('ui.set.reset') + '</button></div>' +
      '<p class="note">' + T('ui.set.resetNote') + '</p>';
  }

  function memoryHTML() {
    const st = S();
    if (!st) return '<p class="note">' + T('ui.mem.notStarted') + '</p>';
    const k = st.knowledge;
    const people = Object.values(st.people).filter(p => p.met);
    const facts = k.facts.length ? k.facts.map(f => '<li>' + esc(f) + '</li>').join('') : '<li class="note" style="list-style:none">' + T('ui.mem.nothing') + '</li>';
    const words = k.words.length ? k.words.join(', ') : T('ui.mem.none');
    const rumors = st.world.news.slice(0, 6).map(n => '<li>' + esc(n.text) + ' <span class="meta">' + T('ui.chronicle.dayStamp', { n: n.day }) + '</span></li>').join('') || '<li>' + T('ui.mem.quiet') + '</li>';
    const ppl = people.map(p => '<li>' + esc(p.name) + ' — ' + esc(p.role) + ', ' + (p.attitude >= 0 ? T('ui.mem.attitudeUp') : T('ui.mem.attitudeDown')) + ' (' + p.attitude + ')</li>').join('') || '<li>' + T('ui.mem.noone') + '</li>';
    const integ = (() => { const v = DB.validate(); return v.ok ? T('ui.mem.integrityOk') : T('ui.mem.integrity') + v.issues.join('; '); })();
    const viol = (st.mem && st.mem.violations) || [];
    const violHTML = viol.length
      ? viol.slice(-3).reverse().map(v =>
          '<li>' + esc((v.issues || []).join('; ')) + ' <span class="meta">' + new Date(v.at).toLocaleString(dateLocale()) + '</span></li>').join('')
      : '<li>' + T('ui.mem.noViolations') + '</li>';
    const worldLang = st.lang
      ? '<p class="note">' + T('ui.mem.worldLang', { lang: T(st.lang === 'ru' ? 'ui.mem.langRu' : 'ui.mem.langEn') }) + '</p>'
      : '';
    return '' +
      '<p class="note">' + T('ui.mem.lead') +
      T('ui.mem.schema') + DB.schema + T('ui.mem.records') + st.log.length + T('ui.mem.archive') + (st.archive || []).length + ' · ' + esc(integ) + '.</p>' +
      worldLang +
      '<div class="field"><label>' + T('ui.mem.words') + '</label><div class="note">' + esc(words) + '</div></div>' +
      '<div class="field"><label>' + T('ui.mem.people') + '</label><ul class="inv" style="padding-left:16px">' + ppl + '</ul></div>' +
      '<div class="field"><label>' + T('ui.mem.rumors') + '</label><ul class="inv" style="padding-left:16px">' + rumors + '</ul></div>' +
      '<div class="field"><label>' + T('ui.mem.facts') + '</label><ul class="inv" style="padding-left:16px">' + facts + '</ul></div>' +
      '<div class="field"><label>' + T('ui.mem.check') + '</label><ul class="inv" style="padding-left:16px">' + violHTML + '</ul></div>' +
      (webMode()
        ? '<p class="note">' + T('ui.mem.webNote') + '</p>'
        : '<div class="row"><button class="btn" id="restoreFromServer" type="button">' + T('ui.mem.restore') + '</button></div>' +
          '<p class="note">' + T('ui.mem.localNote') + '</p>') +
      '<details class="why"><summary>' + T('ui.mem.briefing') + '</summary><pre style="white-space:pre-wrap;font-size:10px;color:#8d8270;max-height:40vh;overflow:auto">' +
      esc(MEMO.briefing(st)) +
      '</pre></details>' +
      '<details class="why"><summary>' + T('ui.mem.full') + '</summary><pre style="white-space:pre-wrap;font-size:10px;color:#8d8270;max-height:40vh;overflow:auto">' +
      esc(JSON.stringify({ clock: st.clock, hero: st.hero, world: st.world, business: st.business, realm: st.realm }, null, 1)) +
      '</pre></details>';
  }

  // Статус рассказчика и моделей — с сервера, ключ целиком не возвращается.
  async function polStatus() {
    const el = $('polStatus');
    if (!el) return;
    const web = webMode();
    try {
      const r = await fetch('/api/config', { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || T('ui.err.server', { n: r.status }));
      const t = j.text_models && j.text_models[0];
      const viewText = settings.frames ? T('ui.set.viewFrame') : T('ui.set.viewProse');
      el.textContent = web
        ? (j.key_configured ? T('ui.pol.accountOn') : T('ui.pol.accountOff')) +
          T('ui.pol.narrator') + (t ? t.name : '?') +
          T('ui.pol.frames') + (j.image_model || '?') +
          T('ui.pol.view') + viewText
        : (j.key_configured ? T('ui.pol.keyYes') : T('ui.pol.keyNo')) +
          T('ui.pol.narrator') + (t ? (t.name + ' — ' + t.prompt + '/' + t.completion + T('ui.pol.perMillion')) : '?') +
          T('ui.pol.frames') + j.image_model +
          T('ui.pol.view') + viewText;
    } catch (e) {
      el.textContent = web ? T('ui.pol.noInternet') : T('ui.pol.noServer');
    }
  }

  function bindSettings() {
    const scenBtn = $('scenarioFromSettings');
    if (scenBtn) scenBtn.addEventListener('click', () => {
      $('modal').hidden = true;
      modalKind = '';
      scen.fromSettings = false;
      openScenario('start');
    });
    const langSel = $('langSelect');
    if (langSel) langSel.addEventListener('change', () => {
      // Подписчик I18N.onChange сам перерисует модал и подпись кнопки в шапке.
      I18N.setLang(langSel.value);
    });
    const save = $('saveSettings');
    if (save) save.addEventListener('click', () => {
      const b = $('bridgeOn');
      const t = $('bridgeTimeout');
      if (b) settings.bridge = b.checked;
      if (t) settings.timeout = Math.max(10, Math.min(180, parseInt(t.value, 10) || 60));
      saveSettings();
      if (S()) { S().ui.frames = !!settings.frames; DB.save(); }
      toast(T('ui.set.saved'));
    });
    document.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        settings.frames = btn.getAttribute('data-view') === 'frame';
        document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b === btn));
        saveSettings();
        if (S()) { S().ui.frames = !!settings.frames; DB.save(); }
        toast(settings.frames ? T('ui.set.framesOn') : T('ui.set.framesOff'));
      });
    });
    const polSave = $('polSave');
    if (polSave) polSave.addEventListener('click', async () => {
      const field = $('polKey');
      const value = field ? field.value.trim() : '';
      if (!value) { toast(T('ui.set.insertKey'), 'warn'); return; }
      polSave.disabled = true;
      const r = await postJSON('/api/key', { key: value }, 15000);
      polSave.disabled = false;
      if (r.ok) {
        if (field) field.value = '';
        toast(T('ui.set.keySaved'));
        polStatus();
      } else {
        toast(T('ui.set.failed') + ((r.data && r.data.error) || r.status), 'err');
      }
    });
    const polClear = $('polClear');
    if (polClear) polClear.addEventListener('click', async () => {
      const r = await postJSON('/api/key', { key: '' }, 15000);
      if (r.ok) { toast(T('ui.set.keyRemoved')); polStatus(); }
      else toast(T('ui.set.failed') + ((r.data && r.data.error) || r.status), 'err');
    });
    polStatus();
    const snap = $('snapNow');
    if (snap) snap.addEventListener('click', () => { DB.snapshot(); toast(T('ui.snap.made')); closeModal(); });
    const push = $('pushState');
    if (push) push.addEventListener('click', async () => {
      if (!S()) { toast(T('ui.set.noWorld'), 'warn'); return; }
      push.disabled = true;
      const label = push.textContent;
      push.textContent = T('ui.set.saving');
      try {
        const r = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: DB.exportJSON()
        });
        if (!r.ok) throw new Error(T('ui.err.server', { n: r.status }));
        const j = await r.json();
        setSave('synced');
        toast(T('ui.set.stateSaved', { n: j.day }));
      } catch (e) {
        setSave('offline');
        toast(T('ui.set.needServer'), 'err');
      } finally {
        push.disabled = false;
        push.textContent = label;
      }
    });
    const exp = $('exportBtn');
    if (exp) exp.addEventListener('click', () => {
      if (!S()) { toast(T('ui.set.noWorld'), 'warn'); return; }
      const blob = new Blob([DB.exportBundle()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = T('ui.set.exportPrefix') + S().clock.day + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    const imp = $('importBtn');
    if (imp) imp.addEventListener('click', () => $('importFile').click());
    const file = $('importFile');
    if (file) file.addEventListener('change', () => {
      const f = file.files[0];
      if (!f) return;
      const fr = new FileReader();
      fr.onload = async () => {
        try {
          const text = String(fr.result || '');
          let isBundle = false;
          try { const probe = JSON.parse(text); isBundle = !!(probe && probe.kind === 'chronika-bundle'); } catch (e) { /* обычный сейв */ }
          if (isBundle) await DB.importBundle(text);
          else DB.importJSON(text);
          syncIndex(true);
          renderAll(); renderChronicle(); closeModal();
          migrateFrames();
          setSave('local');
          toast(T('ui.set.loaded'));
        } catch (e) {
          toast(T('ui.set.failed') + e.message, 'err');
        }
      };
      fr.readAsText(f, 'utf-8');
    });
    const reset = $('resetBtn');
    if (reset) reset.addEventListener('click', () => {
      if (!confirm(T('ui.set.resetConfirm'))) return;
      DB.reset();
      seedIntro();
      renderAll(); renderChronicle(); closeModal();
      setSave('local');
    });
    bindSnapshots();
  }

  // Мир можно поднять из серверной памяти, если браузер её потерял.
  async function restoreFromServer(silent) {
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      if (!r.ok) throw new Error(T('ui.err.server', { n: r.status }));
      const j = await r.json();
      if (!j.state || !j.state.hero) throw new Error(T('ui.mem.noStateServer'));
      DB.importJSON(JSON.stringify(j.state));
      syncIndex(true);
      renderAll();
      renderChronicle();
      scrollToEnd();
      migrateFrames();
      setSave('synced');
      if (!silent) toast(T('ui.mem.restored', { n: S().clock.day }));
      return true;
    } catch (e) {
      if (!silent) toast(T('ui.set.failed') + e.message, 'err');
      return false;
    }
  }

  function bindMemory() {
    const btn = $('restoreFromServer');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (!confirm(T('ui.mem.restoreConfirm'))) return;
      btn.disabled = true;
      const ok = await restoreFromServer(false);
      btn.disabled = false;
      if (ok) closeModal();
    });
  }

  /* ---------------- Экран сценария ----------------
     Поток по docs/SCENARIO.md §1 и §7:
       старт → анкета → ожидание → предпросмотр → «Начать»;
       «Готовый мир» и список прохождений работают в браузере, без сервера;
       новый мир собирает рассказчик: POST /api/scenario (409 no_key → «Настройки»).
     Названия эпохи и места остаются только в меню: в игре их не произносят. */
  const SCEN_DRAFT = 'chronica.scenarioDraft.v1';
  const SCEN_SEEN = 'chronica.scenarioSeen.v1';
  let scen = {
    step: '', world: null, payload: null, busy: false, ctl: null,
    cancelled: false, edit: false, error: null, fromSettings: false
  };

  /* --- sessionStorage: черновик анкеты и флаг первого захода --- */
  function sessGet(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function sessSet(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* приватный режим */ } }
  function scenarioSeen() { return sessGet(SCEN_SEEN) === '1'; }
  function markScenarioSeen() { sessSet(SCEN_SEEN, '1'); }

  function draftRead() {
    const raw = sessGet(SCEN_DRAFT);
    if (!raw) return null;
    try { const j = JSON.parse(raw); return (j && typeof j === 'object') ? j : null; } catch (e) { return null; }
  }
  function draftWrite(sc) {
    try { sessSet(SCEN_DRAFT, JSON.stringify(sc || {})); } catch (e) { /* места нет — не страшно */ }
  }
  function draftExists() {
    const d = draftRead();
    if (!d) return false;
    const h = d.hero || {};
    return !!(d.epoch || d.place || d.season || d.tone || d.order || d.names || d.situation || d.brief ||
      h.name || h.origin || h.trade);
  }
  function draftValues() {
    const d = draftRead() || {};
    const h = d.hero || {};
    return {
      epoch: d.epoch || '', place: d.place || '', season: normSeason(d.season || ''),
      tone: d.tone || '', order: d.order || '', names: d.names || '',
      situation: d.situation || '', brief: d.brief || '',
      heroName: h.name || T('ui.scen.heroDefault'), heroAge: h.age == null ? 23 : h.age,
      heroOrigin: h.origin || '', heroTrade: h.trade || '',
      heroMoney: h.money == null ? 0 : h.money
    };
  }

  /* --- аккуратные вызовы контракта §2/§4/§5: если поток данных ещё не подключён,
         экран не падает, а работает с тем, что есть --- */
  function dataDefaultWorld() {
    if (typeof DATA.defaultWorld === 'function') {
      try { const w = DATA.defaultWorld(I18N.lang()); if (w && w.data) return w; } catch (e) { /* ниже запасной вариант */ }
    }
    return {
      v: 1, wv: DATA.worldVersion, title: DATA.title || T('ui.world.defaultTitle'), scenario: null, lang: I18N.lang(),
      data: {
        start: DATA.start, intro: DATA.intro, places: DATA.places, npcs: DATA.npcs,
        prices: DATA.prices, news: DATA.news, landmarks: DATA.landmarks,
        recipes: DATA.recipes || null, realmTemplate: DATA.realmTemplate || null
      }
    };
  }
  function checkWorld(world) {
    if (typeof DATA.checkWorld === 'function') {
      try {
        const r = DATA.checkWorld(world);
        if (r && typeof r === 'object') return { ok: !!r.ok, issues: Array.isArray(r.issues) ? r.issues : [] };
        return { ok: false, issues: [T('ui.scen.checkSilent')] };
      } catch (e) {
        return { ok: false, issues: [String((e && e.message) || e)] };
      }
    }
    return { ok: true, issues: [] };
  }
  function createWorld(world) {
    if (typeof DB.createWorld === 'function') {
      try { return DB.createWorld(world); } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
    }
    // Хранилище прохождений ещё не подключено — применяем мир и играем дальше.
    if (typeof DATA.applyWorld === 'function') { try { DATA.applyWorld(world); } catch (e) { /* молчим */ } }
    return { ok: true, id: null };
  }
  function worldsInfo() {
    if (typeof DB.worlds === 'function') {
      try {
        const w = DB.worlds() || {};
        return { active: w.active || null, list: Array.isArray(w.list) ? w.list : [] };
      } catch (e) { /* показываем пустой список */ }
    }
    return { active: null, list: [] };
  }
  function activateScenarioWorld(id) {
    if (typeof DB.activateWorld !== 'function') return null;
    try {
      const result = DB.activateWorld(id);
      if (result) syncIndex(true);
      return result;
    } catch (e) { return null; }
  }
  function removeScenarioWorld(id) {
    if (typeof DB.deleteWorld !== 'function') return false;
    try { return DB.deleteWorld(id) !== false; } catch (e) { return false; }
  }

  /* --- мелкие конструкторы полей --- */
  function fieldValue(id) {
    const el = $(id);
    return el ? String(el.value == null ? '' : el.value).trim() : '';
  }
  function intOr(value, fallback) {
    const n = parseInt(value, 10);
    return isFinite(n) ? n : fallback;
  }
  function scenInput(id, label, value, help, type, extra) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label>' +
      '<input id="' + id + '" type="' + (type || 'text') + '"' + (extra || '') +
      ' value="' + esc(value == null ? '' : value) + '">' +
      (help ? '<span class="help">' + esc(help) + '</span>' : '') + '</div>';
  }
  function scenArea(id, label, value, help) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label>' +
      '<textarea id="' + id + '" rows="3" maxlength="1200">' + esc(value == null ? '' : value) + '</textarea>' +
      (help ? '<span class="help">' + esc(help) + '</span>' : '') + '</div>';
  }
  function scenSelect(id, label, value, options, help) {
    const opts = (options || []).map(o =>
      '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'
    ).join('');
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label>' +
      '<select id="' + id + '">' + opts + '</select>' +
      (help ? '<span class="help">' + esc(help) + '</span>' : '') + '</div>';
  }


  // Сезон хранится в черновике как значение текущего языка; при смене языка
  // переводим его, чтобы выбор в анкете не потерялся.
  function normSeason(value) {
    const toEn = { 'весна': 'spring', 'лето': 'summer', 'осень': 'autumn', 'зима': 'winter' };
    const toRu = { 'spring': 'весна', 'summer': 'лето', 'autumn': 'осень', 'winter': 'зима' };
    if (!value) return '';
    return I18N.lang() === 'en' ? (toEn[value] || value) : (toRu[value] || value);
  }

  /* --- анкета §2 --- */
  function scenarioFormHTML() {
    const v = draftValues();
    const seasons = [
      ['', T('ui.scen.seasonAny')],
      [T('ui.scen.seasonSpring'), T('ui.scen.seasonSpring')],
      [T('ui.scen.seasonSummer'), T('ui.scen.seasonSummer')],
      [T('ui.scen.seasonAutumn'), T('ui.scen.seasonAutumn')],
      [T('ui.scen.seasonWinter'), T('ui.scen.seasonWinter')]
    ];
    return scenarioErrorHTML() +
      '<p class="scenario-lead">' + T('ui.scen.leadForm') + '</p>' +
      '<div class="scenario-form">' +
        '<div class="scenario-group"><h2>' + T('ui.scen.world') + '</h2><div class="scenario-grid">' +
          scenInput('scEpoch', T('ui.scen.epoch'), v.epoch, T('ui.scen.epochHelp')) +
          scenInput('scPlace', T('ui.scen.place'), v.place, T('ui.scen.placeHelp')) +
          scenSelect('scSeason', T('ui.scen.season'), v.season, seasons, '') +
          scenInput('scTone', T('ui.scen.tone'), v.tone, T('ui.scen.toneHelp')) +
          scenInput('scOrder', T('ui.scen.order'), v.order, T('ui.scen.orderHelp')) +
          scenInput('scNames', T('ui.scen.names'), v.names, T('ui.scen.namesHelp')) +
        '</div></div>' +
        '<div class="scenario-group"><h2>' + T('ui.scen.hero') + '</h2><div class="scenario-grid">' +
          scenInput('scHeroName', T('ui.scen.heroName'), v.heroName, T('ui.scen.heroNameHelp')) +
          scenInput('scHeroAge', T('ui.scen.heroAge'), v.heroAge, '', 'number', ' min="14" max="90"') +
          scenInput('scHeroOrigin', T('ui.scen.heroOrigin'), v.heroOrigin, T('ui.scen.heroOriginHelp')) +
          scenInput('scHeroTrade', T('ui.scen.heroTrade'), v.heroTrade, T('ui.scen.heroTradeHelp')) +
          scenInput('scHeroMoney', T('ui.scen.heroMoney'), v.heroMoney, T('ui.scen.heroMoneyHelp'), 'number', ' min="0" max="200"') +
        '</div></div>' +
        '<div class="scenario-group"><h2>' + T('ui.scen.begin') + '</h2>' +
          scenArea('scSituation', T('ui.scen.situation'), v.situation, T('ui.scen.situationHelp')) +
          scenArea('scBrief', T('ui.scen.brief'), v.brief, T('ui.scen.briefHelp')) +
        '</div>' +
      '</div>' +
      '<div class="scenario-actions">' +
        '<button class="btn ghost" id="scenarioBack" type="button">' + T('ui.scen.back') + '</button>' +
        '<button class="btn write" id="scenarioBuild" type="button">' + T('ui.scen.build') + '</button>' +
      '</div>' +
      '<p class="note">' + T('ui.scen.buildNote') + '</p>';
  }

  /* --- ожидание ответа модели --- */
  function scenarioWaitHTML() {
    return '<div class="scenario-wait">' +
      '<p class="pending">' + T('ui.scen.waiting') + '<span class="dots"></span></p>' +
      '<p class="note">' + T('ui.scen.waitNote') + '</p>' +
      '<div class="scenario-actions"><button class="btn ghost" id="scenarioCancel" type="button">' + T('ui.scen.cancel') + '</button></div>' +
      '</div>';
  }

  /* --- карточка предпросмотра с инлайн-правкой --- */
  function scenarioPreviewHTML() {
    const w = scen.world || {};
    const d = w.data || {};
    const places = d.places || {};
    const npcs = d.npcs || {};
    const prices = d.prices || {};
    const start = d.start || {};
    const intro = Array.isArray(d.intro) ? d.intro : [];
    const editing = !!scen.edit;
    const placeIds = Object.keys(places);
    const npcIds = Object.keys(npcs);
    const priceRows = [['bread', T('ui.scen.priceBread')], ['ale', T('ui.scen.priceAle')], ['cloth', T('ui.scen.priceCloth')]]
      .filter(p => prices[p[0]] != null)
      .map(p => '<tr><td>' + esc(p[1]) + '</td><td class="n">' + esc(prices[p[0]]) + '</td></tr>')
      .join('');
    const placeRows = placeIds.map(id => {
      const p = places[id] || {};
      const sub = esc(p.short || '') + (p.work && p.work.name ? ' · ' + esc(T('ui.scen.workLabel', { name: p.work.name })) : '');
      if (editing) {
        return '<li><label class="scenario-label" for="scEditPlace-' + esc(id) + '">' + esc(id) + '</label>' +
          '<input id="scEditPlace-' + esc(id) + '" type="text" maxlength="40" value="' + esc(p.name || '') + '">' +
          '<span class="scenario-sub">' + sub + '</span></li>';
      }
      return '<li><b>' + esc(p.name || id) + '</b><span class="scenario-sub">' + sub + '</span></li>';
    }).join('');
    const npcRows = npcIds.map(id => {
      const n = npcs[id] || {};
      const sub = esc(n.role || '') + (n.place && places[n.place] ? ' · ' + esc(places[n.place].name) : '');
      if (editing) {
        return '<li><label class="scenario-label" for="scEditNpc-' + esc(id) + '">' + esc(id) + '</label>' +
          '<input id="scEditNpc-' + esc(id) + '" type="text" maxlength="30" value="' + esc(n.name || '') + '">' +
          '<span class="scenario-sub">' + sub + '</span></li>';
      }
      return '<li><b>' + esc(n.name || id) + '</b><span class="scenario-sub">' + sub + '</span></li>';
    }).join('');
    const titleBlock = editing
      ? '<div class="field"><label for="scEditTitle">' + T('ui.scen.titleLabel') + '</label>' +
        '<input id="scEditTitle" type="text" maxlength="60" value="' + esc(w.title || '') + '"></div>'
      : '<h2 class="scenario-title">' + esc(w.title || T('ui.scen.newWorldTitle')) + '</h2>';
    const tone = (w.scenario && w.scenario.tone) || '';
    const toneBlock = editing
      ? scenInput('scEditTone', T('ui.scen.tone'), tone, '')
      : (tone ? '<p class="scenario-meta">' + esc(T('ui.scen.toneMeta', { tone: tone })) + '</p>' : '');
    const startPlaceName = (places[start.place] && places[start.place].name) || start.place || T('ui.scen.notSet');
    const startBlock = editing
      ? '<div class="scenario-grid">' +
        scenSelect('scEditStart', T('ui.scen.startPlace'), start.place || '',
          placeIds.map(id => [id, (places[id] && places[id].name) || id]), '') +
        scenInput('scEditHour', T('ui.scen.startHour'), start.hour == null ? 6 : start.hour, '0–23', 'number', ' min="0" max="23"') +
        '</div>'
      : '<p class="scenario-start">' + esc(startPlaceName) +
        ' · ' + esc(T('ui.scen.day', { n: start.day == null ? 1 : start.day })) +
        ' · ' + String(start.hour == null ? 0 : start.hour).padStart(2, '0') + ':' +
        String(start.minute == null ? 0 : start.minute).padStart(2, '0') + '</p>';
    const introBlock = intro.length
      ? intro.map(p => '<p class="scenario-intro-p">' + esc(p) + '</p>').join('')
      : '<p class="note">' + T('ui.scen.introNone') + '</p>';
    const actions = editing
      ? '<button class="btn ghost" id="scenarioEditCancel" type="button">' + T('ui.scen.editCancel') + '</button>' +
        '<button class="btn write" id="scenarioEditSave" type="button">' + T('ui.scen.editSave') + '</button>'
      : '<button class="btn ghost" id="scenarioRetry" type="button">' + T('ui.scen.retry') + '</button>' +
        '<button class="btn" id="scenarioEdit" type="button">' + T('ui.scen.edit') + '</button>' +
        '<button class="btn write" id="scenarioStart" type="button">' + T('ui.scen.beginBtn') + '</button>';
    return '<div class="scenario-preview">' +
        '<div class="scenario-preview-head"><span class="badge">' + (editing ? T('ui.scen.previewEdit') : T('ui.scen.previewNew')) + '</span>' +
        titleBlock + toneBlock + '</div>' +
        '<div class="scenario-preview-grid">' +
          '<div class="scenario-block"><h3>' + T('ui.scen.places') + ' (' + placeIds.length + ')</h3>' +
            '<ul class="scenario-list">' + (placeRows || '<li>' + T('ui.scen.noPlaces') + '</li>') + '</ul></div>' +
          '<div class="scenario-block"><h3>' + T('ui.scen.people') + ' (' + npcIds.length + ')</h3>' +
            '<ul class="scenario-list">' + (npcRows || '<li>' + T('ui.scen.noPeople') + '</li>') + '</ul></div>' +
        '</div>' +
        '<div class="scenario-block"><h3>' + T('ui.scen.prices') + '</h3><table class="ledger"><tbody>' +
          (priceRows || '<tr><td>' + T('ui.scen.noPrices') + '</td></tr>') + '</tbody></table></div>' +
        '<div class="scenario-block"><h3>' + T('ui.scen.start') + '</h3>' + startBlock + '</div>' +
        '<div class="scenario-block"><h3>' + T('ui.scen.intro') + '</h3>' + introBlock + '</div>' +
      '</div>' +
      scenarioErrorHTML() +
      '<div class="scenario-actions">' + actions + '</div>' +
      (editing ? '<p class="note">' + T('ui.scen.editNote') + '</p>' : '');
  }

  /* --- стартовая карточка --- */
  function scenarioStartHTML() {
    const w = worldsInfo();
    const count = w.list.length;
    return scenarioErrorHTML() +
      '<p class="scenario-lead">' + T('ui.scen.startCardLead') + '</p>' +
      '<div class="scenario-cards">' +
        '<button class="scenario-card" type="button" data-scenario="preset">' +
          '<span class="scenario-card-kind">' + T('ui.scen.presetKind') + '</span>' +
          '<strong>' + T('ui.scen.presetTitle') + '</strong>' +
          '<span>' + T('ui.scen.presetText') + '</span>' +
          '<span class="scenario-card-go">' + T('ui.scen.presetGo') + '</span>' +
        '</button>' +
        '<button class="scenario-card" type="button" data-scenario="new">' +
          '<span class="scenario-card-kind">' + T('ui.scen.newKind') + '</span>' +
          '<strong>' + T('ui.scen.newTitle') + '</strong>' +
          '<span>' + T('ui.scen.newText') + '</span>' +
          '<span class="scenario-card-go">' + T('ui.scen.newGo') + '</span>' +
        '</button>' +
      '</div>' +
      '<div class="scenario-links">' +
        '<button class="linkish" type="button" data-scenario="worlds">' + T('ui.scen.worlds') +
          (count ? ' (' + count + ')' : '') + '</button>' +
        (draftExists() ? '<span class="scenario-draft-note">' + T('ui.scen.draftSaved') + '</span>' : '') +
      '</div>';
  }

  /* --- мои прохождения --- */
  function scenarioWorldsHTML() {
    const w = worldsInfo();
    const rows = w.list.map(x => {
      const id = x.id;
      const isActive = !!w.active && id === w.active;
      let created = '';
      try { created = x.createdAt ? new Date(x.createdAt).toLocaleDateString(dateLocale()) : ''; } catch (e) { created = ''; }
      return '<div class="scenario-world' + (isActive ? ' active' : '') + '" data-world-id="' + esc(id) + '">' +
        '<div class="scenario-world-text"><strong>' + esc(x.title || T('ui.world.defaultTitle')) + '</strong>' +
          '<span class="scenario-sub">' + esc(x.wv || '') + (created ? ' · ' + esc(created) : '') + '</span></div>' +
        '<div class="row">' +
          '<button class="btn mini" type="button" data-world-id="' + esc(id) + '" data-world-act="use"' +
            (isActive ? ' disabled' : '') + '>' + (isActive ? T('ui.scen.current') : T('ui.scen.continue')) + '</button>' +
          '<button class="btn mini ghost" type="button" data-world-id="' + esc(id) + '" data-world-act="delete">' + T('ui.scen.delete') + '</button>' +
        '</div></div>';
    }).join('');
    return '<p class="scenario-lead">' + T('ui.scen.worldsLead') + '</p>' +
      (rows ? '<div class="scenario-worlds">' + rows + '</div>'
            : '<p class="note">' + T('ui.scen.noWorlds') + '</p>') +
      scenarioErrorHTML() +
      '<div class="scenario-actions">' +
        '<button class="btn ghost" id="scenarioBack" type="button">' + T('ui.scen.back') + '</button>' +
        '<button class="btn write" id="scenarioNew" type="button">' + T('ui.scen.newRun') + '</button>' +
      '</div>';
  }

  function scenarioErrorHTML() {
    const e = scen.error;
    if (!e) return '';
    const issues = (e.issues || []).slice(0, 12);
    return '<div class="errorbox" role="alert"><strong>' + esc(e.title || T('ui.scen.failed')) + '</strong>' +
      (e.text ? '<div>' + esc(e.text) + '</div>' : '') +
      (issues.length ? '<ul>' + issues.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>' : '') +
      '<div class="row">' +
        (e.settings ? '<button class="btn" id="scenarioSettings" type="button">' + T('ui.scen.settings') + '</button>' : '') +
        (e.retry ? '<button class="btn ghost" id="scenarioRetryBuild" type="button">' + T('ui.scen.retryBuild') + '</button>' : '') +
      '</div></div>';
  }

  function renderScenario() {
    const scr = $('scenarioScreen');
    const box = $('scenarioBody');
    if (!scr || !box) return;
    const step = scen.step || 'start';
    let html = '';
    if (step === 'form') html = scenarioFormHTML();
    else if (step === 'wait') html = scenarioWaitHTML();
    else if (step === 'preview') html = scenarioPreviewHTML();
    else if (step === 'worlds') html = scenarioWorldsHTML();
    else html = scenarioStartHTML();
    box.innerHTML = html;
    const close = $('scenarioClose');
    if (close) close.textContent = step === 'start' ? T('ui.scen.later') : T('ui.scen.close');
    const first = box.querySelector('button, input, select, textarea');
    if (first && document.activeElement !== first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
  }

  function openScenario(step) {
    const scr = $('scenarioScreen');
    if (!scr) return;
    scen.step = step || 'start';
    if (scen.step === 'start' || scen.step === 'form') scen.error = null;
    scr.hidden = false;
    document.body.classList.add('scenario-open');
    renderScenario();
  }

  function closeScenario(silent) {
    const scr = $('scenarioScreen');
    if (scr) scr.hidden = true;
    document.body.classList.remove('scenario-open');
    markScenarioSeen();
    scen.step = '';
    scen.busy = false;
    scen.ctl = null;
    scen.edit = false;
    scen.error = null;
    // Экран закрыли, а мира нет — «Позже» играет в каноне, а не в пустоте.
    if (!DB.state) { try { DB.reset(); } catch (e) { /* без мира играть не в чем */ } }
    if (!silent) refreshGame('');
  }

  // Перерисовка игры после создания/переключения мира: интро нового мира и фокус в ввод.
  function refreshGame(message) {
    if (!DB.state) { try { DB.reset(); } catch (e) { /* ничего */ } }
    if (!DB.state) return;
    seedIntro();
    renderAll();
    renderChronicle();
    scrollToEnd();
    updateCounter();
    setSave('local');
    try { $('action').focus({ preventScroll: true }); } catch (e) { $('action').focus(); }
    if (message) toast(message);
  }

  /* --- сборка анкеты и запрос к серверу --- */
  function formPayload() {
    return {
      epoch: fieldValue('scEpoch'),
      place: fieldValue('scPlace'),
      season: fieldValue('scSeason'),
      tone: fieldValue('scTone'),
      order: fieldValue('scOrder'),
      names: fieldValue('scNames'),
      hero: {
        name: fieldValue('scHeroName') || T('ui.scen.heroDefault'),
        age: intOr(fieldValue('scHeroAge'), 23),
        origin: fieldValue('scHeroOrigin'),
        trade: fieldValue('scHeroTrade'),
        money: Math.max(0, intOr(fieldValue('scHeroMoney'), 0))
      },
      situation: fieldValue('scSituation'),
      brief: fieldValue('scBrief').slice(0, 1200)
    };
  }

  function scenarioOnInput() {
    if (scen.step !== 'form') return;
    draftWrite(formPayload());
  }

  async function buildScenarioWorld(again) {
    if (scen.busy) return;
    const scenario = (again && scen.payload) ? scen.payload : formPayload();
    scen.payload = scenario;
    draftWrite(scenario);
    scen.error = null;
    scen.step = 'wait';
    scen.busy = true;
    scen.cancelled = false;
    const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    scen.ctl = ctl;
    renderScenario();
    let r = null;
    let err = null;
    try {
      r = await postJSON('/api/scenario', { scenario: scenario, lang: I18N.lang() }, 240000, ctl ? ctl.signal : null);
    } catch (e) {
      err = e;
    } finally {
      scen.busy = false;
      scen.ctl = null;
    }
    if (scen.cancelled) { scen.cancelled = false; return; }
    const data = (r && r.data) || {};
    if (err) {
      scen.step = 'form';
      scen.error = webMode()
        ? {
            title: T('ui.scen.errorNoNet'),
            text: T('ui.scen.errorNoNetText'),
            settings: true, retry: true
          }
        : {
            title: T('ui.scen.errorNoServer'),
            text: T('ui.scen.errorNoServerText'),
            settings: true, retry: true
          };
      renderScenario();
      return;
    }
    if (r.ok && data.world) {
      const chk = checkWorld(data.world);
      if (!chk.ok) {
        scen.step = 'form';
        scen.error = { title: T('ui.scen.errorBadWorld'), issues: chk.issues, retry: true };
        renderScenario();
        return;
      }
      scen.world = data.world;
      scen.step = 'preview';
      scen.error = null;
      renderScenario();
      return;
    }
    if (r.status === 409 || data.code === 'no_key') {
      scen.step = 'form';
      scen.error = {
        title: T('ui.scen.errorNeedKey'),
        text: webMode() ? T('ui.scen.errorNeedKeyWeb') : T('ui.scen.errorNeedKeyLocal'),
        settings: true, retry: true
      };
      renderScenario();
      return;
    }
    scen.step = 'form';
    scen.error = {
      title: T('ui.scen.errorNotBuilt'),
      text: data.error || T('ui.err.server', { n: r ? r.status : '—' }),
      issues: Array.isArray(data.issues) ? data.issues : [],
      settings: true, retry: true
    };
    renderScenario();
  }

  function cancelScenarioBuild() {
    scen.cancelled = true;
    scen.busy = false;
    if (scen.ctl) { try { scen.ctl.abort(); } catch (e) { /* уже отменено */ } }
    scen.ctl = null;
    scen.step = 'form';
    renderScenario();
    toast(T('ui.scen.cancelled'));
  }

  function beginScenarioEdit() {
    if (!scen.world) return;
    scen.edit = true;
    scen.error = null;
    renderScenario();
  }

  function saveScenarioEdit() {
    if (!scen.world) return;
    const w = JSON.parse(JSON.stringify(scen.world));
    w.data = w.data || {};
    const d = w.data;
    d.places = d.places || {};
    d.npcs = d.npcs || {};
    d.start = d.start || {};
    const title = fieldValue('scEditTitle');
    if (title) w.title = title;
    const tone = fieldValue('scEditTone');
    if (tone) { w.scenario = w.scenario || {}; w.scenario.tone = tone; }
    Object.keys(d.places).forEach(id => {
      const v = fieldValue('scEditPlace-' + id);
      if (v) d.places[id].name = v;
    });
    Object.keys(d.npcs).forEach(id => {
      const v = fieldValue('scEditNpc-' + id);
      if (v) d.npcs[id].name = v;
    });
    const startId = fieldValue('scEditStart');
    if (startId && d.places[startId]) d.start.place = startId;
    const hourText = fieldValue('scEditHour');
    if (hourText !== '') d.start.hour = Math.min(23, Math.max(0, intOr(hourText, d.start.hour || 0)));
    const chk = checkWorld(w);
    if (!chk.ok) {
      scen.error = { title: T('ui.scen.errorEdit'), issues: chk.issues };
      renderScenario();
      return;
    }
    scen.world = w;
    scen.edit = false;
    scen.error = null;
    renderScenario();
    toast(T('ui.scen.editAccepted'));
  }

  /* --- запуск миров --- */
  function startPresetWorld() {
    const world = dataDefaultWorld();
    const r = createWorld(world);
    if (!r || r.ok === false) {
      scen.error = { title: T('ui.scen.presetFailed'), text: (r && r.error) || '' };
      renderScenario();
      return;
    }
    closeScenario(true);
    refreshGame(T('ui.scen.startedPreset'));
  }

  function startScenarioWorld() {
    if (!scen.world) return;
    const world = scen.world;
    const r = createWorld(world);
    if (!r || r.ok === false) {
      scen.error = { title: T('ui.scen.worldNotStarted'), text: (r && r.error) || T('ui.scen.storageRejected') };
      renderScenario();
      return;
    }
    scen.world = null;
    closeScenario(true);
    refreshGame(T('ui.scen.startedWorld', { title: world.title || T('ui.scen.unknownWorld') }));
  }

  function useScenarioWorld(id) {
    if (!id) return;
    activateScenarioWorld(id);
    if (!DB.state) {
      scen.step = 'worlds';
      scen.error = { title: T('ui.scen.runNotOpened'), text: T('ui.scen.runNoState') };
      renderScenario();
      return;
    }
    closeScenario(true);
    refreshGame(T('ui.scen.runOpened'));
  }

  function deleteScenarioWorld(id) {
    if (!id) return;
    if (!confirm(T('ui.scen.deleteConfirm'))) return;
    removeScenarioWorld(id);
    if (!DB.state) { scen.step = 'start'; scen.error = null; renderScenario(); return; }
    if (!worldsInfo().list.length) scen.step = 'start';
    renderScenario();
  }

  /* --- настройки из экрана: модал поверх, затем возвращаемся на экран --- */
  function openScenarioSettings() {
    scen.fromSettings = true;
    const scr = $('scenarioScreen');
    if (scr) scr.hidden = true;
    openModal('settings', settingsHTML());
    bindSettings();
  }

  function scenarioOnClick(e) {
    const target = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!target) return;
    const worldAct = target.getAttribute('data-world-act');
    if (worldAct) {
      const id = target.getAttribute('data-world-id');
      if (worldAct === 'use') useScenarioWorld(id);
      else if (worldAct === 'delete') deleteScenarioWorld(id);
      return;
    }
    const kind = target.getAttribute('data-scenario');
    if (kind) {
      if (kind === 'preset') startPresetWorld();
      else if (kind === 'new') { scen.step = 'form'; scen.error = null; renderScenario(); }
      else if (kind === 'worlds') { scen.step = 'worlds'; scen.error = null; renderScenario(); }
      return;
    }
    switch (target.id) {
      case 'scenarioClose': closeScenario(); break;
      case 'scenarioBack': scen.error = null; scen.step = 'start'; renderScenario(); break;
      case 'scenarioBuild': buildScenarioWorld(false); break;
      case 'scenarioCancel': cancelScenarioBuild(); break;
      case 'scenarioRetry': buildScenarioWorld(true); break;
      case 'scenarioRetryBuild': buildScenarioWorld(true); break;
      case 'scenarioEdit': beginScenarioEdit(); break;
      case 'scenarioEditSave': saveScenarioEdit(); break;
      case 'scenarioEditCancel': scen.edit = false; scen.error = null; renderScenario(); break;
      case 'scenarioStart': startScenarioWorld(); break;
      case 'scenarioNew': scen.step = 'form'; scen.error = null; renderScenario(); break;
      case 'scenarioSettings': openScenarioSettings(); break;
      default: break;
    }
  }

  function bindScenario() {
    if (!$('scenarioScreen')) return;
    if ($('scenarioClose')) $('scenarioClose').addEventListener('click', () => closeScenario());
    const body = $('scenarioBody');
    if (!body) return;
    body.addEventListener('click', scenarioOnClick);
    body.addEventListener('input', scenarioOnInput);
    body.addEventListener('change', scenarioOnInput);
  }

  function seedIntro() {
    if (!DB.state) return;
    const st = S();
    if (st.log.length) return;
    addEntry({ kind: '', paras: DATA.intro, breakdown: [] });
    st.knowledge.facts.push(T('ui.intro.factLang'));
    st.knowledge.facts.push(T('ui.intro.factPhone'));
    DB.save();
  }

  /* ---------------- Приборы ввода и раскладка ---------------- */
  function updateCounter() {
    const input = $('action');
    const el = $('counter');
    if (!input || !el) return;
    const max = parseInt(input.getAttribute('maxlength'), 10) || 400;
    const n = input.value.length;
    el.textContent = n + '/' + max;
    el.classList.toggle('near', n > max - 40);
  }

  // Нижний док приклеен к экрану, поэтому хронике нужен отступ ровно по его высоте,
  // а не магическое число: считаем фактическую высоту и держим её в --dock-h.
  function trackDock() {
    const dock = document.querySelector('.dock');
    if (!dock) return;
    const apply = () => {
      const h = Math.ceil(dock.getBoundingClientRect().height);
      if (h > 0) document.documentElement.style.setProperty('--dock-h', h + 'px');
    };
    apply();
    if (window.ResizeObserver) {
      try { new ResizeObserver(apply).observe(dock); return; } catch (e) { /* старый браузер */ }
    }
    window.addEventListener('resize', apply);
  }

  /* ---------------- Переключатель языка ----------------
     Кнопка #btnLang приходит из index.tpl.html (её правит i18n-core) и показывает
     язык, на который переключит: EN-режим → «RU», RU-режим → «EN».
     I18N.setLang сам применяет data-i18n к DOM; подписчик перерисовывает динамику. */
  function applyLangButton() {
    const btn = $('btnLang');
    if (!btn) return;
    const next = otherLang();
    const label = T('ui.lang.switchTo', { lang: nameOfLang(next) });
    btn.textContent = next.toUpperCase();
    btn.setAttribute('title', label);
    btn.setAttribute('aria-label', label);
    btn.setAttribute('data-lang-next', next);
  }

  function rerenderModal() {
    if (!$('modal') || $('modal').hidden) return;
    const kind = modalKind || 'settings';
    const html = kind === 'memory' ? memoryHTML() : kind === 'snapshots' ? snapshotsHTML() : settingsHTML();
    openModal(kind, html);
    if (kind === 'memory') bindMemory();
    else if (kind === 'snapshots') bindSnapshots();
    else bindSettings();
  }

  function rerenderScenario() {
    const scr = $('scenarioScreen');
    if (!scr || scr.hidden) return;
    // Анкета не теряет введённое: черновик уже в sessionStorage, но перепишем
    // его из полей перед перерисовкой (сезон нормализуется по языку).
    if (scen.step === 'form') draftWrite(formPayload());
    renderScenario();
  }

  /* Старый мир, записанный на другом языке, — мягкая подсказка, без блокировки. */
  function checkWorldLang() {
    const st = DB.state;
    if (!st || !st.lang || st.lang === I18N.lang()) return;
    const key = (st.run || '') + '|' + st.lang + '|' + I18N.lang();
    if (langHintKey === key) return;
    langHintKey = key;
    toast(T('ui.lang.worldMismatch', { lang: wordOfLang(st.lang) }), 'warn');
  }

  function onLangChange() {
    I18N.applyDom(document);
    applyLangButton();
    setSave(lastSaveKind);
    if (DB.state) {
      renderAll();
      renderChronicle();
    }
    if (busy) $('send').textContent = T('ui.send.busy');
    const act = $('action');
    if (act && !act.hasAttribute('data-i18n-ph')) act.setAttribute('placeholder', T('ui.act.placeholder'));
    if (DB.state && DB.state.dead && act) act.placeholder = T('ui.panel.ended');
    rerenderModal();
    rerenderScenario();
    updateCounter();
    checkWorldLang();
  }

  function bind() {
    $('composer').addEventListener('submit', e => {
      e.preventDefault();
      submit($('action').value);
    });
    const input = $('action');
    if (input) {
      input.addEventListener('input', updateCounter);
      // Обычный Enter отправляет действие один раз; Shift+Enter оставляем как есть.
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        e.preventDefault();
        submit(input.value);
      });
    }
    const langBtn = $('btnLang');
    if (langBtn) langBtn.addEventListener('click', () => { I18N.setLang(otherLang()); });
    I18N.onChange(onLangChange);
    $('btnSettings').addEventListener('click', () => {
      openModal('settings', settingsHTML());
      bindSettings();
    });
    document.addEventListener('hronika:auth', () => {
      const connected = webMode() && HRONIKA_WEB.isConnected();
      toast(connected ? T('ui.auth.connected') : T('ui.auth.disconnected'));
      if ($('polStatus')) polStatus();
    });
    $('btnMemory').addEventListener('click', () => { openModal('memory', memoryHTML()); bindMemory(); });
    const scenOpen = $('btnScenario');
    if (scenOpen) scenOpen.addEventListener('click', () => openScenario('start'));
    bindScenario();
    $('modalClose').addEventListener('click', closeModal);
    $('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (!$('modal').hidden) { closeModal(); return; }
        const scr = $('scenarioScreen');
        if (scr && !scr.hidden) {
          if (scen.step === 'wait') cancelScenarioBuild();
          else closeScenario();
          return;
        }
      }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.defaultPrevented) {
        e.preventDefault();
        submit($('action').value);
      }
    });
  }

  /* T0.5: каталог истории из журнала и архива. Пустой каталог собирается
     заново, импорт чужого мира — принудительно; иначе хватает инкремента. */
  function syncIndex(force) {
    if (!DB.state || typeof INDEX === 'undefined' || !INDEX) return;
    const st = DB.state;
    const rows = [];
    (st.log || []).forEach(e => rows.push(e));
    (st.archive || []).forEach(a => rows.push({
      id: a.id, day: a.day, hour: a.hour, minute: a.minute, place: '',
      action: a.text || '', source: a.source || '', run: st.run, stage: 'archived'
    }));
    try {
      INDEX.init({ rows: rows, state: st, run: st.run, force: !!force }).catch(function () { });
    } catch (e) { /* каталог, не библиотека */ }
  }

  function boot() {
    loadSettings();
    I18N.applyDom(document);
    applyLangButton();
    const hadSave = DB.hasSave();
    DB.boot();
    // T1.2/T1.8: скрытие вкладки — пауза без догона; возврат продолжает
    // ровно с того же T_sim, реальное время на мир не влияет.
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.bindVisibility === 'function') {
      SIM.bindVisibility(document);
      if (document.hidden && DB.state) SIM.pause(DB.state, 'hidden');
    }
    bind();
    // Загруженный старый сейв мог сам переключить язык (DB.boot → I18N.setLang):
    // подписка уже стоит, поэтому применяем разметку и подпись кнопки ещё раз.
    I18N.applyDom(document);
    applyLangButton();
    setSave('local');
    updateCounter();
    // Хранилище прохождений может быть пустым: тогда играть пока не в чем,
    // и стартовый экран — единственный вход. Остальное рисуем только с миром.
    if (DB.state) {
      renderAll();
      renderChronicle();
      scrollToEnd();
    }
    // P1-3: старые сохранения с data:URL переносим в отдельные ключи.
    migrateFrames();
    syncIndex(false);
    trackDock();
    if (DB.state) {
      if (hadSave) {
        seedIntro();
      } else if (webMode()) {
        // В веб-версии серверной памяти нет: пустое сохранение — начинаем с чистого листа.
        seedIntro();
        renderAll();
        renderChronicle();
        scrollToEnd();
      } else {
        // Браузер пуст — возможно, мир остался в памяти на сервере.
        restoreFromServer(true).then(ok => {
          if (ok) return;
          seedIntro();
          renderAll();
          renderChronicle();
          scrollToEnd();
        });
      }
    }
    checkWorldLang();
    if (liveNarrator() && DB.state) { recoverLast(); recheckLatest(); }
    // Первый заход в этой вкладке или пустое хранилище — показываем «Сценарий».
    if (!scenarioSeen() || !DB.state) {
      openScenario('start');
      return;
    }
    try { $('action').focus({ preventScroll: true }); } catch (e) { $('action').focus(); }
  }

  function migrateFrames() {
    if (!DB.state || typeof FRAMES === 'undefined') return;
    FRAMES.migrate(DB.state).then(n => {
      if (!n) return;
      DB.save();
      renderChronicle();
    }).catch(() => { /* хранилище недоступно — играем как раньше */ });
  }

  return { boot, submit, toast, renderAll };
})();

document.addEventListener('DOMContentLoaded', UI.boot);
