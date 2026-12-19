/* ============================================================
   01. ДАННЫЕ МИРА — речной суконный город, конец XIV века.
   Сеттинг меняется здесь, движок от него не зависит.
   Все цены — в денье. Время — в минутах.

   Мир скрыт: герой не знает ни эпохи, ни города, ни страны.
   Рассказчик тоже не должен их называть — это ловит MEMO.verify.
   ============================================================ */
const DATA = {
  version: '2.0',
  worldVersion: 'cloth-town-1',
  title: 'Хроника',
  subtitle: 'Запись чужой жизни',

  /* Стартовая точка канона. money/conditions/inv читает DB.fresh (§4): у старого
     сохранения те же значения, что были зашиты в 02.db.js (0 денье, «озяб»,
     стандартный инвентарь героя при inv === null). */
  start: {
    place: 'wharf', day: 1, hour: 6, minute: 10,
    abs: { y: 1381, m: 4, d: 9 },
    money: 0, conditions: ['озяб'], inv: null
  },

  intro: [
    'Холод. Не сырость, а именно холод — он забирается под ветровку и в кроссовки, и вы просыпаетесь от него, а не от света.',
    'Вы лежите на мокрых досках. Под ними вода: глухо стукается о сваи, пахнет тиной, дёгтем и мокрой шерстью. Над головой низкое серое небо, ветер несёт дым и крик чаек.',
    'Рядом — тюки. Много. Тяжёлые, обвязанные верёвкой, пахнут овцой. Между ними узкий проход, и по нему уже идут люди: тянут тачку, катят бочку, несут на плечах мешки. Одежда на них — грубое сукно, колпаки, кожаные башмаки. На ваши кроссовки никто не смотрит дольше половины секунды.',
    'Где-то выше и левее бьёт колокол — тяжело, не в такт. Ему отвечает второй, дальше. Язык, на котором говорят вокруг, вы не понимаете: слова короткие, согласные жёсткие, и в них много шипящих.',
    'Телефон в кармане горит: 12 %. Сети нет. Часы на экране показывают одно время, а колокол над водой бьёт совсем другое.',
    '— Хей! — Голос сверху, хриплый. Над вами стоит человек в кожаном переднике, с деревянной палкой. Он бьёт палкой по доскам рядом с вашей головой и говорит ещё что-то, коротко и явно недовольно. За его спиной останавливается второй, помоложе, и смотрит на вас, как на сбитую цену.'
  ],

  /* ---------- Места ---------- */
  places: {
    wharf: {
      name: 'Речная пристань',
      short: 'пристань',
      desc: 'Длинный настил на сваях вдоль реки: краны, бочки, тюки шерсти и сукна, у конца — дощатая будка с писцом. Пахнет тиной, дёгтем и мокрой овечьей шерстью. У сходней стоят баржи, с них ругаются грузчики.',
      tags: ['river', 'work', 'crowd', 'trade'],
      links: ['clothhall', 'market', 'gates', 'dyeworks'],
      danger: 2,
      work: { pay: 30, name: 'таскать тюки с шерстью' },
      npcs: ['wouter']
    },
    clothhall: {
      name: 'Суконный двор',
      short: 'суконный двор',
      desc: 'Длинный каменный зал под высокими окнами. Вдоль стен — скамьи, на них разложено сукно, над каждой скамьёй ярлык с печатью. Между скамьями ходят маклеры и чужие купцы, у стены писец ведёт счёт на вощёной дощечке.',
      tags: ['market', 'trade', 'city', 'crowd'],
      links: ['wharf', 'market', 'belfry', 'weavers'],
      danger: 2,
      work: { pay: 26, name: 'раскатывать сукно' },
      npcs: ['lieven', 'john']
    },
    market: {
      name: 'Пятничный рынок',
      short: 'рынок',
      desc: 'Площадь перед колокольней: лотки с хлебом, солёной рыбой, сыром и солью; под навесом — сукно и шерсть. Посреди площади колодец и позорный столб. Кричат зазывалы, пахнет жареным луком и кислым пивом.',
      tags: ['market', 'crowd', 'food', 'city'],
      links: ['wharf', 'clothhall', 'belfry', 'tavern', 'gates', 'church'],
      danger: 2,
      work: { pay: 22, name: 'носить корзины' },
      prices: { bread: 4, ale: 2, cheese: 6, salt: 8, fish: 5, grain: 12, stew: 6 },
      npcs: ['griet']
    },
    tavern: {
      name: 'Таверна у моста',
      short: 'таверна',
      desc: 'Низкая комната с закопчённым потолком: три стола, стойка из досок, над очагом котёл. Пьют пиво из глиняных кружек, едят похлёбку с хлебом. Пахнет дымом, мокрым сукном и кислым.',
      tags: ['food', 'rumor', 'shelter', 'crowd'],
      links: ['market', 'gates', 'begijnhof'],
      danger: 1,
      prices: { stew: 6, ale: 2, bread: 4, lodging: 8, cheese: 6 },
      npcs: ['katelijne']
    },
    weavers: {
      name: 'Квартал ткачей',
      short: 'ткачи',
      desc: 'Узкие улицы; в окнах — станки, деревянные рамы с натянутой основой, стук и скрип слышны из каждого дома. На углу дом цеха с гербом над дверью. Пахнет шерстью, маслом и потом.',
      tags: ['work', 'city', 'crowd'],
      links: ['clothhall', 'fullers', 'market', 'belfry'],
      danger: 3,
      work: { pay: 34, name: 'подносить основу' },
      npcs: ['piter']
    },
    fullers: {
      name: 'Валяльни у канала',
      short: 'валяльни',
      desc: 'Канал, вода в нём бурая; вдоль берега сараи с водяными колёсами, внутри чаны, где сукно мнут и валяют. Воздух тяжёлый, кислый, с запахом мочи и глины. Работают молча и быстро.',
      tags: ['work', 'water', 'crowd'],
      links: ['weavers', 'dyeworks', 'wharf'],
      danger: 3,
      work: { pay: 28, name: 'крутить колесо' },
      npcs: ['koppen']
    },
    dyeworks: {
      name: 'Красильни',
      short: 'красильни',
      desc: 'Двор с чанами и решётками для сушки: марена, вайда, дубовая кора. Руки красильщиков до локтя синие и бурые. Пахнет едко и кисло, глаза щиплет.',
      tags: ['work', 'water'],
      links: ['fullers', 'wharf', 'weavers'],
      danger: 2,
      work: { pay: 30, name: 'мешать в чане' },
      npcs: ['hans']
    },
    belfry: {
      name: 'Колокольня и ратуша',
      short: 'ратуша',
      desc: 'Площадь перед высокой башней: колокол бьёт по часам и по тревоге. В ратуше заседает совет, у входа караул с алебардами, на стене — список запретов и печати.',
      tags: ['city', 'politics'],
      links: ['market', 'clothhall', 'weavers'],
      danger: 1,
      npcs: ['gillis']
    },
    gates: {
      name: 'Городские ворота',
      short: 'ворота',
      desc: 'Створки в каменной арке, надо рвом — подъёмный мост. У будки сборщик пошлины с дощечкой, за ним двое стражников. За воротами дорога и поля.',
      tags: ['city', 'danger', 'road'],
      links: ['wharf', 'market', 'country'],
      danger: 3,
      npcs: ['diederik', 'jan']
    },
    begijnhof: {
      name: 'Бегинаж',
      short: 'бегинаж',
      desc: 'Тихий двор за белой стеной: домики с зелёными ставнями, колодец, огород. Женщины в серых платьях и белых платах ходят молча, кто-то метёт. Здесь дают хлеб и воду.',
      tags: ['shelter', 'quiet', 'water'],
      links: ['tavern', 'church'],
      danger: 0,
      prices: { lodging: 6 },
      npcs: ['aleid']
    },
    church: {
      name: 'Приходская церковь',
      short: 'церковь',
      desc: 'Каменные стены, стрельчатые окна, скамьи. Внутри прохладно и пахнет ладаном и мокрой шерстью. У входа нищие, у алтаря монах в серой рясе.',
      tags: ['quiet', 'rumor', 'shelter'],
      links: ['begijnhof', 'market', 'belfry'],
      danger: 1,
      npcs: ['willem']
    },
    country: {
      name: 'Дорога за воротами',
      short: 'дорога',
      desc: 'Мокрая дорога между полями, ветер, вороны. Вдалеке виселица на пригорке и тёмная полоса леса по краю.',
      tags: ['open', 'road', 'danger'],
      links: ['gates'],
      danger: 5,
      npcs: []
    }
  },

  /* ---------- Люди ---------- */
  npcs: {
    wouter: {
      name: 'Вутер',
      role: 'артельщик грузчиков',
      desc: 'Лет сорок, кожаный передник, палка для счёта тюков и для спин. Говорит коротко, не повышая голоса.',
      attitude: -10,
      knows: ['кто платит за разгрузку', 'где ночуют без денег'],
      wants: ['чтобы чужаки не сбивали плату', 'чтобы артель не голодала'],
      place: 'wharf'
    },
    lieven: {
      name: 'Ливен',
      role: 'суконный маклер',
      desc: 'Тридцать с небольшим, чистые руки, вощёная дощечка на ремешке. Пахнет чернилами, а не рыбой.',
      attitude: 0,
      knows: ['цены на сукно', 'какие корабли ждут', 'что говорят за морем'],
      wants: ['комиссию', 'надёжного человека', 'чтобы не придрался цех'],
      place: 'clothhall'
    },
    john: {
      name: 'Джон',
      role: 'английский купец',
      desc: 'Лет пятьдесят, широкий, в хорошем сукне, но с грязными сапогами. Считает вслух и не доверяет весам.',
      attitude: 0,
      knows: ['шерсть', 'счёт и весы', 'свои цены'],
      wants: ['хорошую шерсть', 'без лишних пошлин'],
      place: 'clothhall'
    },
    katelijne: {
      name: 'Кателине',
      role: 'хозяйка таверны',
      desc: 'Лет сорок пять, руки в муке, голос как ворон. Считает всё: кружки, денье, людей.',
      attitude: 0,
      knows: ['кто ночует и не платит', 'что говорят за столом'],
      wants: ['плату вперёд', 'чтобы не было драки у очага'],
      place: 'tavern'
    },
    piter: {
      name: 'Питер',
      role: 'мастер-ткач',
      desc: 'Худой, сутулый, пальцы в мозолях от основы. Говорит о шерсти так, будто это живое.',
      attitude: -5,
      knows: ['сколько стоит шерсть', 'что затевают валяльщики'],
      wants: ['дешёвую шерсть', 'порядок в цехе'],
      place: 'weavers'
    },
    koppen: {
      name: 'Коппен',
      role: 'валяльщик',
      desc: 'Молодой, широкий, руки в бурых пятнах. Смотрит на ткачей, как на должников.',
      attitude: -15,
      knows: ['где вода глубже', 'кто не платит цеху'],
      wants: ['работу', 'чтобы ткачи не задирали нос'],
      place: 'fullers'
    },
    hans: {
      name: 'Ханс',
      role: 'красильщик',
      desc: 'Средних лет, до локтя синие руки, глаза красные от едкого пара.',
      attitude: 0,
      knows: ['какой цвет в цене', 'где берут кору и марену'],
      wants: ['своих денег', 'чтобы не отравляли воду выше по каналу'],
      place: 'dyeworks'
    },
    gillis: {
      name: 'Гиллис',
      role: 'член городского совета',
      desc: 'Полный, в тёмном сукне с меховой оторочкой; перстень с печатью на указательном пальце.',
      attitude: -15,
      knows: ['кто платит налог', 'что решает совет'],
      wants: ['порядка', 'чтобы граф не лез в дела города'],
      place: 'belfry'
    },
    diederik: {
      name: 'Дидерик',
      role: 'сборщик пошлины',
      desc: 'Сухой, аккуратный, с дощечкой и стилусом. Улыбается только когда пишет.',
      attitude: -20,
      knows: ['сколько стоит вход', 'кого пропускают без записи'],
      wants: ['свою долю', 'чтобы всё было по записи'],
      place: 'gates'
    },
    jan: {
      name: 'Ян',
      role: 'сержант стражи',
      desc: 'Лет тридцать, кожаный колет, алебарда, взгляд человека, которому часто врут.',
      attitude: -10,
      knows: ['кого вчера брали', 'где стоят посты'],
      wants: ['взятку', 'тишины', 'чтобы не было драки на его смене'],
      place: 'gates'
    },
    aleid: {
      name: 'Алейд',
      role: 'бегинка',
      desc: 'Лет шестьдесят, серое платье, белый плат, руки в трещинах от воды. Смотрит прямо и не отводит глаз.',
      attitude: 5,
      knows: ['кто даёт хлеб', 'что говорят в церкви'],
      wants: ['покоя', 'чтобы чужаков не обижали'],
      place: 'begijnhof'
    },
    willem: {
      name: 'Виллем',
      role: 'монах-францисканец',
      desc: 'Худой, босой, в латаной рясе. Говорит тихо, но слышно далеко.',
      attitude: 0,
      knows: ['латынь', 'кто в городе беден'],
      wants: ['милостыни для бедных', 'чтобы не было бунта'],
      place: 'church'
    },
    griet: {
      name: 'Гриет',
      role: 'торговка рыбой',
      desc: 'Крепкая, в фартуке поверх юбки, руки красные от холодной воды, весы всегда под рукой.',
      attitude: 0,
      knows: ['какая рыба свежая', 'кто не платит за место'],
      wants: ['продать до полудня', 'чтобы не придирались к весу'],
      place: 'market'
    }
  },

  /* ---------- Цены (денье) ---------- */
  prices: {
    bread: 4, stew: 6, ale: 2, cheese: 6, salt: 8, fish: 5, grain: 12,
    wool: 40, cloth: 180, lodging: 8, entry: 1, cloak: 90, shoes: 30,
    cord: 6, flour: 14, fuel: 8
  },

  /* ---------- Ремесло: что можно производить ---------- */
  recipes: {
    bread: {
      name: 'Хлеб',
      inputs: { flour: 2, fuel: 1 },
      hours: 3,
      out: { bread: 10 },
      skill: 'craft',
      need: 3,
      note: 'Печь истопить заранее; пока разгорается, муку просеять и замесить.'
    },
    cloth: {
      name: 'Сукно',
      inputs: { wool: 2, fuel: 1 },
      hours: 8,
      out: { cloth: 1 },
      skill: 'craft',
      need: 4,
      note: 'Нужен станок и место под него; на чужом станке работать не дадут.'
    },
    fuel: {
      name: 'Дрова',
      inputs: {},
      hours: 2,
      out: { fuel: 3 },
      skill: 'strength',
      need: 2,
      note: 'Хворост за воротами: связка за связкой, пока не стемнеет.'
    }
  },

  /* ---------- Земля (открывается позже) ---------- */
  realmTemplate: {
    treasury: 0,
    legitimacy: 40,
    unrest: 12,
    taxRate: 10,
    army: 0,
    provinces: [
      { id: 'prigorod', name: 'Пригород', pop: 5000, grain: 2, unrest: 12, garrison: 6, roads: 2 },
      { id: 'zarechye', name: 'Заречье', pop: 6000, grain: 2, unrest: 10, garrison: 8, roads: 2 },
      { id: 'verhniy', name: 'Верхний город', pop: 9000, grain: 1, unrest: 14, garrison: 12, roads: 1 },
      { id: 'poima', name: 'Пойма', pop: 4000, grain: 3, unrest: 8, garrison: 5, roads: 1 },
      { id: 'les', name: 'Лесной край', pop: 3000, grain: 1, unrest: 18, garrison: 4, roads: 0 }
    ]
  },

  /* ---------- Мир: слухи и новости ---------- */
  news: [
    'На пристани говорят, что шерсть снова подорожала: два корабля не пришли.',
    'Ближе к ратуше шепчутся, что граф опять требует денег на войну.',
    'В валяльнях недовольны: цех поднял взнос, а работы меньше.',
    'Старуха у церкви сказала, что ночью будет дождь и вода поднимется.',
    'Мальчишка уверяет, что в тюках на пристани ночует человек без имени.',
    'Купец из-за моря хвастался, что продал всё сукно за день.'
  ],

  /* ---------- Что видно при осмотре местности ---------- */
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
  }
};

