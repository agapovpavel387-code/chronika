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
  const VERSION = '2.0';
  const CANON_WV = 'cloth-town-1';
  const LANGS = ['en', 'ru'];
  const DEFAULT_LANG = 'en';

  /* ============================================================
     ОБЩАЯ ЧАСТЬ — не переводится: id, цены, теги, связи, опасность,
     зарплаты, отношение людей и числа рецептов/земли.
     ============================================================ */
  const BASE = {
    /* Стартовая точка канона. money/conditions/inv читает DB.fresh (§4):
       conditions — единственное переводимое поле старта, они лежат в текстах. */
    start: {
      place: 'wharf', day: 1, hour: 6, minute: 10,
      abs: { y: 1381, m: 4, d: 9 },
      money: 0, inv: null
    },

    /* ---------- Места: всё, кроме name/short/desc/work.name ---------- */
    places: {
      wharf: {
        tags: ['river', 'work', 'crowd', 'trade'],
        links: ['clothhall', 'market', 'gates', 'dyeworks'],
        danger: 2,
        work: { pay: 30 },
        npcs: ['wouter']
      },
      clothhall: {
        tags: ['market', 'trade', 'city', 'crowd'],
        links: ['wharf', 'market', 'belfry', 'weavers'],
        danger: 2,
        work: { pay: 26 },
        npcs: ['lieven', 'john']
      },
      market: {
        tags: ['market', 'crowd', 'food', 'city'],
        links: ['wharf', 'clothhall', 'belfry', 'tavern', 'gates', 'church'],
        danger: 2,
        work: { pay: 22 },
        prices: { bread: 4, ale: 2, cheese: 6, salt: 8, fish: 5, grain: 12, stew: 6 },
        npcs: ['griet']
      },
      tavern: {
        tags: ['food', 'rumor', 'shelter', 'crowd'],
        links: ['market', 'gates', 'begijnhof'],
        danger: 1,
        prices: { stew: 6, ale: 2, bread: 4, lodging: 8, cheese: 6 },
        npcs: ['katelijne']
      },
      weavers: {
        tags: ['work', 'city', 'crowd'],
        links: ['clothhall', 'fullers', 'market', 'belfry'],
        danger: 3,
        work: { pay: 34 },
        npcs: ['piter']
      },
      fullers: {
        tags: ['work', 'water', 'crowd'],
        links: ['weavers', 'dyeworks', 'wharf'],
        danger: 3,
        work: { pay: 28 },
        npcs: ['koppen']
      },
      dyeworks: {
        tags: ['work', 'water'],
        links: ['fullers', 'wharf', 'weavers'],
        danger: 2,
        work: { pay: 30 },
        npcs: ['hans']
      },
      belfry: {
        tags: ['city', 'politics'],
        links: ['market', 'clothhall', 'weavers'],
        danger: 1,
        npcs: ['gillis']
      },
      gates: {
        tags: ['city', 'danger', 'road'],
        links: ['wharf', 'market', 'country'],
        danger: 3,
        npcs: ['diederik', 'jan']
      },
      begijnhof: {
        tags: ['shelter', 'quiet', 'water'],
        links: ['tavern', 'church'],
        danger: 0,
        prices: { lodging: 6 },
        npcs: ['aleid']
      },
      church: {
        tags: ['quiet', 'rumor', 'shelter'],
        links: ['begijnhof', 'market', 'belfry'],
        danger: 1,
        npcs: ['willem']
      },
      country: {
        tags: ['open', 'road', 'danger'],
        links: ['gates'],
        danger: 5,
        npcs: []
      }
    },

    /* ---------- Люди: всё, кроме name/role/desc/knows/wants ---------- */
    npcs: {
      wouter: { attitude: -10, place: 'wharf' },
      lieven: { attitude: 0, place: 'clothhall' },
      john: { attitude: 0, place: 'clothhall' },
      katelijne: { attitude: 0, place: 'tavern' },
      piter: { attitude: -5, place: 'weavers' },
      koppen: { attitude: -15, place: 'fullers' },
      hans: { attitude: 0, place: 'dyeworks' },
      gillis: { attitude: -15, place: 'belfry' },
      diederik: { attitude: -20, place: 'gates' },
      jan: { attitude: -10, place: 'gates' },
      aleid: { attitude: 5, place: 'begijnhof' },
      willem: { attitude: 0, place: 'church' },
      griet: { attitude: 0, place: 'market' }
    },

    /* ---------- Цены (денье) ---------- */
    prices: {
      bread: 4, stew: 6, ale: 2, cheese: 6, salt: 8, fish: 5, grain: 12,
      wool: 40, cloth: 180, lodging: 8, entry: 1, cloak: 90, shoes: 30,
      cord: 6, flour: 14, fuel: 8
    },

    /* ---------- Ремесло: всё, кроме name/note ---------- */
    recipes: {
      bread: { inputs: { flour: 2, fuel: 1 }, hours: 3, out: { bread: 10 }, skill: 'craft', need: 3 },
      cloth: { inputs: { wool: 2, fuel: 1 }, hours: 8, out: { cloth: 1 }, skill: 'craft', need: 4 },
      fuel: { inputs: {}, hours: 2, out: { fuel: 3 }, skill: 'strength', need: 2 }
    },

    /* ---------- Земля: числа общие, названия провинций — в текстах ---------- */
    realmTemplate: {
      treasury: 0,
      legitimacy: 40,
      unrest: 12,
      taxRate: 10,
      army: 0,
      provinces: [
        { id: 'prigorod', pop: 5000, grain: 2, unrest: 12, garrison: 6, roads: 2 },
        { id: 'zarechye', pop: 6000, grain: 2, unrest: 10, garrison: 8, roads: 2 },
        { id: 'verhniy', pop: 9000, grain: 1, unrest: 14, garrison: 12, roads: 1 },
        { id: 'poima', pop: 4000, grain: 3, unrest: 8, garrison: 5, roads: 1 },
        { id: 'les', pop: 3000, grain: 1, unrest: 18, garrison: 4, roads: 0 }
      ]
    }
  };

  /* ============================================================
     ТЕКСТЫ — два набора одинаковой структуры.
     DATA._ru — текущие русские тексты (регресс-режим, дословно).
     DATA._en — английский канон: те же места, люди и факты.
     ============================================================ */
  const RU = {
    title: 'Хроника',
    subtitle: 'Запись чужой жизни',

    start: { conditions: ['озяб'] },

    intro: [
      'Холод. Не сырость, а именно холод — он забирается под ветровку и в кроссовки, и вы просыпаетесь от него, а не от света.',
      'Вы лежите на мокрых досках. Под ними вода: глухо стукается о сваи, пахнет тиной, дёгтем и мокрой шерстью. Над головой низкое серое небо, ветер несёт дым и крик чаек.',
      'Рядом — тюки. Много. Тяжёлые, обвязанные верёвкой, пахнут овцой. Между ними узкий проход, и по нему уже идут люди: тянут тачку, катят бочку, несут на плечах мешки. Одежда на них — грубое сукно, колпаки, кожаные башмаки. На ваши кроссовки никто не смотрит дольше половины секунды.',
      'Где-то выше и левее бьёт колокол — тяжело, не в такт. Ему отвечает второй, дальше. Язык, на котором говорят вокруг, вы не понимаете: слова короткие, согласные жёсткие, и в них много шипящих.',
      'Телефон в кармане горит: 12 %. Сети нет. Часы на экране показывают одно время, а колокол над водой бьёт совсем другое.',
      '— Хей! — Голос сверху, хриплый. Над вами стоит человек в кожаном переднике, с деревянной палкой. Он бьёт палкой по доскам рядом с вашей головой и говорит ещё что-то, коротко и явно недовольно. За его спиной останавливается второй, помоложе, и смотрит на вас, как на сбитую цену.'
    ],

    places: {
      wharf: {
        name: 'Речная пристань',
        short: 'пристань',
        desc: 'Длинный настил на сваях вдоль реки: краны, бочки, тюки шерсти и сукна, у конца — дощатая будка с писцом. Пахнет тиной, дёгтем и мокрой овечьей шерстью. У сходней стоят баржи, с них ругаются грузчики.',
        work: { name: 'таскать тюки с шерстью' }
      },
      clothhall: {
        name: 'Суконный двор',
        short: 'суконный двор',
        desc: 'Длинный каменный зал под высокими окнами. Вдоль стен — скамьи, на них разложено сукно, над каждой скамьёй ярлык с печатью. Между скамьями ходят маклеры и чужие купцы, у стены писец ведёт счёт на вощёной дощечке.',
        work: { name: 'раскатывать сукно' }
      },
      market: {
        name: 'Пятничный рынок',
        short: 'рынок',
        desc: 'Площадь перед колокольней: лотки с хлебом, солёной рыбой, сыром и солью; под навесом — сукно и шерсть. Посреди площади колодец и позорный столб. Кричат зазывалы, пахнет жареным луком и кислым пивом.',
        work: { name: 'носить корзины' }
      },
      tavern: {
        name: 'Таверна у моста',
        short: 'таверна',
        desc: 'Низкая комната с закопчённым потолком: три стола, стойка из досок, над очагом котёл. Пьют пиво из глиняных кружек, едят похлёбку с хлебом. Пахнет дымом, мокрым сукном и кислым.',
        work: null
      },
      weavers: {
        name: 'Квартал ткачей',
        short: 'ткачи',
        desc: 'Узкие улицы; в окнах — станки, деревянные рамы с натянутой основой, стук и скрип слышны из каждого дома. На углу дом цеха с гербом над дверью. Пахнет шерстью, маслом и потом.',
        work: { name: 'подносить основу' }
      },
      fullers: {
        name: 'Валяльни у канала',
        short: 'валяльни',
        desc: 'Канал, вода в нём бурая; вдоль берега сараи с водяными колёсами, внутри чаны, где сукно мнут и валяют. Воздух тяжёлый, кислый, с запахом мочи и глины. Работают молча и быстро.',
        work: { name: 'крутить колесо' }
      },
      dyeworks: {
        name: 'Красильни',
        short: 'красильни',
        desc: 'Двор с чанами и решётками для сушки: марена, вайда, дубовая кора. Руки красильщиков до локтя синие и бурые. Пахнет едко и кисло, глаза щиплет.',
        work: { name: 'мешать в чане' }
      },
      belfry: {
        name: 'Колокольня и ратуша',
        short: 'ратуша',
        desc: 'Площадь перед высокой башней: колокол бьёт по часам и по тревоге. В ратуше заседает совет, у входа караул с алебардами, на стене — список запретов и печати.',
        work: null
      },
      gates: {
        name: 'Городские ворота',
        short: 'ворота',
        desc: 'Створки в каменной арке, надо рвом — подъёмный мост. У будки сборщик пошлины с дощечкой, за ним двое стражников. За воротами дорога и поля.',
        work: null
      },
      begijnhof: {
        name: 'Бегинаж',
        short: 'бегинаж',
        desc: 'Тихий двор за белой стеной: домики с зелёными ставнями, колодец, огород. Женщины в серых платьях и белых платах ходят молча, кто-то метёт. Здесь дают хлеб и воду.',
        work: null
      },
      church: {
        name: 'Приходская церковь',
        short: 'церковь',
        desc: 'Каменные стены, стрельчатые окна, скамьи. Внутри прохладно и пахнет ладаном и мокрой шерстью. У входа нищие, у алтаря монах в серой рясе.',
        work: null
      },
      country: {
        name: 'Дорога за воротами',
        short: 'дорога',
        desc: 'Мокрая дорога между полями, ветер, вороны. Вдалеке виселица на пригорке и тёмная полоса леса по краю.',
        work: null
      }
    },

    npcs: {
      wouter: {
        name: 'Вутер',
        role: 'артельщик грузчиков',
        desc: 'Лет сорок, кожаный передник, палка для счёта тюков и для спин. Говорит коротко, не повышая голоса.',
        knows: ['кто платит за разгрузку', 'где ночуют без денег'],
        wants: ['чтобы чужаки не сбивали плату', 'чтобы артель не голодала']
      },
      lieven: {
        name: 'Ливен',
        role: 'суконный маклер',
        desc: 'Тридцать с небольшим, чистые руки, вощёная дощечка на ремешке. Пахнет чернилами, а не рыбой.',
        knows: ['цены на сукно', 'какие корабли ждут', 'что говорят за морем'],
        wants: ['комиссию', 'надёжного человека', 'чтобы не придрался цех']
      },
      john: {
        name: 'Джон',
        role: 'английский купец',
        desc: 'Лет пятьдесят, широкий, в хорошем сукне, но с грязными сапогами. Считает вслух и не доверяет весам.',
        knows: ['шерсть', 'счёт и весы', 'свои цены'],
        wants: ['хорошую шерсть', 'без лишних пошлин']
      },
      katelijne: {
        name: 'Кателине',
        role: 'хозяйка таверны',
        desc: 'Лет сорок пять, руки в муке, голос как ворон. Считает всё: кружки, денье, людей.',
        knows: ['кто ночует и не платит', 'что говорят за столом'],
        wants: ['плату вперёд', 'чтобы не было драки у очага']
      },
      piter: {
        name: 'Питер',
        role: 'мастер-ткач',
        desc: 'Худой, сутулый, пальцы в мозолях от основы. Говорит о шерсти так, будто это живое.',
        knows: ['сколько стоит шерсть', 'что затевают валяльщики'],
        wants: ['дешёвую шерсть', 'порядок в цехе']
      },
      koppen: {
        name: 'Коппен',
        role: 'валяльщик',
        desc: 'Молодой, широкий, руки в бурых пятнах. Смотрит на ткачей, как на должников.',
        knows: ['где вода глубже', 'кто не платит цеху'],
        wants: ['работу', 'чтобы ткачи не задирали нос']
      },
      hans: {
        name: 'Ханс',
        role: 'красильщик',
        desc: 'Средних лет, до локтя синие руки, глаза красные от едкого пара.',
        knows: ['какой цвет в цене', 'где берут кору и марену'],
        wants: ['своих денег', 'чтобы не отравляли воду выше по каналу']
      },
      gillis: {
        name: 'Гиллис',
        role: 'член городского совета',
        desc: 'Полный, в тёмном сукне с меховой оторочкой; перстень с печатью на указательном пальце.',
        knows: ['кто платит налог', 'что решает совет'],
        wants: ['порядка', 'чтобы граф не лез в дела города']
      },
      diederik: {
        name: 'Дидерик',
        role: 'сборщик пошлины',
        desc: 'Сухой, аккуратный, с дощечкой и стилусом. Улыбается только когда пишет.',
        knows: ['сколько стоит вход', 'кого пропускают без записи'],
        wants: ['свою долю', 'чтобы всё было по записи']
      },
      jan: {
        name: 'Ян',
        role: 'сержант стражи',
        desc: 'Лет тридцать, кожаный колет, алебарда, взгляд человека, которому часто врут.',
        knows: ['кого вчера брали', 'где стоят посты'],
        wants: ['взятку', 'тишины', 'чтобы не было драки на его смене']
      },
      aleid: {
        name: 'Алейд',
        role: 'бегинка',
        desc: 'Лет шестьдесят, серое платье, белый плат, руки в трещинах от воды. Смотрит прямо и не отводит глаз.',
        knows: ['кто даёт хлеб', 'что говорят в церкви'],
        wants: ['покоя', 'чтобы чужаков не обижали']
      },
      willem: {
        name: 'Виллем',
        role: 'монах-францисканец',
        desc: 'Худой, босой, в латаной рясе. Говорит тихо, но слышно далеко.',
        knows: ['латынь', 'кто в городе беден'],
        wants: ['милостыни для бедных', 'чтобы не было бунта']
      },
      griet: {
        name: 'Гриет',
        role: 'торговка рыбой',
        desc: 'Крепкая, в фартуке поверх юбки, руки красные от холодной воды, весы всегда под рукой.',
        knows: ['какая рыба свежая', 'кто не платит за место'],
        wants: ['продать до полудня', 'чтобы не придирались к весу']
      }
    },

    news: [
      'На пристани говорят, что шерсть снова подорожала: два корабля не пришли.',
      'Ближе к ратуше шепчутся, что граф опять требует денег на войну.',
      'В валяльнях недовольны: цех поднял взнос, а работы меньше.',
      'Старуха у церкви сказала, что ночью будет дождь и вода поднимется.',
      'Мальчишка уверяет, что в тюках на пристани ночует человек без имени.',
      'Купец из-за моря хвастался, что продал всё сукно за день.'
    ],

    landmarks: {
      wharf: ['следы ног на мокрых досках', 'обрывок смолёной верёвки', 'дохлая рыба у сходней'],
      clothhall: ['ярлыки с печатями на сукне', 'писец у стены с дощечкой', 'чужие купцы, которые считают вполголоса'],
      market: ['весы и гири у лотка', 'колодец с воротом', 'мальчишка, который смотрит на вас'],
      tavern: ['котёл над очагом', 'кружки на стойке', 'двое за дальним столом'],
      weavers: ['станок в окне, который стучит без остановки', 'клубки шерсти на подоконнике', 'мастер, который смотрит на ваши руки'],
      fullers: ['колесо, которое крутит вода', 'чаны с бурой водой', 'куча мокрого сукна у стены'],
      dyeworks: ['решётки с сукном на просушке', 'чаны с мареной и вайдой', 'красильщик, который не отрывается от работы'],
      belfry: ['колокол в проёме башни', 'караул у входа в ратушу', 'список запретов на стене'],
      gates: ['створки ворот и цепь моста', 'будка сборщика с дощечкой', 'стражники, которые смотрят на дорогу'],
      begijnhof: ['колодец посреди двора', 'грядки за домом', 'женщина, которая метёт и не поднимает глаз'],
      church: ['нищие у входа', 'свеча у алтаря', 'монах, который стоит в стороне и слушает'],
      country: ['виселица на пригорке', 'колея, полная воды', 'вороны на пашне']
    },

    recipes: {
      bread: { name: 'Хлеб', note: 'Печь истопить заранее; пока разгорается, муку просеять и замесить.' },
      cloth: { name: 'Сукно', note: 'Нужен станок и место под него; на чужом станке работать не дадут.' },
      fuel: { name: 'Дрова', note: 'Хворост за воротами: связка за связкой, пока не стемнеет.' }
    },

    realmTemplate: {
      provinces: [
        { id: 'prigorod', name: 'Пригород' },
        { id: 'zarechye', name: 'Заречье' },
        { id: 'verhniy', name: 'Верхний город' },
        { id: 'poima', name: 'Пойма' },
        { id: 'les', name: 'Лесной край' }
      ]
    }
  };

  /* EN — литературный перевод того же канона: те же места, люди и факты.
     Имена людей — английские варианты (Wouter, Lieven, John, Katelijne, Piter,
     Koppen, Hans, Gillis, Diederik, Jan, Aleid, Willem, Griet); топонимы —
     естественные английские (River wharf, Cloth hall, Dye yards, Fulling mills…).
     Эпоха, страна и город не называются (century/medieval/Flanders/Ghent/Bruges). */
  const EN = {
    title: 'Chronicle',
    subtitle: 'A record of another life',

    start: { conditions: ['chilled'] },

    intro: [
      'Cold. Not dampness — cold itself: it crawls under your jacket and into your sneakers, and it is what wakes you, not the light.',
      'You are lying on wet planks. Water moves beneath them, knocking dully against the piles, and it smells of river weed, tar and wet wool. Above your head is a low grey sky, and the wind carries smoke and the crying of gulls.',
      'Bales beside you. Many of them. Heavy, bound with rope, smelling of sheep. A narrow passage runs between them, and people are already walking through it: hauling a handcart, rolling a barrel, carrying sacks on their shoulders. Their clothes are coarse cloth, woollen caps, leather shoes. No one looks at your sneakers for longer than half a second.',
      'Somewhere up and to the left a bell is ringing — heavily, out of rhythm. A second one answers, farther off. You do not understand the language spoken around you: the words are short, the consonants hard, and there are many hissing sounds in them.',
      'The phone in your pocket glows: 12 %. No signal. The clock on the screen shows one time; the bell over the water strikes quite another.',
      '— Hey! — A hoarse voice from above. A man in a leather apron stands over you, a wooden stick in his hand. He strikes the planks beside your head with the stick and says something else, briefly and clearly displeased. Behind him a younger man stops and looks at you the way one looks at a price that has just been beaten down.'
    ],

    places: {
      wharf: {
        name: 'River wharf',
        short: 'wharf',
        desc: 'A long plank deck on piles along the river: cranes, barrels, bales of wool and cloth, and a board shed with a clerk at the far end. It smells of river weed, tar and wet sheep\'s wool. Barges stand at the gangway, and the porters curse down from them.',
        work: { name: 'hauling bales of wool' }
      },
      clothhall: {
        name: 'Cloth hall',
        short: 'cloth hall',
        desc: 'A long stone hall beneath tall windows. Benches line the walls with cloth laid out on them, each bench under a label with a seal. Brokers and foreign merchants walk between the benches; by the wall a clerk keeps count on a wax tablet.',
        work: { name: 'rolling out cloth' }
      },
      market: {
        name: 'Friday market',
        short: 'market',
        desc: 'The square before the bell tower: stalls with bread, salted fish, cheese and salt; cloth and wool under an awning. A well and a pillory stand in the middle of the square. Hawkers shout, and it smells of fried onion and sour beer.',
        work: { name: 'carrying baskets' }
      },
      tavern: {
        name: 'Tavern by the bridge',
        short: 'tavern',
        desc: 'A low room with a soot-blackened ceiling: three tables, a plank counter, a cauldron over the hearth. People drink beer from clay mugs and eat stew with bread. It smells of smoke, wet cloth and something sour.',
        work: null
      },
      weavers: {
        name: 'Weavers\' quarter',
        short: 'weavers',
        desc: 'Narrow streets; looms stand in the windows, wooden frames with the warp stretched taut, and the knocking and creaking can be heard from every house. On the corner is the guild house with a crest above the door. It smells of wool, oil and sweat.',
        work: { name: 'carrying the warp' }
      },
      fullers: {
        name: 'Fulling mills on the canal',
        short: 'fulling mills',
        desc: 'The canal water is brown; sheds with water wheels line the bank, and inside are vats where cloth is trodden and fulled. The air is heavy and sour, with the smell of urine and clay. People work in silence and fast.',
        work: { name: 'turning the wheel' }
      },
      dyeworks: {
        name: 'Dye yards',
        short: 'dye yards',
        desc: 'A yard with vats and drying racks: madder, woad, oak bark. The dyers\' arms are blue and brown to the elbow. It smells sharp and sour, and the eyes sting.',
        work: { name: 'stirring the vat' }
      },
      belfry: {
        name: 'Belfry and town hall',
        short: 'town hall',
        desc: 'A square before a tall tower: the bell rings the hours and the alarm. The council sits in the town hall, guards with halberds stand at the entrance, and a list of prohibitions and seals hangs on the wall.',
        work: null
      },
      gates: {
        name: 'Town gates',
        short: 'gates',
        desc: 'Two leaves in a stone arch, with a drawbridge over the moat. A toll collector with a tablet stands by the booth, and two guards behind him. Beyond the gates lie the road and the fields.',
        work: null
      },
      begijnhof: {
        name: 'Beguinage',
        short: 'beguinage',
        desc: 'A quiet yard behind a white wall: small houses with green shutters, a well, a vegetable garden. Women in grey gowns and white wimples walk in silence; someone is sweeping. Here they give out bread and water.',
        work: null
      },
      church: {
        name: 'Parish church',
        short: 'church',
        desc: 'Stone walls, pointed windows, benches. Inside it is cool and smells of incense and wet wool. Beggars stand at the entrance, and a monk in a grey habit stands by the altar.',
        work: null
      },
      country: {
        name: 'Road beyond the gates',
        short: 'road',
        desc: 'A wet road between fields, wind, crows. In the distance a gallows on a hill and a dark strip of forest along the edge.',
        work: null
      }
    },

    npcs: {
      wouter: {
        name: 'Wouter',
        role: 'foreman of the porters',
        desc: 'About forty, a leather apron, a stick for counting bales and for backs. He speaks briefly, without raising his voice.',
        knows: ['who pays for the unloading', 'where people sleep without money'],
        wants: ['that strangers do not undercut the pay', 'that the gang does not go hungry']
      },
      lieven: {
        name: 'Lieven',
        role: 'cloth broker',
        desc: 'A little over thirty, clean hands, a wax tablet on a strap. He smells of ink rather than fish.',
        knows: ['cloth prices', 'which ships are awaited', 'what they say overseas'],
        wants: ['a commission', 'a reliable man', 'that the guild does not find fault']
      },
      john: {
        name: 'John',
        role: 'English merchant',
        desc: 'About fifty, broad, in good cloth but with muddy boots. He counts aloud and does not trust scales.',
        knows: ['wool', 'counting and scales', 'his own prices'],
        wants: ['good wool', 'no extra tolls']
      },
      katelijne: {
        name: 'Katelijne',
        role: 'tavern keeper',
        desc: 'About forty-five, hands in flour, a voice like a crow. She counts everything: mugs, deniers, people.',
        knows: ['who stays the night and does not pay', 'what is said at the table'],
        wants: ['payment in advance', 'no brawling by the hearth']
      },
      piter: {
        name: 'Piter',
        role: 'master weaver',
        desc: 'Thin, stooping, fingers calloused from the warp. He speaks of wool as if it were alive.',
        knows: ['what wool costs', 'what the fullers are plotting'],
        wants: ['cheap wool', 'order in the guild']
      },
      koppen: {
        name: 'Koppen',
        role: 'fuller',
        desc: 'Young, broad, hands stained brown. He looks at the weavers as at debtors.',
        knows: ['where the water is deeper', 'who does not pay the guild'],
        wants: ['work', 'that the weavers stop putting on airs']
      },
      hans: {
        name: 'Hans',
        role: 'dyer',
        desc: 'Middle-aged, arms blue to the elbow, eyes red from the sharp steam.',
        knows: ['which colour sells', 'where bark and madder are bought'],
        wants: ['his own money', 'that they stop poisoning the water upstream']
      },
      gillis: {
        name: 'Gillis',
        role: 'member of the town council',
        desc: 'Stout, in dark cloth with fur trim; a signet ring on his forefinger.',
        knows: ['who pays the tax', 'what the council decides'],
        wants: ['order', 'that the count keeps out of town business']
      },
      diederik: {
        name: 'Diederik',
        role: 'toll collector',
        desc: 'Dry, neat, with a tablet and a stylus. He smiles only when he writes.',
        knows: ['what entry costs', 'who is let through unrecorded'],
        wants: ['his share', 'that everything be written down']
      },
      jan: {
        name: 'Jan',
        role: 'sergeant of the guard',
        desc: 'About thirty, a leather jerkin, a halberd, the look of a man who is often lied to.',
        knows: ['whom they took yesterday', 'where the posts stand'],
        wants: ['a bribe', 'quiet', 'no brawl on his watch']
      },
      aleid: {
        name: 'Aleid',
        role: 'beguine',
        desc: 'About sixty, a grey gown, a white wimple, hands cracked from water. She looks straight at you and does not look away.',
        knows: ['who gives out bread', 'what is said in church'],
        wants: ['peace', 'that strangers are not mistreated']
      },
      willem: {
        name: 'Willem',
        role: 'Franciscan monk',
        desc: 'Thin, barefoot, in a patched habit. He speaks quietly, but he can be heard far off.',
        knows: ['Latin', 'who is poor in this town'],
        wants: ['alms for the poor', 'no riot']
      },
      griet: {
        name: 'Griet',
        role: 'fishwife',
        desc: 'Strong, an apron over her skirt, hands red from cold water, scales always within reach.',
        knows: ['which fish is fresh', 'who does not pay for a place'],
        wants: ['to sell out before noon', 'that no one finds fault with the weight']
      }
    },

    news: [
      'On the wharf they say wool has grown dear again: two ships never came.',
      'Near the town hall they whisper that the count is demanding money for war again.',
      'The fullers are unhappy: the guild has raised the fee, and there is less work.',
      'The old woman by the church said it will rain tonight and the water will rise.',
      'A boy swears that a man with no name sleeps among the bales on the wharf.',
      'A merchant from overseas boasted that he sold all his cloth in a day.'
    ],

    landmarks: {
      wharf: ['footprints on the wet planks', 'a scrap of tarred rope', 'a dead fish by the gangway'],
      clothhall: ['labels with seals on the cloth', 'the clerk by the wall with his tablet', 'foreign merchants counting under their breath'],
      market: ['scales and weights at a stall', 'a well with a windlass', 'a boy who keeps looking at you'],
      tavern: ['the cauldron over the hearth', 'mugs on the counter', 'two men at the far table'],
      weavers: ['a loom in the window knocking without pause', 'balls of wool on the windowsill', 'a master looking at your hands'],
      fullers: ['a wheel turned by the water', 'vats of brown water', 'a heap of wet cloth by the wall'],
      dyeworks: ['racks of cloth drying', 'vats of madder and woad', 'a dyer who never looks up from his work'],
      belfry: ['the bell in the opening of the tower', 'the guard at the town-hall door', 'a list of prohibitions on the wall'],
      gates: ['the gate leaves and the bridge chain', 'the collector\'s booth with its tablet', 'guards watching the road'],
      begijnhof: ['a well in the middle of the yard', 'vegetable beds behind the house', 'a woman sweeping who does not raise her eyes'],
      church: ['beggars at the entrance', 'a candle by the altar', 'a monk standing aside and listening'],
      country: ['a gallows on the hill', 'a cart rut full of water', 'crows on the ploughed field']
    },

    recipes: {
      bread: { name: 'Bread', note: 'Light the oven early; while it heats, sift the flour and knead the dough.' },
      cloth: { name: 'Cloth', note: 'You need a loom and a place for it; no one will let you work at another man\'s loom.' },
      fuel: { name: 'Firewood', note: 'Brushwood beyond the gates: bundle after bundle until dark.' }
    },

    realmTemplate: {
      provinces: [
        { id: 'prigorod', name: 'Outskirts' },
        { id: 'zarechye', name: 'Beyond the river' },
        { id: 'verhniy', name: 'Upper town' },
        { id: 'poima', name: 'River meadow' },
        { id: 'les', name: 'Woodland edge' }
      ]
    }
  };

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
