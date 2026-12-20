/* ============================================================
   03. ДВИЖОК
   Детерминированное разрешение: никаких кубиков.
   Исход = навык + состояние + обстоятельства против сложности.
   Числа всегда можно показать игроку строкой «почему так вышло».
   Все факты и служебные фразы — через I18N (docs/I18N.md §5);
   ввод принимает EN и RU глаголы, ответы идут на I18N.lang().
   ============================================================ */
const ENG = (() => {
  I18N.add({
    en: {
      'engine.empty': 'An empty action. The world waits.',
      'engine.ambient': 'A movement, a gesture, a word — the world notes it and nothing more.',
      'engine.person': 'a local',
      'engine.clock': 'day {day}, {hh}:{mm}',
      'engine.snapshot': 'Dawn of day {day}',
      'engine.tod.night': 'night',
      'engine.tod.morning': 'morning',
      'engine.tod.noon': 'midday',
      'engine.tod.evening': 'evening',
      'engine.mode.survival': 'Survival',
      'engine.mode.trade': 'Trade',
      'engine.mode.workshop': 'Workshop',
      'engine.mode.city': 'City',
      'engine.mode.realm': 'Realm',
      'engine.money.one': '{n} denier',
      'engine.money.many': '{n} deniers',
      'engine.cond.exhaustion': 'exhaustion',
      'engine.look.nobody': 'No one nearby is looking your way.',
      'engine.look.breakdown': 'Notice 2 · {light} light → you take in the whole, not the details',
      'engine.move.far': 'You cannot get there directly: first you must come out to {place}.',
      'engine.move.blind': 'You walk without knowing the way, and come out wherever the nearest passage leads.',
      'engine.move.unknown': 'You do not know the way there: nothing here leads to that place ({place}).',
      'engine.move.breakdown': 'Crossing 25 min · heat {temp}° → thirst grows',
      'engine.move.danger': 'It is dark. Someone follows you, then turns into an alley.',
      'engine.think.note': 'The thought stays with you: no one turned and no one answered.',
      'engine.think.npc': '{name} is busy with his own and does not look at you.',
      'engine.talk.nobody': 'There is no one here to talk to.',
      'engine.knows.person': '{name} — {role}. Wants: {want}.',
      'engine.knows.stranger': 'A stranger: {role}. Speaks a tongue of their own and gave no name.',
      'engine.talk.repeat': 'He has answered this before and does not waste words: he points the same way with his hand.',
      'engine.talk.second': 'He repeats it slower and knocks his stick on the boards in irritation.',
      'engine.talk.third': 'He loses patience: throws a short word to his neighbour and nods at you.',
      'engine.talk.next': 'A second worker comes closer and stands beside him.',
      'engine.talk.gone': 'He does not answer any more: he takes up a bale and steps aside.',
      'engine.talk.gone.place': 'The second worker steps aside after him: now he is by the {place}.',
      'engine.person.second.name': 'A second worker',
      'engine.person.second.role': 'a second worker',
      'engine.talk.fail': 'He does not understand and repeats one word in irritation.',
      'engine.talk.foreign': '{name} speaks in a tongue of their own. {line}',
      'engine.talk.read': 'He looks at your trainers, then at your face. The word he keeps repeating sounds like a question about your master.',
      'engine.word.0': 'brot',
      'engine.word.1': 'bier',
      'engine.word.2': 'wasser',
      'engine.word.3': 'gelt',
      'engine.word.4': 'herr',
      'engine.word.5': 'stop',
      'engine.word.6': 'ga',
      'engine.word.7': 'hus',
      'engine.talk.breakdown': 'Speech {social} · tongue {lang}{polite}{threat}{gesture} · fatigue −{pen} → against {diff}',
      'engine.talk.polite': ' · courtesy +1',
      'engine.talk.threat': ' · threat −2',
      'engine.talk.gesture': ' · gesture +1',
      'engine.react.loud': 'The words come out louder than you meant. They carry far.',
      'engine.react.turn': '{name} turns and speaks briefly, angrily.',
      'engine.react.quiet': 'You speak quietly, almost under your breath.',
      'engine.react.ignore': '{name} does not turn around.',
      'engine.react.near': 'You speak aloud.',
      'engine.react.answer': '{name} answers briefly.',
      'engine.react.empty': 'There is no one nearby to hear you.',
      'engine.memory.talk': 'A talk: {text}',
      'engine.speech.default': 'He looks at you and says nothing.',
      'engine.speech.fail': 'He does not understand and does not want to. He turns away.',
      'engine.speech.wouter': 'He asks curtly whose man you are and waits for an answer.|He knocks his stick on the boards: get up.',
      'engine.speech.lieven': 'He speaks fast, with insistence, and points at the cloth.|He names a price and looks at your hands.',
      'engine.speech.john': 'He speaks in a third tongue, not the local one, and counts on his fingers.|He points at the scales and shakes his head.',
      'engine.speech.piter': 'He talks about wool, shakes his head and points at the loom.',
      'engine.speech.koppen': 'He answers briefly, without lifting his eyes from the vat.',
      'engine.speech.hans': 'He answers without breaking from his work and nods at the door.',
      'engine.speech.katelijne': 'She names a price and raps a mug on the counter. Payment in advance.',
      'engine.speech.aleid': 'She asks something simple and points at the bread.',
      'engine.speech.willem': 'He speaks evenly and quietly; in his speech are words that sound familiar.',
      'engine.speech.gillis': 'He speaks slowly, as to a child, and does not hide that you are in his way.',
      'engine.speech.diederik': 'He asks about the toll and lays his stylus on the tablet.',
      'engine.speech.jan': 'He briefly orders you to stand and wait; his hand on the shaft.',
      'engine.speech.griet': 'She names a price and with her scales shows the haggling will be short.',
      'engine.item.stick.name': 'A stick',
      'engine.item.stick.note': 'heavy, soaked',
      'engine.item.rope.name': 'A length of rope',
      'engine.item.rope.note': 'three ells of it',
      'engine.item.shard.name': 'A clay shard',
      'engine.item.shard.note': 'a sharp edge',
      'engine.item.rag.name': 'A rag',
      'engine.item.rag.note': 'wet, smells of the river',
      'engine.item.bread.name': 'Bread',
      'engine.item.cloth.name': 'Cloth',
      'engine.item.fuel.name': 'Firewood',
      'engine.goods.flour': 'flour',
      'engine.goods.cord': 'cord',
      'engine.goods.fuel': 'fuel',
      'engine.goods.wool': 'wool',
      'engine.goods.bread': 'bread',
      'engine.goods.cloth': 'cloth',
      'engine.take.none': 'You do not find what you were looking for. Only mud and pebbles are within reach.',
      'engine.offer.nothing': 'There is nothing in your hands to show.',
      'engine.offer.nobody': 'There is no one to show it to.',
      'engine.offer.wonder.note': 'The thing glints in the sun. He flinches back, then reaches out to look.',
      'engine.offer.plain.note': 'He takes the thing, turns it over and hands it back.',
      'engine.offer.wonder.say': 'What is this? It is cold. Is it glass?',
      'engine.offer.plain.say': 'This is worth nothing.',
      'engine.work.none': 'No one hires here. You must go where they load and pay.',
      'engine.work.breakdown': 'Strength {str} · endurance {end} · fatigue −{fat} · hunger/thirst −{pen} → {verdict}',
      'engine.work.verdict.ok': 'steady',
      'engine.work.verdict.partial': 'at the limit',
      'engine.work.verdict.fail': 'hands gave out',
      'engine.work.ok': 'By evening your back is wood, but they counted out the full pay.',
      'engine.work.partial': 'Half the sacks had to be hauled again. They paid less.',
      'engine.work.fail': 'You barely dragged two sacks. The overseer waved his hand: that is not worth paying for.',
      'engine.eat.water.poor': 'They want a penny for water and you have nothing. The river is near, but walking there costs time.',
      'engine.eat.water.free': 'The water is cold, tasting of iron and river mud. You drink from your palm, then again.',
      'engine.eat.water.paid': 'A cup of water cut with wine. Paid in advance.',
      'engine.eat.bread': 'The bread is dry and sour. You eat all of it standing.',
      'engine.eat.stew': 'A pottage of spelt with onion and something salted. The bowl burned your fingers.',
      'engine.eat.none': 'No food, no money. No one drives you off, but no one feeds you either: everyone waits for you to leave.',
      'engine.buy.bread': 'Bread',
      'engine.buy.ale': 'A mug of ale',
      'engine.buy.cloak': 'A cloak',
      'engine.buy.shoes': 'Shoes',
      'engine.buy.cord': 'A rope',
      'engine.buy.flour': 'Flour',
      'engine.buy.fuel': 'Firewood',
      'engine.buy.lodging': 'Lodging',
      'engine.buy.unspecified': 'You did not say what you need. The trader waits.',
      'engine.buy.poor': 'Not enough. {price} — you have {have}.',
    'engine.buy.stock': 'The bakery has no bread left.',
      'engine.buy.lodging.note': 'They give you a place by the wall, on a shared mattress. Someone nearby snores and scratches.',
      'engine.sell.none': 'There is nothing to sell, or no one to sell it to.',
      'engine.rest.shelter': 'You sleep on the boards with your jacket under you. Rats rustle, but leave you alone.',
      'engine.rest.rough': 'You sleep under a wall on cold stone. In the night someone passes and stops. You do not open your eyes.',
      'engine.craft.nofuel': 'There is no brushwood here: for firewood you go beyond the gates.',
      'engine.craft.lack': 'You lack: {list}.',
      'engine.craft.breakdown': 'Craft {craft} · fatigue −{pen} → {note}',
      'engine.craft.ok': 'The work came out clean.',
      'engine.craft.partial': 'Half of it is spoiled, but it can still be sold.',
      'engine.flee.fail': 'You lunge aside and trip over your own feet. The stick catches you on the shoulder.',
      'engine.flee.run': 'You run without heeding the road and turn into the first passage.',
      'engine.wound.shoulder': 'a bruised shoulder',
      'engine.wound.cheek': 'a graze on the cheek',
      'engine.fight.ok': 'You strike first, in the belly, and the man with the stick doubles over. The crowd recoils.',
      'engine.fight.fail': 'He strikes short and true. The stick lands on your cheek and your sight goes white.',
      'engine.hide.fail': 'You sit behind a stack of timber and realise the whole of you can be seen from the boards.',
      'engine.hide.ok': 'You sit in the shade between the bales and wait. The footsteps pass by.',
      'engine.manage.none': 'There is nothing to manage yet.',
      'engine.govern.none': 'There is nothing to rule yet.',
      'engine.world.0': 'Two people with a basket pass by, talking of prices, and do not look at you.',
      'engine.world.1': 'The light climbs higher, the shadow leaves, and the wind turns colder.',
      'engine.world.2': 'Someone behind you laughs shortly and falls silent.',
      'engine.world.3': 'A dog sniffs your trainers and moves on.',
      'engine.world.4': 'Beyond the wall a plank falls, and for a moment everyone lifts their heads.',
      'engine.world.5': 'A barrel is rolled along the boards; its rumble settles in your teeth.',
      'engine.world.6': 'Two men argue by the wall, and one walks off without finishing.',
      'engine.world.7': 'Dust sifts down from above: someone is walking on the floor above.',
      'engine.world.8': 'A child runs past and stops to stare at your shoes.',
      'engine.world.9': 'The bell strikes once, and the work freezes for a moment.',
      'engine.dead': 'Consciousness slips away. This is the end of the record.',
      'engine.warn.hunger': 'Hunger becomes the one thought that crowds out all the others.',
      'engine.warn.thirst': 'Your mouth is so dry that your tongue sticks to the roof.'
    },
    ru: {
      'engine.empty': 'Пустое действие. Мир ждёт.',
      'engine.ambient': 'Движение, жест, слово — мир принимает это к сведению и не более.',
      'engine.person': 'человек',
      'engine.clock': 'день {day}, {hh}:{mm}',
      'engine.snapshot': 'Рассвет дня {day}',
      'engine.tod.night': 'ночь',
      'engine.tod.morning': 'утро',
      'engine.tod.noon': 'полдень',
      'engine.tod.evening': 'вечер',
      'engine.mode.survival': 'Выживание',
      'engine.mode.trade': 'Оборот',
      'engine.mode.workshop': 'Производство',
      'engine.mode.city': 'Город',
      'engine.mode.realm': 'Государство',
      'engine.money.one': '{n} денье',
      'engine.money.many': '{n} денье',
      'engine.cond.exhaustion': 'истощение',
      'engine.look.nobody': 'Рядом никого, кто смотрел бы в вашу сторону.',
      'engine.look.breakdown': 'Внимание 2 · свет {light} → видно общее, не детали',
      'engine.move.far': 'Напрямую туда не пройти: сначала нужно выйти к {place}.',
      'engine.move.blind': 'Вы идёте, не зная дороги, и выходите туда, куда выводит ближайший проход.',
      'engine.move.unknown': 'Вы не знаете туда дороги: отсюда к этому месту ({place}) ничто не ведёт.',
      'engine.move.breakdown': 'Переход 25 мин · зной {temp}° → жажда растёт',
      'engine.move.danger': 'Темно. Кто-то идёт следом, но сворачивает в переулок.',
      'engine.think.note': 'Мысль остаётся при вас: никто не обернулся и не ответил.',
      'engine.think.npc': '{name} занят своим и не смотрит на вас.',
      'engine.talk.nobody': 'Здесь не с кем говорить.',
      'engine.knows.person': '{name} — {role}. Хочет: {want}.',
      'engine.knows.stranger': 'Незнакомец: {role}. Говорит на своём и имени не назвал.',
      'engine.talk.repeat': 'Он уже отвечал на это и не тратит слов: показывает рукой в ту же сторону.',
      'engine.talk.second': 'Он повторяет медленнее и раздражённо стучит палкой по настилу.',
      'engine.talk.third': 'Он теряет терпение: бросает короткое слово соседу и кивает на вас.',
      'engine.talk.next': 'Второй работник подходит ближе и встаёт рядом с ним.',
      'engine.talk.gone': 'Он больше не отвечает: берётся за тюк и отходит в сторону.',
      'engine.talk.gone.place': 'Второй работник тоже отходит в сторону: теперь он у места «{place}».',
      'engine.person.second.name': 'Второй работник',
      'engine.person.second.role': 'второй работник',
      'engine.talk.fail': 'Он не понимает и раздражённо повторяет одно слово.',
      'engine.talk.foreign': '{name} говорит по-своему. {line}',
      'engine.talk.read': 'Он смотрит на ваши кроссовки, потом на лицо. Слово, которое он повторяет, звучит как вопрос о хозяине.',
      'engine.word.0': 'брот',
      'engine.word.1': 'бир',
      'engine.word.2': 'ватер',
      'engine.word.3': 'гелт',
      'engine.word.4': 'хер',
      'engine.word.5': 'стоп',
      'engine.word.6': 'га',
      'engine.word.7': 'хус',
      'engine.talk.breakdown': 'Обхождение {social} · язык {lang}{polite}{threat}{gesture} · усталость −{pen} → против {diff}',
      'engine.talk.polite': ' · вежливо +1',
      'engine.talk.threat': ' · угроза −2',
      'engine.talk.gesture': ' · жесты +1',
      'engine.react.loud': 'Слова выходят громче, чем вы собирались. Слышно далеко.',
      'engine.react.turn': '{name} оборачивается и говорит коротко, зло.',
      'engine.react.quiet': 'Вы говорите почти шёпотом — слов не разобрать.',
      'engine.react.ignore': '{name} не оборачивается.',
      'engine.react.near': 'Слова слышны вблизи.',
      'engine.react.answer': '{name} поднимает голову и отвечает односложно.',
      'engine.react.empty': 'Слово уходит в воздух и не возвращается.',
      'engine.memory.talk': 'Разговор: {text}',
      'engine.speech.default': 'Он смотрит и молчит.',
      'engine.speech.fail': 'Он не понимает и не хочет понимать. Отворачивается.',
      'engine.speech.wouter': 'Он коротко спрашивает, чей вы, и ждёт ответа.|Он стучит палкой по доскам: вставать.',
      'engine.speech.lieven': 'Он говорит быстро, с нажимом, и показывает на сукно.|Он называет цену и смотрит на ваши руки.',
      'engine.speech.john': 'Он говорит на третьем языке, не местном, и считает пальцами.|Он показывает на весы и качает головой.',
      'engine.speech.piter': 'Он говорит о шерсти, качает головой и показывает на станок.',
      'engine.speech.koppen': 'Он отвечает коротко, не поднимая глаз от чана.',
      'engine.speech.hans': 'Он отвечает, не отрываясь от работы, и кивает на дверь.',
      'engine.speech.katelijne': 'Она называет цену и стучит кружкой по стойке. Плата вперёд.',
      'engine.speech.aleid': 'Она спрашивает что-то простое и показывает на хлеб.',
      'engine.speech.willem': 'Он говорит ровно и тихо; в его речи слышны слова, похожие на знакомые.',
      'engine.speech.gillis': 'Он говорит медленно, как с ребёнком, и не скрывает, что вы ему мешаете.',
      'engine.speech.diederik': 'Он спрашивает про пошлину и кладёт стилус на дощечку.',
      'engine.speech.jan': 'Он коротко велит стоять и ждать; рука на древке.',
      'engine.speech.griet': 'Она называет цену и весами показывает, что торг короткий.',
      'engine.item.stick.name': 'Палка',
      'engine.item.stick.note': 'тяжёлая, от воды',
      'engine.item.rope.name': 'Обрывок верёвки',
      'engine.item.rope.note': 'локтя три',
      'engine.item.shard.name': 'Глиняный черепок',
      'engine.item.shard.note': 'острый край',
      'engine.item.rag.name': 'Тряпка',
      'engine.item.rag.note': 'мокрая, пахнет тиной',
      'engine.item.bread.name': 'Хлеб',
      'engine.item.cloth.name': 'Сукно',
      'engine.item.fuel.name': 'Дрова',
      'engine.goods.flour': 'flour',
      'engine.goods.cord': 'cord',
      'engine.goods.fuel': 'fuel',
      'engine.goods.wool': 'wool',
      'engine.goods.bread': 'bread',
      'engine.goods.cloth': 'cloth',
      'engine.take.none': 'Вы не находите того, что искали. Под рукой только грязь и галька.',
      'engine.offer.nothing': 'В руках нечего показать.',
      'engine.offer.nobody': 'Показывать некому.',
      'engine.offer.wonder.note': 'Вещь блестит на солнце. Он отшатывается, потом тянется посмотреть.',
      'engine.offer.plain.note': 'Он берёт вещь, вертит и возвращает.',
      'engine.offer.wonder.say': 'Что это? Оно холодное. Оно из стекла?',
      'engine.offer.plain.say': 'Это не стоит ничего.',
      'engine.work.none': 'Здесь не нанимают. Нужно идти туда, где грузят и платят.',
      'engine.work.breakdown': 'Сила {str} · выносливость {end} · усталость −{fat} · голод/жажда −{pen} → {verdict}',
      'engine.work.verdict.ok': 'норма',
      'engine.work.verdict.partial': 'на пределе',
      'engine.work.verdict.fail': 'сдали руки',
      'engine.work.ok': 'К вечеру спина деревянная, но плату отсчитали полностью.',
      'engine.work.partial': 'Половину мешков пришлось перетаскивать заново. Заплатили меньше.',
      'engine.work.fail': 'Вы едва дотащили два мешка. Надзиратель махнул рукой: столько не стоит.',
      'engine.eat.water.poor': 'За воду здесь хотят медяк, а у вас пусто. Река рядом, но идти к ней — время.',
      'engine.eat.water.free': 'Вода холодная, отдаёт железом и тиной. Вы пьёте из горсти, потом ещё раз.',
      'engine.eat.water.paid': 'Кружка воды, разбавленной вином. Плата вперёд.',
      'engine.eat.bread': 'Хлеб сухой и кислый. Вы едите его целиком, стоя.',
      'engine.eat.stew': 'Похлёбка из полбы, с луком и чем-то солёным. Миска обожгла пальцы.',
      'engine.eat.none': 'Еды нет, денег нет. Вас не гонят, но и не кормят: каждый ждёт, когда вы уйдёте.',
      'engine.buy.bread': 'Хлеб',
      'engine.buy.ale': 'Кружка пива',
      'engine.buy.cloak': 'Плащ',
      'engine.buy.shoes': 'Башмаки',
      'engine.buy.cord': 'Верёвка',
      'engine.buy.flour': 'Мука',
      'engine.buy.fuel': 'Топливо',
      'engine.buy.lodging': 'Ночлег',
      'engine.buy.unspecified': 'Вы не сказали, что именно нужно. Торговец ждёт.',
      'engine.buy.poor': 'Не хватает. {price} — у вас {have}.',
    'engine.buy.stock': 'В пекарне не осталось хлеба.',
      'engine.buy.lodging.note': 'Вам дали место у стены, на общем тюфяке. Кто-то рядом храпит и чешется.',
      'engine.sell.none': 'Продать нечего или некому.',
      'engine.rest.shelter': 'Вы спите на досках, подложив ветровку. Крысы шуршат, но не трогают.',
      'engine.rest.rough': 'Вы спите под стеной, на холодном камне. Ночью кто-то проходит мимо и останавливается. Вы не открываете глаз.',
      'engine.craft.nofuel': 'Здесь хвороста нет: за дровами идут за ворота.',
      'engine.craft.lack': 'Не хватает: {list}.',
      'engine.craft.breakdown': 'Ремесло {craft} · усталость −{pen} → {note}',
      'engine.craft.ok': 'Работа вышла чистой.',
      'engine.craft.partial': 'Половина — брак, но продать можно.',
      'engine.flee.fail': 'Вы рвётесь в сторону и запутываетесь в собственных ногах. Палка достаёт по плечу.',
      'engine.flee.run': 'Вы бежите, не разбирая дороги, и сворачиваете в первый проход.',
      'engine.wound.shoulder': 'ушиб плеча',
      'engine.wound.cheek': 'ссадина на скуле',
      'engine.fight.ok': 'Вы бьёте первым, в живот, и человек с палкой сгибается. Толпа отшатывается.',
      'engine.fight.fail': 'Он бьёт коротко и точно. Палка приходит по скуле, перед глазами белеет.',
      'engine.hide.fail': 'Вы садитесь за штабель и понимаете, что вас видно с настила целиком.',
      'engine.hide.ok': 'Вы садитесь в тень между тюками и ждёте. Шаги проходят мимо.',
      'engine.manage.none': 'Пока нечем управлять.',
      'engine.govern.none': 'Пока нечем править.',
      'engine.world.0': 'Мимо проходят двое с корзиной, говорят о ценах и не смотрят на вас.',
      'engine.world.1': 'Свет становится выше, тень уходит, и ветер делается холоднее.',
      'engine.world.2': 'Кто-то за спиной смеётся коротко и замолкает.',
      'engine.world.3': 'Собака обнюхивает ваши кроссовки и отходит.',
      'engine.world.4': 'Где-то за стеной падает доска, и все на миг поднимают головы.',
      'engine.world.5': 'По настилу катят бочку; её гул отдаётся в зубах.',
      'engine.world.6': 'Двое спорят у стены, и один уходит, не договорив.',
      'engine.world.7': 'Сверху сыплется пыль: по перекрытию идут.',
      'engine.world.8': 'Ребёнок пробегает мимо и останавливается, разглядывая вашу обувь.',
      'engine.world.9': 'Колокол бьёт один раз, и работа на миг замирает.',
      'engine.dead': 'Сознание уходит. Это конец записи.',
      'engine.warn.hunger': 'Голод становится мыслью, которая вытесняет все остальные.',
      'engine.warn.thirst': 'Во рту сухо так, что язык липнет к нёбу.'
    }
  });

  const S = () => DB.state;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const t = (k, v) => I18N.t(k, v);
  function save() { DB.save(); }

  // Деньги: «3 денье» / «3 deniers», «1 денье» / «1 denier».
  function money(n) {
    return I18N.t(Number(n) === 1 ? 'engine.money.one' : 'engine.money.many', { n: n });
  }

  function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function pick(arr, key) { return arr[hash(String(key)) % arr.length]; }

  // Русские падежи: «к складам» должно находить «склады».
  // Для латиницы стем не нужен и может давать ложные совпадения.
  function stem(s) {
    s = String(s).toLowerCase();
    return s.length > 4 ? s.slice(0, -1) : s;
  }
  function mentions(text, name) {
    const n = String(name || '').toLowerCase();
    if (!n) return false;
    if (text.includes(n)) return true;
    if (/[а-яё]/.test(n) && n.length > 4 && text.includes(stem(n))) return true;
    // Английские названия во множественном числе: «the mills», «the gates».
    if (/[a-z]/.test(n) && n.length > 3 && !n.endsWith('s') && text.includes(n + 's')) return true;
    return false;
  }

  // Названия из другого языкового набора канона (если 01.data.js даёт _ru/_en).
  // Нужны, чтобы ввод на любом языке находил место/человека и в EN-режиме.
  // У сгенерированного мира второго набора нет: чужие таблицы туда не подмешиваем.
  function altTable() {
    if (DATA.worldVersion !== 'cloth-town-1') return null;
    if (DATA._en && DATA._ru) {
      const cur = DATA.lang || I18N.lang();
      return cur === 'en' ? DATA._ru : DATA._en;
    }
    return null;
  }
  function altPlace(id) {
    const tb = altTable();
    return tb && tb.places ? tb.places[id] : null;
  }
  function altNpc(id) {
    const tb = altTable();
    return tb && tb.npcs ? tb.npcs[id] : null;
  }

  /* ---------- распознавание ввода: EN + RU ---------- */
  const INTENTS = [
    { id: 'look', re: /(осмотр|осматр|огляд|оглян|смотр|слуша|нюха|что вокруг|вокруг|разгляд)|\b(look|looking|examine|examines|examining|observ|watch|watching|listen|listening|smell|sniff|survey|inspect|scan|glance|see|inventory|status|belongings|pockets)\b/ },
    { id: 'govern', re: /(налог|войск|воин|набра|поход|назнач|казн|провинц|бунт|легион|гарнизон|власт|правит|под руку)|\b(tax|taxes|army|troops|soldier|soldiers|recruit|recruits|campaign|appoint|appoints|treasury|province|provinces|revolt|riot|legion|garrison|rule|realm|govern)\b/ },
    { id: 'react', re: /(где я|что это|кто это|кто вы|помоги|стой|подожд|господи|боже|ч[её]рт|бл[яа]|эй)|\b(where am i|what is this|who is this|who are you|help|stop|wait|hello|hey|damn|god)\b/ },
    { id: 'flee', re: /(бегу|бежать|беги|убега|уйти от|удирай|спасаться)|\b(flee|run|running|run away|escape|get away|retreat)\b/ },
    { id: 'fight', re: /(удар|бью|бей|драт|напад|толка|оттолкн|вырыв|рвусь)|\b(hit|strike|punch|attack|fight|push|shove|grapple|wrestle|kick)\b/ },
    { id: 'hide', re: /(пряч|скрыт|пригну|тихо|незаметн)|\b(hide|hiding|conceal|crouch|unseen|sneak)\b/ },
    { id: 'move', re: /(иду|идти|пойти|пойду|направ|шага|вернусь|возвращ|к реке|на рынок|на пристань|к воротам|в таверну)|\b(go|goes|going|went|walk|walks|walking|step back|step to|head to|head for|move to|move towards|return|returning|come back|enter|leave|towards|toward|arrive)\b/ },
    { id: 'talk', re: /(говор|скаж|сказать|спрос|спрашива|ответ|крич|крикн|покаж|объясн|зов|позв|прошу|молчу)|\b(talk|speak|say|said|tell|ask|asked|answer|shout|yell|call|show|explain|invite|greet|whisper|mutter|reply)\b/ },
    { id: 'take', re: /(беру|взять|подня|подбер|поднимаю|хватаю)|\b(take|grab|pick up|picks up|lift|collect)\b/ },
    { id: 'offer', re: /(даю|отда|протяг|предлаг|показываю|дарю)|\b(give|hand over|offer|present|gift)\b/ },
    { id: 'work', re: /(работ|помог|таска|груз|носить|нанят|подработ|зарабат)|\b(work|working|help|haul|carry|hire|earn|labor|labour|toil|shift)\b/ },
    { id: 'buy', re: /(куп|покуп|плачу|торг|приобрет)|\b(buy|buys|buying|purchase|pay|haggle)\b/ },
    { id: 'sell', re: /(прод|сбыт|продаю)|\b(sell|selling|vendor|vend)\b/ },
    { id: 'eat', re: /(поесть|поем|съест|(^|[\s,.;:!?])ем([\s,.;:!?]|$)|пью|пить|голод|корм|закаж|похлеб|напит|жажд)|\b(eat|eating|drink|drinking|food|hungry|thirst|thirsty|feed|order|soup|stew|ale|beer|bread)\b/ },
    { id: 'rest', re: /(спать|сплю|отдохн|ночлег|переноч|сесть|прислон)|\b(sleep|sleeping|rest|resting|bed|lodging|nap|lie down|sit down|sit|lean)\b/ },
    { id: 'craft', re: /(сдела|смастер|изготов|стро|постро|печь|варить|чинить|починить|ремонт)|\b(make|making|craft|build|bake|cook|repair|fix|forge|brew|sew)\b/ },
    { id: 'manage', re: /(нанять|нанима|мастерск|дело|прибыл|выручк|цен[ауы]|закуп|постав|склад|работник|пекарн|откры|производ|выпек|товар)|\b(hire|fire|dismiss|workshop|business|profit|revenue|price|stock|warehouse|worker|workers|bakery|open|production|produce|goods|supply|summary)\b/ }
  ];

  // Предприятие: управленческие слова должны попадать в manage раньше, чем в
  // work/buy, иначе «нанять работника» уходит в подработку, а «закупить 4» — в лавку.
  // «Работать в мастерской» и «work a shift» сюда не попадают, «купить хлеб» — тоже.
  const MANAGE_RE = /(нанять|нанима|уволить|работник|закуп|закупить|сырь|склад|постав|выпек|производ|цен[ауы]|прибыл|выручк|итог|сводк)|\b(hire|fire|dismiss|worker|workers|stock|raw|supply|warehouse|produce|production|price|profit|revenue|summary)\b/;

  function detect(text) {
    // Команда-чип «дорога …» / «road» — это управление землями, а не ходьба.
    // Проверяем только в начале фразы: «идти по дороге» остаётся переходом.
    if (/^(дорог|мост|road|bridge)\b/.test(text)) return 'govern';
    // Строительство дороги/моста — государство, даже если глагол звучит как ремесло.
    if (/(^|\b)(build|repair|pave|construct)(\b[^.!?]{0,24})\b(road|bridge)\b/.test(text) ||
      /(постро|ремонт|чинить|мостить)[^.!?]{0,24}(дорог|мост)/.test(text)) return 'govern';
    // У государства/героя есть предприятие: это управление, а не работа или покупка.
    const stt = S();
    if (stt && stt.business && MANAGE_RE.test(text)) return 'manage';
    // «Испечь хлеб» — ремесло, хотя в фразе есть слово «хлеб».
    if (/\b(bake|brew|forge|sew|smith|make)\b[^.!?]{0,24}\b(bread|cloth|firewood|fuel|ale|rope)\b/.test(text) ||
      /(испеч|выпек|свари|смастер|почин|сшей|сплести|сдела)[^.!?]{0,24}(хлеб|сукн|дров|топлив|пив|верёв|верев)/.test(text)) return 'craft';
    if (/\b(seize|claim)\s+(?:the\s+)?power\b/.test(text)) return 'govern';
    for (const it of INTENTS) if (it.re.test(text)) return it.id;
    return 'other';
  }

  // Что именно сделал игрок: сказал вслух, подумал, посмотрел или сделал.
  // Громкость и «речь/мысль» задаёт игрок, а не рассказчик.
  const THOUGHT_RE = /(^|[^а-яё])(дума|мысл|похоже|кажет|наверн|вспомин|размышл|представл|возможно|странн|хм)|\b(think|thought|wonder|wondering|maybe|perhaps|seems|suppose|remember|recall|imagine|strange|hmm)\b/;

  function classify(text, intent) {
    const quote = (text.match(/[«"]([^»"]{2,})[»"]/) || [])[1] || '';
    const thought = !quote && THOUGHT_RE.test(text) && !/(говор|скаж|спрос|крик|ор[уе])|\b(say|said|speak|speaking|ask|asked|shout|yell)\b/.test(text);
    let mode = 'action';
    if (thought) mode = 'thought';
    else if (quote) mode = 'speech';
    else if (intent === 'look') mode = 'look';
    else if (intent === 'react') mode = 'speech';
    let volume = 'normal';
    if (mode === 'thought') volume = 'silent';
    else if (/(шепот|шепч|тихо|под нос|бормот|вполголоса)|\b(whisper|whispering|mutter|muttering|under my breath|quietly|softly)\b/.test(text)) volume = 'quiet';
    else if (mode === 'speech' && /(крик|ор[уе]|громк|во весь голос|!)|\b(shout|shouting|yell|yelling|scream|screaming|loudly|at the top of)\b/.test(text)) volume = 'loud';
    return { mode: mode, volume: volume, quote: quote };
  }

  function safeName(p) {
    return p && p.knownName ? p.name : (p ? p.role : t('engine.person'));
  }

  function similar(a, b) {
    const cut = s => String(s || '').toLowerCase().slice(0, 24).trim();
    return cut(a) === cut(b);
  }

  function timeOfDay() {
    const h = S().clock.hour;
    if (h < 6) return t('engine.tod.night');
    if (h < 10) return t('engine.tod.morning');
    if (h < 15) return t('engine.tod.noon');
    if (h < 19) return t('engine.tod.evening');
    return t('engine.tod.night');
  }

  function place() { return DATA.places[S().place] || DATA.places.wharf; }

  function npcsHere() {
    const st = S();
    return Object.values(st.people).filter(p => p.place === st.place);
  }

  function findNpc(text) {
    const here = npcsHere();
    for (const p of here) {
      const aliases = [p.name, p.role, p.id];
      const alt = altNpc(p.id);
      if (alt) aliases.push(alt.name, alt.role);
      for (const a of aliases) if (mentions(text, a)) return p;
      const words = String(p.role || '').toLowerCase().split(/[^a-zа-яё0-9]+/).filter(w => w.length >= 4);
      for (const w of words) if (mentions(text, w)) return p;
    }
    return here[0] || null;
  }

  /* ---------- условия тела: RU и EN варианты строк ---------- */
  const COND_ALIASES = { exhaustion: ['истощение', 'exhaustion'] };
  function condHas(name) {
    const a = COND_ALIASES[name] || [name];
    return S().hero.conditions.some(c => a.indexOf(c) >= 0);
  }
  function condDrop(name) {
    const a = COND_ALIASES[name] || [name];
    S().hero.conditions = S().hero.conditions.filter(c => a.indexOf(c) < 0);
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
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.advance === 'function') {
      // T1.1: шаги 15/60 минут, ровно один раз на границе. Нужды интегрируются
      // часовыми порциями, как в прежнем цикле: это сохраняет golden-поведение
      // (дробление на 15 минут меняло порог выздоровления).
      let acc = 0;
      SIM.advance(st, minutes, {
        local: function (dt) {
          acc += dt;
          if (st.sim.T % 60 === 0) { decay(acc / 60); acc = 0; }
        },
        world: function () { hourly(); },
        day: function () { daily(); }
      });
      if (acc > 0) decay(acc / 60);
      save();
      return;
    }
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
      if (!condHas('exhaustion')) S().hero.conditions.push(t('engine.cond.exhaustion'));
    }
    if (h.thirst > 25 && condHas('exhaustion')) condDrop('exhaustion');
    // выздоровление: только когда есть еда, вода и сон
    if (h.hunger > 45 && h.thirst > 45 && h.fatigue > 40 && h.health < 100) {
      h.health = clamp(h.health + 0.4 * hours, 0, 100);
    }
  }

  function hourly() {
    const st = S();
    if (st.business && typeof MODES !== 'undefined') MODES.businessHour();
    // Phase 2/3: сначала население, чтобы экономика предприятий видела
    // работников; затем замкнутый контур.
    if (typeof AGENTS !== 'undefined' && AGENTS) AGENTS.ensure(st, 600);
    if (typeof ECON2 !== 'undefined' && ECON2) {
      ECON2.ensure(st);
      ECON2.step(st, st.sim ? st.sim.T : 0);
    } else if (typeof ECON !== 'undefined' && ECON) {
      ECON.ensure(st);
      ECON.step(st, st.sim ? st.sim.T : 0);
    }
    // Phase 2: население живёт на мировом шаге, а не в обработчике UI.
    // LOD считается до шага, чтобы уровень соответствовал текущей сцене.
    if (typeof AGENTS !== 'undefined' && AGENTS) {
      AGENTS.lodTick(st, st.place || 'market');
      AGENTS.step(st, st.sim ? st.sim.T : 0);
    }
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
    if (d % 5 === 0 && typeof DB !== 'undefined') DB.snapshot(t('engine.snapshot', { day: d }));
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

  function modeLabel() { return t('engine.mode.' + mode()); }

  /* ---------- Действия ---------- */
  function act(rawText) {
    const text = String(rawText || '').toLowerCase().replace(/ё/g, 'е').trim();
    const st = S();
    const res = { intent: detect(text), tier: 'ok', facts: [], breakdown: [], minutes: 15, text: rawText };
    if (!text) { res.tier = 'fail'; res.facts.push({ t: 'note', text: t('engine.empty') }); return res; }

    const cls = classify(text, res.intent);
    res.input_mode = cls.mode;
    res.volume = cls.volume;
    res.quote = cls.quote;
    // Мысль не становится речью: разговор, вопрос и осмотр отменяются.
    if (cls.mode === 'thought' && ['react', 'other', 'talk', 'look'].indexOf(res.intent) >= 0) res.intent = 'think';

    const before = { place: st.place, money: st.hero.money.deniers };

    switch (res.intent) {
      case 'think': res.minutes = 3; doThink(res); break;
      case 'look': res.minutes = 10; doLook(res); break;
      case 'move': res.minutes = 25; doMove(text, res); break;
      case 'talk': res.minutes = 15; doTalk(text, res); break;
      case 'take': res.minutes = 5; doTake(text, res); break;
      case 'offer': res.minutes = 5; doOffer(text, res); break;
      case 'work':
        res.minutes = 240;
        if (st.business && /(нанять|нанима|работник|\bhire\b|\bworker\b|\bshop\b|\bproduce\b|\bproduction\b)/.test(text)) { res.minutes = 60; MODES.manage(text, res); }
        else doWork(res);
        break;
      case 'eat': res.minutes = 30; doEat(text, res); break;
      case 'buy':
        // «закупить 4» / «buy 4 raw stock» — это закупка в мастерской, не покупка в лавке.
        if (st.business && /(закуп|сырь|\braw\b|\bstock\b|\bsupply\b)/.test(text)) { res.minutes = 60; MODES.manage(text, res); }
        else { res.minutes = 15; doBuy(text, res); }
        break;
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
        res.facts.push({ t: 'note', text: t('engine.ambient') });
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
    else res.facts.push({ t: 'note', text: t('engine.look.nobody') });
    res.breakdown.push(t('engine.look.breakdown', { light: timeOfDay() }));
  }

  function placeMatches(text, id) {
    const pl = DATA.places[id];
    if (!pl) return false;
    if (mentions(text, id)) return true;
    if (mentions(text, pl.short) || mentions(text, pl.name)) return true;
    const alt = altPlace(id);
    if (alt && (mentions(text, alt.short) || mentions(text, alt.name))) return true;
    // «go through the gate» при id gates: короткое слово — начало id/названия.
    const words = String(text).split(/[^a-zа-яё0-9]+/).filter(w => w.length >= 4);
    const names = [id, pl.short, pl.name, alt && alt.short, alt && alt.name]
      .filter(Boolean).map(s => String(s).toLowerCase());
    return names.some(nm => words.some(w => nm.indexOf(w) === 0));
  }

  function doMove(text, res) {
    const st = S();
    const here = DATA.places[st.place];
    let target = null;
    for (const id of here.links) {
      if (placeMatches(text, id)) { target = id; break; }
    }
    // «к воде», «step back to the water» — ближайший выход с тегом воды/реки.
    if (!target && /(\bwater\b|\bdrink\b|\bthirsty\b|вод|реке|реку|напит)/.test(text)) {
      target = here.links.find(id => {
        const p = DATA.places[id] || {};
        return Array.isArray(p.tags) && (p.tags.indexOf('water') >= 0 || p.tags.indexOf('river') >= 0);
      }) || null;
    }
    let distant = null;
    if (!target) {
      distant = Object.keys(DATA.places).find(id => id !== st.place && placeMatches(text, id));
    }
    if (!target && distant) {
      target = here.links[0];
      res.tier = 'partial';
      res.facts.push({ t: 'note', text: t('engine.move.far', { place: DATA.places[target].short }) });
    }
    if (!target) {
      // Игрок назвал конкретный адрес, которого нет среди проходов: это не
      // «блуждание», а неизвестное место — герой остаётся на месте (аудит 19.12).
      const dest = /(?:^|\s)(?:в|во|на|к|ко|до|to|toward|towards|into|at)\s+(?:(?:the|a|an)\s+)?([a-zа-яё][a-zа-яё-]{3,})/i.exec(text);
      const generic = /(куда|дорог|прямо|дальше|вперёд|вперед|обратно|домой|anywhere|somewhere|around|outside|away|back)\b/.test(text);
      if (dest && !generic) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: t('engine.move.unknown', { place: String(dest[1]).slice(0, 40) }) });
        return;
      }
      target = here.links[0];
      res.tier = 'partial';
      res.facts.push({ t: 'note', text: t('engine.move.blind') });
    }
    st.place = target;
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.touchPlace === 'function') SIM.touchPlace(st, target);
    if (typeof AGENTS !== 'undefined' && AGENTS) {
      AGENTS.ensure(st, 600);
      AGENTS.lodTick(st, target); // промоушен сцены сразу, не ждём хода
    }
    const np = DATA.places[target];
    res.facts.push({ t: 'arrive', text: np.name });
    res.facts.push({ t: 'place', text: np.desc });
    res.breakdown.push(t('engine.move.breakdown', { temp: st.world.temp }));
    const night = st.clock.hour >= 21 || st.clock.hour < 6;
    if (night && np.danger >= 2) {
      res.tier = 'partial';
      res.facts.push({ t: 'danger', text: t('engine.move.danger') });
    }
  }

  function doThink(res) {
    res.tier = 'ok';
    res.minutes = 3;
    res.facts.push({ t: 'note', text: t('engine.think.note') });
    const here = npcsHere();
    if (here.length) res.facts.push({ t: 'note', text: t('engine.think.npc', { name: safeName(here[0]) }) });
  }

  const SECOND_WORKER_ID = 'worker-second';

  // Факт «второй работник подходит ближе» должен подтверждаться состоянием,
  // а не только текстом. Канон DATA (01.data.js) не трогаем: заводим
  // runtime-человека в S().people с теми же полями, что у обычных людей.
  function ensureSecondWorker() {
    const st = S();
    let w = st.people[SECOND_WORKER_ID];
    if (!w) {
      w = st.people[SECOND_WORKER_ID] = {
        id: SECOND_WORKER_ID,
        name: t('engine.person.second.name'),
        role: t('engine.person.second.role'),
        attitude: 0,
        knows: [],
        wants: [],
        place: st.place,
        met: true,
        knownName: true,
        memory: [],
        talkCount: 0,
        lastTalk: '',
        runtime: true
      };
    } else {
      // Уже заведён — не дублируем, а «подходит» к текущему месту героя.
      w.place = st.place;
    }
    return w;
  }

  // «Отходит в сторону»: соседнее место, а не только текст. Возвращает id
  // места, куда он ушёл, или null, если он не здесь / идти некуда.
  function secondWorkerStepAside() {
    const st = S();
    const w = st.people[SECOND_WORKER_ID];
    if (!w || w.place !== st.place) return null;
    const links = (DATA.places[st.place] && DATA.places[st.place].links) || [];
    const next = links.find(id => id !== st.place && DATA.places[id]);
    if (!next) return null;
    w.place = next;
    return next;
  }

  function doTalk(text, res) {
    const npc = findNpc(text);
    if (!npc) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: t('engine.talk.nobody') });
      return;
    }
    const isFirst = !npc.met;
    const lang = S().hero.skills.language;
    npc.met = true;
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.touchPerson === 'function') SIM.touchPerson(S(), npc.id);
    npc.talkCount = (npc.talkCount || 0) + 1;
    const count = npc.talkCount;
    const repeated = !!npc.lastTalk && similar(npc.lastTalk, text);
    npc.lastTalk = String(text).slice(0, 80);
    if (isFirst && lang >= 1) {
      npc.knownName = true;
      S().knowledge.facts.push(t('engine.knows.person', { name: npc.name, role: npc.role, want: npc.wants[0] }));
    } else if (isFirst) {
      S().knowledge.facts.push(t('engine.knows.stranger', { role: npc.role }));
    }
    if (isFirst) res.talkChanged = true;
    const polite = /(здравств|прошу|пожалуйст|благодар|мирно|спокойн|извини)|\b(please|thank|thanks|peace|calm|sorry|good day)\b/.test(text);
    const threat = /(угрож|убью|удар|отберу|заставл|силой)|\b(threat|kill|beat|rob|force)\b/.test(text);
    const gesture = /(жест|руками|пальц|показ|кивн)|\b(gesture|hands|finger|nod|point)\b/.test(text);
    let score = S().hero.skills.social + lang * 0.5 - conditionPenalty();
    if (polite) score += 1;
    if (threat) score -= 2;
    if (gesture) score += 1;
    const diff = 2;
    res.tier = tierOf(score, diff);
    res.breakdown.push(
      t('engine.talk.breakdown', {
        social: S().hero.skills.social,
        lang: lang,
        polite: polite ? t('engine.talk.polite') : '',
        threat: threat ? t('engine.talk.threat') : '',
        gesture: gesture ? t('engine.talk.gesture') : '',
        pen: conditionPenalty(),
        diff: diff
      })
    );
    npc.attitude = clamp(npc.attitude + (res.tier === 'ok' ? 8 : res.tier === 'partial' ? 2 : -6), -100, 100);
    // Реакция меняется от разговора к разговору: он не отвечает механически одно и то же.
    const base = speechFor(npc, res.tier, text);
    let line;
    if (repeated && count === 2) {
      line = t('engine.talk.repeat');
      npc.attitude = clamp(npc.attitude - 2, -100, 100);
    } else if (count === 1) {
      line = base[0];
    } else if (count === 2) {
      line = t('engine.talk.second');
      npc.attitude = clamp(npc.attitude - 2, -100, 100);
    } else if (count === 3) {
      line = t('engine.talk.third');
      npc.attitude = clamp(npc.attitude - 3, -100, 100);
      res.talkChanged = true;
      const worker = ensureSecondWorker();
      res.facts.push({ t: 'note', text: t('engine.talk.next') });
      // Рассказчик видит, что рядом действительно стало на человека больше.
      res.facts.push({ t: 'people', list: [worker.name] });
    } else {
      line = t('engine.talk.gone');
      npc.attitude = clamp(npc.attitude - 5, -100, 100);
      res.talkChanged = true;
      const moved = secondWorkerStepAside();
      if (moved) {
        res.facts.push({ t: 'note', text: t('engine.talk.gone.place', { place: DATA.places[moved].short }) });
      }
    }
    if (res.tier === 'fail') line = t('engine.talk.fail');
    if (lang < 1) {
      res.facts.push({ t: 'note', text: t('engine.talk.foreign', { name: safeName(npc), line: line }) });
    } else {
      res.facts.push({ t: 'say', who: safeName(npc), text: line });
    }
    if (res.tier !== 'fail') {
      // Чужие слова — не русские и не английские: их написание зависит от языка игры.
      const WORDS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => t('engine.word.' + i));
      const idx = Math.min(WORDS.length - 1, Math.floor(S().hero.skills.language * 0.8));
      const w = WORDS[idx];
      if (!S().knowledge.words.includes(w)) {
        S().knowledge.words.push(w);
        res.facts.push({ t: 'word', text: w });
      }
      S().hero.skills.language = clamp(S().hero.skills.language + (res.tier === 'ok' ? 0.6 : 0.3), 0, 10);
    }
    if (res.tier !== 'fail') {
      res.facts.push({ t: 'read', text: t('engine.talk.read') });
    }
    npc.memory.push({ day: S().clock.day, text: t('engine.memory.talk', { text: text.slice(0, 60) }) });
    if (npc.memory.length > 20) npc.memory.shift();
  }

  function speechLines(npc) {
    const raw = t('engine.speech.' + npc.id);
    // Нет ключа для id (мир сценария) — общая реплика.
    if (!raw || raw.indexOf('engine.speech.') === 0) return [t('engine.speech.default')];
    return String(raw).split('|').filter(Boolean);
  }

  function speechFor(npc, tier, text) {
    const base = speechLines(npc);
    if (tier === 'fail') return [t('engine.speech.fail'), base[1] || base[0]];
    if (tier === 'partial') return [base[0]];
    return [base[0], base[1] || base[0]];
  }

  function itemWords(item) {
    return String(item.name || '').toLowerCase().split(/[^a-zа-яё0-9]+/).filter(w => w.length >= 3);
  }
  function itemMatches(text, item) {
    if (!item) return false;
    if (mentions(text, item.id)) return true;
    return itemWords(item).some(w => text.includes(w));
  }

  function kernelHero() { return { kind: 'person', id: 'hero' }; }
  function kernelLabel(goodId) {
    const keys = ['engine.item.' + goodId + '.name', 'engine.buy.' + goodId, 'db.inv.' + goodId + '.name'];
    for (const key of keys) if (I18N.has(key)) return t(key);
    return goodId;
  }
  function kernelNote(goodId) {
    const key = 'engine.item.' + goodId + '.note';
    return I18N.has(key) ? t(key) : '';
  }
  function kernelLot(st, goodId) {
    return KERNEL.list(st, { holder: 'hero', goodId: goodId })[0] || null;
  }
  // Купить/скрафтить/подобрать: Kernel сам решает, пополнить bulk-стек
  // или создать новую source-bound партию. Игровой модуль не трогает ItemLot.
  function addKernelGoods(draft, goodId, qty, source) {
    return KERNEL.receive(draft, {
      goodId: goodId, qty: qty, holder: kernelHero(), source: source,
      place: draft.place, label: kernelLabel(goodId), note: kernelNote(goodId)
    });
  }
  function kernelOp(prefix) { return prefix + '_' + S().kernel.opSeq + '_' + S().sim.T; }
  function kernelFail(res, r) {
    res.tier = 'fail';
    res.facts.push({ t: 'note', text: (r && r.error) || t('engine.none') });
    return false;
  }

  function doTake(text, res) {
    const st = S();
    const map = [
      { re: /(палк|stick)/, id: 'stick' },
      { re: /(верев|веревк|rope|cord)/, id: 'rope' },
      { re: /(череп|горш|глин|shard|pottery|clay)/, id: 'shard' },
      { re: /(тряп|ветош|rag|cloth)/, id: 'rag' }
    ];
    const found = map.find(m => m.re.test(text));
    if (!found) {
      res.tier = 'partial';
      res.facts.push({ t: 'note', text: t('engine.take.none') });
      return;
    }
    const op = 'op_take_' + (st.kernel.opSeq + 1);
    const out = KERNEL.run(st, op, { action: 'take', goodId: found.id, place: st.place }, draft => {
      const made = KERNEL.create(draft, {
        goodId: found.id, qty: 1, holder: kernelHero(), place: draft.place,
        source: { kind: 'resource', ref: draft.place },
        label: t('engine.item.' + found.id + '.name'), note: t('engine.item.' + found.id + '.note')
      });
      if (!made.ok) return made;
      return { ok: true, lotId: made.lotId, effects: [made.lotId] };
    });
    if (!out.ok) { kernelFail(res, out); return; }
    res.tier = 'ok';
    res.facts.push({ t: 'gain', text: t('engine.item.' + found.id + '.name') });
  }

  function doOffer(text, res) {
    const st = S();
    const npc = findNpc(text);
    const item = st.hero.inv.find(i => itemMatches(text, i));
    if (!item) { res.tier = 'fail'; res.facts.push({ t: 'note', text: t('engine.offer.nothing') }); return; }
    if (!npc) { res.tier = 'fail'; res.facts.push({ t: 'note', text: t('engine.offer.nobody') }); return; }
    res.tier = 'partial';
    const wonder = item.id === 'phone' || item.id === 'lighter';
    res.facts.push({ t: 'note', text: t(wonder ? 'engine.offer.wonder.note' : 'engine.offer.plain.note') });
    res.facts.push({ t: 'say', who: npc.name, text: t(wonder ? 'engine.offer.wonder.say' : 'engine.offer.plain.say') });
    npc.attitude = clamp(npc.attitude + (wonder ? 4 : 1), -100, 100);
    if (wonder && st.hero.inv.find(i => i.id === 'phone')) {
      S().world.flags.phoneSeen = true;
    }
  }

  function doWork(res) {
    const p = place();
    if (!p.work) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: t('engine.work.none') });
      return;
    }
    const fatiguePen = S().hero.needs.fatigue < 30 ? 2 : 0;
    const score = S().hero.skills.strength + S().hero.skills.endurance / 2 - conditionPenalty() - fatiguePen;
    res.tier = tierOf(score, 3);
    const k = res.tier === 'ok' ? 1.2 : res.tier === 'partial' ? 0.8 : 0.4;
    const pay = Math.max(1, Math.round(p.work.pay * k));
    S().hero.money.deniers += pay;
    S().hero.repute.wharf = clamp(S().hero.repute.wharf + (res.tier === 'ok' ? 2 : 1), -50, 100);
    res.breakdown.push(t('engine.work.breakdown', {
      str: S().hero.skills.strength,
      end: S().hero.skills.endurance,
      fat: fatiguePen || 0,
      pen: conditionPenalty(),
      verdict: t('engine.work.verdict.' + res.tier)
    }));
    res.facts.push({ t: 'gain', text: money(pay) });
    res.facts.push({ t: 'note', text: t(res.tier === 'ok' ? 'engine.work.ok' : res.tier === 'partial' ? 'engine.work.partial' : 'engine.work.fail') });
    S().hero.needs.fatigue = clamp(S().hero.needs.fatigue - 10, 0, 100);
    S().hero.needs.thirst = clamp(S().hero.needs.thirst - 6, 0, 100);
  }

  function doEat(text, res) {
    const st = S();
    res.eatKind = 'none';
    // вода — бесплатна у реки, колодца и в термах
    if (/(вод|пить|пью|пьеш|пьет|пьем|пьют|напит|жажд)|\b(water|drink|drinking|thirst|thirsty)\b/.test(text)) {
      const p = place();
      const free = p.tags.includes('river') || ['begijnhof', 'market', 'church'].indexOf(S().place) >= 0;
      const cost = free ? 0 : 1;
      res.eatKind = 'water';
      res.eatPaid = !!cost;
      if (st.hero.money.deniers < cost) {
        res.tier = 'fail';
        res.facts.push({ t: 'note', text: t('engine.eat.water.poor') });
        return;
      }
      st.hero.money.deniers -= cost;
      if (cost) res.facts.push({ t: 'spend', text: money(cost) });
      st.hero.needs.thirst = clamp(st.hero.needs.thirst + 55, 0, 100);
      res.facts.push({ t: 'note', text: t(free ? 'engine.eat.water.free' : 'engine.eat.water.paid') });
      return;
    }
    const breadItem = st.hero.inv.find(i => i.id === 'bread');
    const breadLot = breadItem ? KERNEL.get(st, breadItem.lotId) : null;
    if (breadLot && /(хлеб|\bbread\b)/.test(text)) {
      res.eatKind = 'bread';
      const op = 'op_eat_' + (st.kernel.opSeq + 1);
      const out = KERNEL.run(st, op, { action: 'eat', lotId: breadLot.id, qty: 1 }, draft => {
        const ate = KERNEL.consume(draft, { lotId: breadLot.id, qty: 1, need: 'hunger', reason: 'eat' });
        if (!ate.ok) return ate;
        draft.hero.needs.hunger = clamp(draft.hero.needs.hunger + 32, 0, 100);
        draft.hero.needs.thirst = clamp(draft.hero.needs.thirst - 4, 0, 100);
        return { ok: true, lotId: ate.lotId, qty: 1, effects: [ate.lotId] };
      });
      if (!out.ok) { kernelFail(res, out); return; }
      res.facts.push({ t: 'note', text: t('engine.eat.bread') });
      return;
    }
    const pl = place();
    const cost = pl.prices && pl.prices.stew ? pl.prices.stew : 2;
    if (st.hero.money.deniers >= cost) {
      res.eatKind = 'stew';
      st.hero.money.deniers -= cost;
      st.hero.needs.hunger = clamp(st.hero.needs.hunger + 40, 0, 100);
      st.hero.needs.thirst = clamp(st.hero.needs.thirst + 15, 0, 100);
      res.facts.push({ t: 'spend', text: money(cost) });
      res.facts.push({ t: 'note', text: t('engine.eat.stew') });
      return;
    }
    res.tier = 'fail';
    res.facts.push({ t: 'note', text: t('engine.eat.none') });
  }

  function buyCount(text) {
    const s = String(text || '').toLowerCase();
    const words = { один: 1, одна: 1, two: 2, два: 2, две: 2, three: 3, три: 3,
      four: 4, четыре: 4, five: 5, пять: 5, six: 6, шесть: 6 };
    const num = s.match(/(\d+)/);
    if (num) return Math.max(1, Math.min(50, parseInt(num[1], 10) || 1));
    for (const w of Object.keys(words)) if (s.indexOf(w) >= 0) return words[w];
    return 1;
  }

  function legacyPurchase(st, op, item, qty, price) {
    return KERNEL.run(st, op, { action: 'buy', goodId: item.id, qty: qty, price: price, place: st.place }, draft => {
      const total = price * qty;
      if (Number(draft.hero.money.deniers) < total) return { ok: false, code: 'E_MONEY', error: 'не хватает денег' };
      draft.hero.money.deniers -= total;
      const made = addKernelGoods(draft, item.id, qty, { kind: 'purchase', ref: draft.place });
      if (!made.ok) return made;
      return { ok: true, lotId: made.lotId, qty: qty, paid: total, effects: [made.lotId] };
    });
  }

  function doBuy(text, res) {
    const st = S();
    const pl = place();
    const map = [
      { re: /(хлеб|\bbread\b)/, key: 'bread', id: 'bread', qty: 1 },
      { re: /(пив|эль|кружк|\bale\b|\bbeer\b|\bmug\b)/, key: 'ale', id: 'ale', qty: 1 },
      { re: /(плащ|куртк|\bcloak\b|\bcoat\b)/, key: 'cloak', id: 'cloak', qty: 1 },
      { re: /(башмак|обув|сапог|\bshoes?\b|\bboots?\b)/, key: 'shoes', id: 'shoes', qty: 1 },
      { re: /(верев|веревк|\brope\b|\bcord\b)/, key: 'cord', id: 'cord', qty: 1 },
      { re: /(мук|зерн|\bflour\b|\bgrain\b)/, key: 'flour', id: 'flour', qty: 1 },
      { re: /(дров|угол|топлив|\bfirewood\b|\bfuel\b|\bwood\b)/, key: 'fuel', id: 'fuel', qty: 1 },
      { re: /(ночлег|комнат|постел|\blodging\b|\broom\b|\bbed\b)/, key: 'lodging', id: null, qty: 1 }
    ];
    const item = map.find(m => m.re.test(text));
    if (!item) { res.tier = 'fail'; res.facts.push({ t: 'note', text: t('engine.buy.unspecified') }); return; }
    const qty = item.id ? buyCount(text) : 1;
    if (item.id) {
      const name = t('engine.buy.' + item.key);
      const op = 'op_buy_' + (st.kernel.opSeq + 1);
      const canBridge = typeof TRADE !== 'undefined' && TRADE;
      const bridgeBread = item.id === 'bread' && canBridge && typeof ECON2 !== 'undefined' && ECON2;
      const price = Math.max(1, Math.round((pl.prices && pl.prices[item.key]) || st.world.prices[item.key] || 2));
      const out = bridgeBread
        ? TRADE.buyBread(st, 'op_buy_bread_' + (st.kernel.opSeq + 1), { qty: qty })
        : (canBridge && item.id !== 'bread'
          ? TRADE.buyMarket(st, op, { goodId: item.id, qty: qty, price: price, label: name })
          : legacyPurchase(st, op, item, qty, price));
      if (!out.ok) {
        if (out.code === 'E_STOCK') {
          res.tier = 'fail';
          res.facts.push({ t: 'note', text: t('engine.buy.stock') });
        } else if (out.code === 'E_MONEY') {
          res.tier = 'fail';
          res.facts.push({ t: 'note', text: t('engine.buy.poor', {
            price: money(out.price || price), have: out.have != null ? out.have : st.hero.money.deniers
          }) });
        } else {
          kernelFail(res, out);
        }
        return;
      }
      res.facts.push({ t: 'spend', text: money(out.paid != null ? out.paid : price * qty) });
      res.facts.push({ t: 'gain', text: qty > 1 ? qty + ' × ' + name : name });
      return;
    }
    const price = Math.max(1, Math.round((pl.prices && pl.prices.lodging) || st.world.prices.lodging || 2));
    if (st.hero.money.deniers < price) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: t('engine.buy.poor', { price: money(price), have: st.hero.money.deniers }) });
      return;
    }
    st.hero.money.deniers -= price;
    res.facts.push({ t: 'spend', text: money(price) });
    st.hero.needs.fatigue = clamp(st.hero.needs.fatigue + 40, 0, 100);
    res.facts.push({ t: 'note', text: t('engine.buy.lodging.note') });
  }

  function doSell(text, res) {
    const st = S();
    const item = st.hero.inv.find(i => ['cloth', 'bread', 'cord'].includes(i.id) && itemMatches(text, i));
    if (!item) { res.tier = 'fail'; res.facts.push({ t: 'note', text: t('engine.sell.none') }); return; }
    const base = { cloth: 120, bread: 3, cord: 4 }[item.id] || 1;
    const op = 'op_sell_' + (st.kernel.opSeq + 1);
    const out = KERNEL.run(st, op, { action: 'sell', goodId: item.id, price: base }, draft => {
      const sold = KERNEL.transferPossession(draft, {
        lotId: item.lotId, to: { kind: 'foreign', id: 'market' }, qty: 1
      });
      if (!sold.ok) return sold;
      draft.hero.money.deniers += base;
      return { ok: true, lotId: sold.lotId, qty: 1, effects: [sold.lotId] };
    });
    if (!out.ok) { kernelFail(res, out); return; }
    res.facts.push({ t: 'gain', text: money(base) });
  }

  function doRest(res) {
    const st = S();
    const pl = place();
    const cost = (pl.prices && pl.prices.lodging) || 3;
    if (pl.tags && pl.tags.includes('shelter') && st.hero.money.deniers >= cost) {
      st.hero.money.deniers -= cost;
      st.hero.needs.fatigue = clamp(st.hero.needs.fatigue + 70, 0, 100);
      st.hero.needs.health = clamp(st.hero.needs.health + 4, 0, 100);
      res.facts.push({ t: 'spend', text: money(cost) });
      res.facts.push({ t: 'note', text: t('engine.rest.shelter') });
      return;
    }
    res.tier = 'partial';
    st.hero.needs.fatigue = clamp(st.hero.needs.fatigue + 35, 0, 100);
    st.hero.needs.health = clamp(st.hero.needs.health - 3, 0, 100);
    res.facts.push({ t: 'note', text: t('engine.rest.rough') });
  }

  function consumeKernelGood(draft, goodId, qty) {
    let left = qty;
    const lots = KERNEL.list(draft, { holder: 'hero', goodId: goodId });
    for (const lot of lots) {
      if (left <= 0) break;
      const take = Math.min(left, lot.qty);
      const r = KERNEL.consume(draft, { lotId: lot.id, qty: take, reason: 'craft' });
      if (!r.ok) return r;
      left -= take;
    }
    if (left > 0) return { ok: false, code: 'E_INSUFFICIENT_QTY', error: 'недостаточно ' + goodId };
    return { ok: true };
  }

  function doCraft(text, res) {
    const st = S();
    const recipes = Object.keys(DATA.recipes);
    const key = recipes.find(k => mentions(text, k) || text.includes(String(DATA.recipes[k].name || '').toLowerCase().slice(0, 4))) || recipes[0];
    const r = DATA.recipes[key];
    if (key === 'fuel' && ['country', 'gates'].indexOf(S().place) < 0) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: t('engine.craft.nofuel') });
      return;
    }
    const haveAll = Object.keys(r.inputs).every(k => {
      const have = st.hero.inv.filter(i => i.id === k).reduce((sum, i) => sum + Number(i.qty || 0), 0);
      return have >= r.inputs[k];
    });
    if (!haveAll) {
      res.tier = 'fail';
      res.facts.push({ t: 'note', text: t('engine.craft.lack', {
        list: Object.keys(r.inputs).map(k => t('engine.goods.' + k) + ' ×' + r.inputs[k]).join(', ')
      }) });
      return;
    }
    const score = S().hero.skills.craft - conditionPenalty();
    res.tier = tierOf(score, r.need);
    const mult = res.tier === 'ok' ? 1 : res.tier === 'partial' ? 0.7 : 0.4;
    const op = 'op_craft_' + (st.kernel.opSeq + 1);
    const out = KERNEL.run(st, op, { action: 'craft', key: key, tier: res.tier }, draft => {
      for (const k of Object.keys(r.inputs)) {
        const c = consumeKernelGood(draft, k, r.inputs[k]);
        if (!c.ok) return c;
      }
      const effects = [];
      for (const k of Object.keys(r.out)) {
        const q = Math.max(1, Math.round(r.out[k] * mult));
        const made = addKernelGoods(draft, k, q, { kind: 'production', ref: key });
        if (!made.ok) return made;
        effects.push(made.lotId);
      }
      return { ok: true, effects: effects };
    });
    if (!out.ok) { kernelFail(res, out); return; }
    res.breakdown.push(t('engine.craft.breakdown', { craft: S().hero.skills.craft, pen: conditionPenalty(), note: r.note }));
    res.facts.push({ t: 'note', text: t(res.tier === 'ok' ? 'engine.craft.ok' : 'engine.craft.partial') });
  }

  function doFlee(res) {
    const score = S().hero.skills.endurance + S().hero.skills.stealth / 2 - conditionPenalty();
    res.tier = tierOf(score, 3);
    if (res.tier === 'fail') {
      S().hero.needs.health = clamp(S().hero.needs.health - 6, 0, 100);
      res.facts.push({ t: 'note', text: t('engine.flee.fail') });
      S().hero.wounds.push({ name: t('engine.wound.shoulder'), day: S().clock.day });
    } else {
      const links = DATA.places[S().place].links;
      S().place = links[0];
      res.facts.push({ t: 'note', text: t('engine.flee.run') });
      res.facts.push({ t: 'arrive', text: DATA.places[S().place].name });
    }
  }

  function doFight(res) {
    const score = S().hero.skills.combat + S().hero.skills.strength / 2 - conditionPenalty();
    res.tier = tierOf(score, 4);
    if (res.tier === 'ok') {
      res.facts.push({ t: 'note', text: t('engine.fight.ok') });
      S().hero.repute.wharf = clamp(S().hero.repute.wharf + 5, -50, 100);
    } else {
      S().hero.needs.health = clamp(S().hero.needs.health - 14, 0, 100);
      S().hero.wounds.push({ name: t('engine.wound.cheek'), day: S().clock.day });
      res.facts.push({ t: 'note', text: t('engine.fight.fail') });
      S().hero.needs.mood = clamp(S().hero.needs.mood - 8, 0, 100);
    }
  }

  function doHide(res) {
    const score = S().hero.skills.stealth - conditionPenalty();
    res.tier = tierOf(score, 2);
    res.facts.push({ t: 'note', text: t(res.tier === 'fail' ? 'engine.hide.fail' : 'engine.hide.ok') });
  }

  function doManage(text, res) {
    if (typeof MODES === 'undefined') { res.facts.push({ t: 'note', text: t('engine.manage.none') }); return; }
    MODES.manage(text, res);
  }

  function doGovern(text, res) {
    if (typeof MODES === 'undefined') { res.facts.push({ t: 'note', text: t('engine.govern.none') }); return; }
    MODES.govern(text, res);
  }

  function doAmbient(res) {
    const st = S();
    st.turn = (st.turn || 0) + 1;
    const key = st.turn * 7 + hash(st.place) + st.clock.day * 3 + st.clock.hour;
    const events = [];
    for (let i = 0; i < 10; i++) events.push(t('engine.world.' + i));
    res.facts.push({ t: 'world', text: pick(events, key) });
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
      visual_action_ru: '',
      visual_negative_en: '',
      eat_kind: res.eatKind || ''
    };
    const intent = res.intent;
    if (/(телефон|смартфон|экран|заряд|phone|smartphone|screen|battery)/.test(text)) {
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
      const kind = res.eatKind || 'none';
      if (kind === 'water' && res.tier !== 'fail') {
        // В порту воду пьют из горсти/кружки. Хлеб и лишняя посуда в кадре
        // не появляются: модель иначе дорисовывает «трапезу».
        v.visual_action_en = res.eatPaid
          ? 'the hero drinks water from a small plain clay cup, one hand, no food'
          : 'the hero drinks water from his cupped hand, no cup, no glass, no food';
        v.visual_action_ru = res.eatPaid ? 'пьёт воду из кружки' : 'пьёт воду из горсти';
        v.visual_negative_en = 'no bread, no food, no glass, no bottle, no table, no feast';
      } else if (kind === 'bread') {
        v.visual_action_en = 'the hero eats a piece of dry bread from his hand, no bowl, no cup, no glass';
        v.visual_action_ru = 'ест хлеб';
        v.visual_negative_en = 'no stew, no bowl, no cup, no glass, no table';
      } else if (kind === 'stew') {
        v.visual_action_en = 'the hero eats stew from a wooden bowl with a spoon, no bread, no cup, no glass';
        v.visual_action_ru = 'ест похлёбку';
        v.visual_negative_en = 'no bread, no glass, no bottle, no table, no feast';
      } else {
        v.visual_action_en = 'the hero stands with empty hands, no food and no drink';
        v.visual_action_ru = 'пустые руки';
        v.visual_negative_en = 'no bread, no food, no cup, no glass, no table';
      }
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
        res.facts.push({ t: 'note', text: t('engine.react.loud') });
        res.facts.push({ t: 'note', text: t('engine.react.turn', { name: safeName(npc) }) });
        npc.attitude = clamp(npc.attitude - 2, -100, 100);
        res.npcChanged = true;
      } else if (vol === 'quiet') {
        res.facts.push({ t: 'note', text: t('engine.react.quiet') });
        res.facts.push({ t: 'note', text: t('engine.react.ignore', { name: safeName(npc) }) });
      } else {
        res.facts.push({ t: 'note', text: t('engine.react.near') });
        res.facts.push({ t: 'note', text: t('engine.react.answer', { name: safeName(npc) }) });
      }
      if (!npc.met) { npc.met = true; res.talkChanged = true; }
    } else {
      res.facts.push({ t: 'note', text: t('engine.react.empty') });
    }
  }

  function postCheck(res) {
    const st = S();
    if (st.hero.needs.health <= 0) {
      st.dead = true;
      res.facts.push({ t: 'danger', text: t('engine.dead') });
    }
    if (st.hero.needs.hunger <= 5) res.facts.push({ t: 'warn', text: t('engine.warn.hunger') });
    if (st.hero.needs.thirst <= 5) res.facts.push({ t: 'warn', text: t('engine.warn.thirst') });
  }

  function clockLabel() {
    const c = S().clock;
    return t('engine.clock', {
      day: c.day,
      hh: String(c.hour).padStart(2, '0'),
      mm: String(c.minute).padStart(2, '0')
    });
  }

  return {
    act, tick, mode, modeLabel, clockLabel, place, npcsHere, findNpc,
    timeOfDay, need, conditionPenalty, hash, pick, clamp, mentions, classify, safeName,
    money, condHas, condDrop
  };
})();