/* ============================================================
   МИРЫ СЦЕНАРИЯ (docs/SCENARIO.md §3, §4)
   Канон выше — не шаблон: он навсегда замирает в CANON, а рабочие
   таблицы DATA можно заменить через DATA.applyWorld(). defaultWorld()
   всегда возвращает именно канон, чем бы ни был занят DATA сейчас.
   ============================================================ */
(() => {
  const CANON_WV = 'cloth-town-1';
  const CANON_TITLE = 'Хроника';

  // Снимок ссылок на исходные таблицы. applyWorld() заменяет свойства DATA,
  // а не мутирует объекты, поэтому канон остаётся доступен без копии.
  const CANON = {
    start: DATA.start,
    intro: DATA.intro,
    places: DATA.places,
    npcs: DATA.npcs,
    prices: DATA.prices,
    news: DATA.news,
    landmarks: DATA.landmarks,
    recipes: DATA.recipes,
    realmTemplate: DATA.realmTemplate
  };

  const PRICE_KEYS = ['bread', 'stew', 'ale', 'cheese', 'salt', 'fish', 'grain',
    'wool', 'cloth', 'lodging', 'entry', 'cloak', 'shoes', 'cord', 'flour', 'fuel'];
  const ID_RE = /^[a-z0-9-]{2,20}$/;

  // §3: запрещённые слова эпохи в отображаемых строках.
  // Семантика как у сервера (tools/scenario.py, validate_world):
  //  - русские корни ловятся от НАЧАЛА слова (иначе «человек» внутри «век» и
  //    «приметы» внутри «рим» дают ложные срабатывания);
  //  - XIV/XV — отдельными латинскими токенами;
  //  - четырёхзначный год не год, если сразу за ним «день…» («1200 денье»).
  const AGE_ROOT_RE = /(?:^|[^а-яёa-z])(?:век|эпох|античн|средневек|столети|рим|фландр|фламанд|гент|брюгге|графств|герцогств)/i;
  const AGE_LATIN_RE = /(?:^|[^a-z])(?:xiv|xv)(?![a-z])/i;
  const AGE_YEAR_RE = /\b1[0-9]{3}\b/g;

  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const isStr = v => typeof v === 'string';
  const isNum = v => typeof v === 'number' && isFinite(v);
  const isId = v => isStr(v) && ID_RE.test(v);
  const textLen = s => String(s == null ? '' : s).trim().length;
  const clone = v => JSON.parse(JSON.stringify(v));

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
    return AGE_ROOT_RE.test(t) || AGE_LATIN_RE.test(t) || yearHit(t);
  }

  /* ---------- канонические таблицы ---------- */
  function canonData() {
    return {
      start: clone(CANON.start),
      intro: clone(CANON.intro),
      places: clone(CANON.places),
      npcs: clone(CANON.npcs),
      prices: clone(CANON.prices),
      news: clone(CANON.news),
      landmarks: clone(CANON.landmarks),
      recipes: clone(CANON.recipes),
      realmTemplate: clone(CANON.realmTemplate)
    };
  }

  function defaultWorld() {
    return {
      v: 1,
      wv: CANON_WV,
      title: CANON_TITLE,
      scenario: null,
      data: canonData()
    };
  }

  /* ---------- валидатор §3 ---------- */
  // Пресет — только сам канон (scenario === null и его wv). Он старше лимитов §3
  // (12 мест, 13 людей, 6 абзацев интро, 6 новостей, у рынка 6 выходов, у country
  // одна связь). Сгенерированные миры (scenario задан) проверяются строго по §3.
  function isPresetWorld(world) {
    return world.scenario == null && world.wv === CANON_WV;
  }

  function limitsFor(world) {
    if (isPresetWorld(world)) {
      return { placesMin: 6, placesMax: 16, npcMin: 6, npcMax: 20, linksMin: 1, linksMax: 8, introMax: 8, newsMin: 6, newsMax: 12 };
    }
    return { placesMin: 6, placesMax: 10, npcMin: 6, npcMax: 12, linksMin: 2, linksMax: 4, introMax: 4, newsMin: 8, newsMax: 12 };
  }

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
  // проверяется и копируется до первой записи.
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

    Object.keys(next).forEach(k => { DATA[k] = next[k]; });
    DATA.worldVersion = String(world.wv);
    return { ok: true, issues: [] };
  }

  /* ---------- снимок текущего мира (§4) ---------- */
  function worldSnapshot() {
    return {
      v: 1,
      wv: DATA.worldVersion,
      title: DATA.title,
      scenario: null,
      data: {
        start: clone(DATA.start),
        intro: clone(DATA.intro),
        places: clone(DATA.places),
        npcs: clone(DATA.npcs),
        prices: clone(DATA.prices),
        news: clone(DATA.news),
        landmarks: clone(DATA.landmarks),
        recipes: clone(DATA.recipes),
        realmTemplate: clone(DATA.realmTemplate)
      }
    };
  }

  Object.assign(DATA, { defaultWorld, checkWorld, applyWorld, worldSnapshot });
})();
