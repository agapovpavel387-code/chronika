/* ============================================================
   05. ГОЛОС
   Офлайн: сборка прозы из фактов хода (движок уже всё посчитал).
   Онлайн: тот же набор фактов отдаётся модели — она только описывает,
   но не меняет числа и не выдумывает события.
   Все шаблоны — в словаре модуля (docs/I18N.md §5): RU-строки прежние,
   EN — литературный перевод; факты приходят уже на языке игры.
   ============================================================ */
const NARR = (() => {
  I18N.add({
    en: {
      'narr.lead.look': 'You stand and look.|You look around without moving from the spot.',
      'narr.lead.move': 'You walk without asking the way.|Your feet carry you on.',
      'narr.lead.talk': 'You turn to him.|You try to speak.',
      'narr.lead.take': 'You bend down.|You reach out a hand.',
      'narr.lead.offer': 'You take the thing out and show it.|You hold it out on your palm.',
      'narr.lead.work': 'Until evening it is sacks and boards.|The work begins at once, without talk.',
      'narr.lead.eat': 'Food.|You eat.',
      'narr.lead.buy': 'You take out coins.|The bargaining is short.',
      'narr.lead.sell': 'You lay out your goods.|You look for someone who needs this.',
      'narr.lead.rest': 'You look for a place to lie down.|Sleep.',
      'narr.lead.craft': 'You set to the work.|The work goes slowly, but it goes.',
      'narr.lead.flee': 'You run.|You lunge aside.',
      'narr.lead.fight': 'You strike first.|A fight.',
      'narr.lead.hide': 'You withdraw into the shadow.|You sit where you will not catch the eye.',
      'narr.lead.manage': 'A business demands a reckoning.|You count.',
      'narr.lead.govern': 'Power is a reckoning and people.|You look at the figures, and at the backs behind them.',
      'narr.lead.react': 'The words come out on their own.|You speak aloud — and hear it yourself.',
      'narr.lead.other': 'You are silent, and the world answers on its own.|Nothing happens — and that too is an event.',
      'narr.fail.work': 'You take up the sacks.',
      'narr.fail.talk': 'You open your mouth.',
      'narr.fail.eat': 'You look for something to eat.',
      'narr.fail.buy': 'You look for something to buy.',
      'narr.fail.sell': 'You look for a buyer.',
      'narr.fail.craft': 'You set to the work.',
      'narr.fail.rest': 'You look for a place to lie down.',
      'narr.arrive': 'Ahead — {place}.',
      'narr.people': 'Nearby: {list}.',
      'narr.say.attr': ' — {who}.',
      'narr.gain.money': 'The purse grows: {sum}.',
      'narr.gain.item': 'You now have {item}.',
      'narr.spend': '{sum} gone.',
      'narr.word': 'One word catches in the memory: “{word}”. Who says it is clear from the hand and the look.',
      'narr.tail.hunger': 'hungry',
      'narr.tail.thirst': 'your mouth is dry',
      'narr.tail.fatigue': 'you long to lie down',
      'narr.prompt.frames': 'You are the voice of this world in a historical simulation. The frame for this turn has already been painted: the setting, the light and the people are shown in the image. Do not describe the surroundings. Your work is a short, dry record: what the hero did, how it ended, what he now knows or feels in his body. Write in English, in the second person, in the present tense. One or two paragraphs, 30–60 words, short sentences. No landscapes, metaphors, similes, epithets or inner monologues. Do not name the age, the city or the country; do not change numbers or add new events, names or objects. Render the locals’ speech as unintelligible: sound, pace, gesture, face. Do not offer choices and do not ask questions.',
      'narr.prompt.free': 'You are the voice of this world in a historical simulation. The world is a northern trading town of the late Middle Ages, but the player does not know this: no dates, names of eras, explanations of “who this was”, or textbook references. Write in English, in the second person, in the present tense, 3–5 paragraphs, without lists or headings. There is no frame: the world exists only in your text, so you draw the setting — in detail, densely, bodily: light and cold, smells, sounds, the weight of things, the texture of walls, wet cloth, wood, hands. You receive the already calculated result of the turn. Do not change numbers, do not add new events, names or objects. If the facts say “3 deniers”, then it is three, no more. Render the speech of foreigners as unintelligible but intoned: “he speaks fast, with insistence”. Do not explain the rules of the game. Do not offer choices. Just the world, answering.',
      'narr.llm.result': 'TURN RESULT (JSON):',
      'narr.llm.action': 'Player action: ',
      'narr.llm.server': 'The server answered {status}{body}',
      'narr.llm.empty': 'The model returned nothing',
      'narr.llm.timeout': 'The model did not answer within 25 seconds',
      'narr.llm.down': 'The model server is unreachable. Check the address and whether the proxy is running (start.cmd or python server.py)',
      'narr.pack.mode.business': 'business',
      'narr.pack.mode.realm': 'realm',
      'narr.pack.mode.personal': 'personal'
    },
    ru: {
      'narr.lead.look': 'Вы стоите и смотрите.|Вы оглядываетесь, не двигаясь с места.',
      'narr.lead.move': 'Вы идёте, не спрашивая дороги.|Ноги несут вас дальше.',
      'narr.lead.talk': 'Вы поворачиваетесь к нему.|Вы пытаетесь заговорить.',
      'narr.lead.take': 'Вы наклоняетесь.|Вы протягиваете руку.',
      'narr.lead.offer': 'Вы достаёте вещь и показываете.|Вы протягиваете это на ладони.',
      'narr.lead.work': 'До вечера — мешки и настил.|Работа начинается сразу, без разговоров.',
      'narr.lead.eat': 'Еда.|Вы едите.',
      'narr.lead.buy': 'Вы достаёте монеты.|Торг короткий.',
      'narr.lead.sell': 'Вы выкладываете товар.|Вы ищете, кому это нужно.',
      'narr.lead.rest': 'Вы ищете, где лечь.|Сон.',
      'narr.lead.craft': 'Вы берётесь за работу.|Работа идёт медленно, но идёт.',
      'narr.lead.flee': 'Вы бежите.|Вы рвётесь в сторону.',
      'narr.lead.fight': 'Вы бьёте первым.|Драка.',
      'narr.lead.hide': 'Вы уходите в тень.|Вы садитесь так, чтобы не бросаться в глаза.',
      'narr.lead.manage': 'Дело требует счёта.|Вы считаете.',
      'narr.lead.govern': 'Власть — это счёт и люди.|Вы смотрите на цифры, за которыми стоят чужие спины.',
      'narr.lead.react': 'Слова выходят сами.|Вы говорите вслух — и слышите это сами.',
      'narr.lead.other': 'Вы молчите, и мир отвечает сам.|Ничего не происходит — и это тоже событие.',
      'narr.fail.work': 'Вы берётесь за мешки.',
      'narr.fail.talk': 'Вы открываете рот.',
      'narr.fail.eat': 'Вы ищете, чем перекусить.',
      'narr.fail.buy': 'Вы ищете, что купить.',
      'narr.fail.sell': 'Вы ищете покупателя.',
      'narr.fail.craft': 'Вы берётесь за работу.',
      'narr.fail.rest': 'Вы ищете, где лечь.',
      'narr.arrive': 'Впереди — {place}.',
      'narr.people': 'Рядом: {list}.',
      'narr.say.attr': ' — {who}.',
      'narr.gain.money': 'В кошеле прибавилось: {sum}.',
      'narr.gain.item': 'Теперь у вас есть {item}.',
      'narr.spend': 'Ушло {sum}.',
      'narr.word': 'Одно слово цепляется в память: «{word}». Кто его произносит — понятно по руке и взгляду.',
      'narr.tail.hunger': 'есть хочется',
      'narr.tail.thirst': 'во рту сухо',
      'narr.tail.fatigue': 'тянет лечь',
      'narr.prompt.frames': 'Ты — голос мира в исторической симуляции. Кадр хода уже нарисован: обстановку, свет и людей показывает изображение. Описывать окружение не нужно. Твоя работа — короткий сухой протокол: что герой сделал, чем это кончилось, что он теперь знает или чувствует телом. Пиши по-русски, во втором лице, в настоящем времени. Один-два абзаца, 30–60 слов, короткие фразы. Без пейзажей, метафор, сравнений, эпитетов и внутренних монологов. Не называй эпоху, город и страну; не меняй числа и не добавляй новых событий, имён и предметов. Речь местных передавай как непонятную: звучание, темп, жест, лицо. Не предлагай вариантов и не задавай вопросов.',
      'narr.prompt.free': 'Ты — голос мира в исторической симуляции. Мир — северный торговый город позднего Средневековья, но игрок этого не знает: никаких дат, названий эпох, пояснений «кто это был» и отсылок к учебникам. Пиши по-русски, во втором лице, в настоящем времени, 3–5 абзацев, без списков и заголовков. Кадра нет: мир существует только в твоём тексте, поэтому обстановку рисуешь ты — подробно, плотно, телесно: свет и холод, запахи, звуки, вес вещей, фактуру стен, мокрой ткани, дерева, рук. Ты получаешь уже рассчитанный результат хода. Не меняй числа, не добавляй новых событий, имён и предметов. Если в фактах сказано «3 денье» — значит три, не больше. Речь иноземцев передавай как непонятную, но интонированную: «он говорит быстро, с нажимом». Не объясняй правил игры. Не предлагай вариантов действий. Просто мир, который отвечает.',
      'narr.llm.result': 'РЕЗУЛЬТАТ ХОДА (JSON):',
      'narr.llm.action': 'Действие игрока: ',
      'narr.llm.server': 'Сервер ответил {status}{body}',
      'narr.llm.empty': 'Пустой ответ модели',
      'narr.llm.timeout': 'Модель не ответила за 25 секунд',
      'narr.llm.down': 'Сервер модели недоступен. Проверьте адрес и запущен ли прокси (start.cmd или python server.py)',
      'narr.pack.mode.business': 'производство',
      'narr.pack.mode.realm': 'государство',
      'narr.pack.mode.personal': 'личный'
    }
  });

  const S = () => DB.state;
  const t = (k, v) => I18N.t(k, v);

  const LEAD_INTENTS = ['look', 'move', 'talk', 'take', 'offer', 'work', 'eat', 'buy', 'sell',
    'rest', 'craft', 'flee', 'fight', 'hide', 'manage', 'govern', 'react', 'other'];

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function linesOf(key) {
    const raw = t(key);
    if (!raw || raw.indexOf(key) === 0) return [t('narr.lead.other').split('|')[0]];
    return String(raw).split('|').filter(Boolean);
  }

  function leadFor(intent) {
    return linesOf('narr.lead.' + (LEAD_INTENTS.indexOf(intent) >= 0 ? intent : 'other'));
  }

  function failLeadFor(intent) {
    const key = 'narr.fail.' + intent;
    const raw = t(key);
    return raw && raw.indexOf(key) !== 0 ? raw : '';
  }

  // «денье» не склоняется: 1 денье, 3 денье, 25 денье
  function pluralMoney(s) { return String(s); }

  function compose(res) {
    const st = S();
    const out = [];
    let buf = [];

    const lead = ENG.pick(leadFor(res.intent), res.text + st.clock.day);
    const failLead = failLeadFor(res.intent);
    buf.push(res.tier === 'fail' && failLead ? failLead : lead);

    let said = 0;
    res.facts.forEach(f => {
      switch (f.t) {
        case 'arrive':
          buf.push(t('narr.arrive', { place: String(f.text).toLowerCase() }));
          break;
        case 'place':
          buf.push(f.text);
          break;
        case 'detail':
          buf.push(cap(f.text) + '.');
          break;
        case 'people':
          buf.push(t('narr.people', { list: f.list.join('; ') }));
          break;
        case 'say': {
          said++;
          const bits = String(f.text).split(' — ');
          const quote = bits.shift();
          if (buf.length) { out.push(buf.join(' ')); buf = []; }
          out.push('— ' + quote + (said === 1 ? t('narr.say.attr', { who: f.who }) : ''));
          if (bits.length) out.push(cap(bits.join(' — ')));
          break;
        }
        case 'gain':
          if (I18N.lang() === 'en' ? /\bdeniers?\b/i.test(f.text) : /денье/.test(f.text)) {
            buf.push(t('narr.gain.money', { sum: pluralMoney(f.text) }));
          } else {
            buf.push(t('narr.gain.item', { item: String(f.text).toLowerCase() }));
          }
          break;
        case 'spend':
          buf.push(t('narr.spend', { sum: pluralMoney(f.text) }));
          break;
        case 'note':
          buf.push(f.text);
          break;
        case 'read':
          buf.push(f.text);
          break;
        case 'word':
          buf.push(t('narr.word', { word: f.text }));
          break;
        case 'warn':
          out.push(buf.join(' '));
          buf = [];
          out.push('! ' + f.text);
          break;
        case 'danger':
          out.push(buf.join(' '));
          buf = [];
          out.push('!! ' + f.text);
          break;
        default:
          buf.push(f.text);
      }
    });

    if (buf.length) out.push(buf.join(' '));

    // время и тело — короткой строкой, чтобы игрок видел цену каждого действия
    const h = st.hero.needs;
    const tail = [];
    if (h.hunger < 30) tail.push(t('narr.tail.hunger'));
    if (h.thirst < 30) tail.push(t('narr.tail.thirst'));
    if (h.fatigue < 30) tail.push(t('narr.tail.fatigue'));
    if (st.hero.conditions.length) tail.push(st.hero.conditions.join(', '));
    if (tail.length) out.push('*' + tail.join('; ') + '.*');

    return { paragraphs: out.filter(Boolean), tier: res.tier };
  }

  /* ---------- Не используется в основном режиме ----------
     Рассказчик теперь живой, через мост turn.json / reply.json.
     Функции оставлены как аварийный путь, если понадобится прямой API-ключ. */
  function pack(res) {
    const st = S();
    const pl = DATA.places[st.place];
    const here = ENG.npcsHere().map(p => ({ name: p.name, role: p.role, attitude: p.attitude }));
    return {
      время: ENG.clockLabel(),
      место: pl.name,
      люди_рядом: here,
      тело: st.hero.needs,
      состояние: st.hero.conditions,
      деньги_денье: Math.round(st.hero.money.deniers),
      вещи: st.hero.inv.map(i => i.name + ' ×' + i.qty),
      масштаб: ENG.modeLabel(),
      режим: st.business ? t('narr.pack.mode.business') : (st.realm ? t('narr.pack.mode.realm') : t('narr.pack.mode.personal')),
      факты_хода: res.facts.map(f => f.t === 'say' ? (f.who + ': «' + f.text + '»') : (f.list ? f.list.join('; ') : f.text)),
      исход: res.tier,
      последние_записи: st.log.slice(-4).map(l => (l.paras || []).join(' ')).join(' | ')
    };
  }

  // Два вида игры: с кадром — сухо, без кадра — литературно.
  function systemPrompt(frames) {
    return t(frames ? 'narr.prompt.frames' : 'narr.prompt.free');
  }

  async function llm(res, cfg) {
    const body = {
      model: cfg.model,
      temperature: 0.85,
      max_tokens: 700,
      messages: [
        { role: 'system', content: systemPrompt(cfg && cfg.frames) },
        {
          role: 'user',
          content: t('narr.llm.result') + '\n' + JSON.stringify(pack(res), null, 1) +
            '\n\n' + t('narr.llm.action') + res.text
        }
      ]
    };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const r = await fetch(cfg.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!r.ok) {
        const raw = await r.text().catch(() => '');
        throw new Error(t('narr.llm.server', { status: r.status, body: raw ? ': ' + raw.slice(0, 160) : '' }));
      }
      const j = await r.json();
      const text = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
      if (!text.trim()) throw new Error(t('narr.llm.empty'));
      return text.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
    } catch (e) {
      clearTimeout(timer);
      if (e.name === 'AbortError') throw new Error(t('narr.llm.timeout'));
      if (e instanceof TypeError || /fetch/i.test(e.message || '')) {
        throw new Error(t('narr.llm.down'));
      }
      throw e;
    }
  }

  return { compose, llm, pack, systemPrompt };
})();
