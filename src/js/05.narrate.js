/* ============================================================
   05. ГОЛОС
   Офлайн: сборка прозы из фактов хода (движок уже всё посчитал).
   Онлайн: тот же набор фактов отдаётся модели — она только описывает,
   но не меняет числа и не выдумывает события.
   ============================================================ */
const NARR = (() => {
  const S = () => DB.state;

  const LEADS = {
    look: ['Вы стоите и смотрите.', 'Вы оглядываетесь, не двигаясь с места.'],
    move: ['Вы идёте, не спрашивая дороги.', 'Ноги несут вас дальше.'],
    talk: ['Вы поворачиваетесь к нему.', 'Вы пытаетесь заговорить.'],
    take: ['Вы наклоняетесь.', 'Вы протягиваете руку.'],
    offer: ['Вы достаёте вещь и показываете.', 'Вы протягиваете это на ладони.'],
    work: ['До вечера — мешки и настил.', 'Работа начинается сразу, без разговоров.'],
    eat: ['Еда.', 'Вы едите.'],
    buy: ['Вы достаёте монеты.', 'Торг короткий.'],
    sell: ['Вы выкладываете товар.', 'Вы ищете, кому это нужно.'],
    rest: ['Вы ищете, где лечь.', 'Сон.'],
    craft: ['Вы берётесь за работу.', 'Работа идёт медленно, но идёт.'],
    flee: ['Вы бежите.', 'Вы рвётесь в сторону.'],
    fight: ['Вы бьёте первым.', 'Драка.'],
    hide: ['Вы уходите в тень.', 'Вы садитесь так, чтобы не бросаться в глаза.'],
    manage: ['Дело требует счёта.', 'Вы считаете.'],
    govern: ['Власть — это счёт и люди.', 'Вы смотрите на цифры, за которыми стоят чужие спины.'],
    react: ['Слова выходят сами.', 'Вы говорите вслух — и слышите это сами.'],
    other: ['Вы молчите, и мир отвечает сам.', 'Ничего не происходит — и это тоже событие.']
  };

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // «денье» не склоняется: 1 денье, 3 денье, 25 денье
  function pluralMoney(t) { return String(t); }

  function compose(res) {
    const st = S();
    const out = [];
    let buf = [];

    const lead = ENG.pick(LEADS[res.intent] || LEADS.other, res.text + st.clock.day);
    const failLead = {
      work: 'Вы берётесь за мешки.',
      talk: 'Вы открываете рот.',
      eat: 'Вы ищете, чем перекусить.',
      buy: 'Вы ищете, что купить.',
      sell: 'Вы ищете покупателя.',
      craft: 'Вы берётесь за работу.',
      rest: 'Вы ищете, где лечь.'
    };
    buf.push(res.tier === 'fail' && failLead[res.intent] ? failLead[res.intent] : lead);

    let said = 0;
    res.facts.forEach(f => {
      switch (f.t) {
        case 'arrive':
          buf.push('Впереди — ' + f.text.toLowerCase() + '.');
          break;
        case 'place':
          buf.push(f.text);
          break;
        case 'detail':
          buf.push(cap(f.text) + '.');
          break;
        case 'people':
          buf.push('Рядом: ' + f.list.join('; ') + '.');
          break;
        case 'say': {
          said++;
          const bits = String(f.text).split(' — ');
          const quote = bits.shift();
          if (buf.length) { out.push(buf.join(' ')); buf = []; }
          out.push('— ' + quote + (said === 1 ? ' — ' + f.who + '.' : ''));
          if (bits.length) out.push(cap(bits.join(' — ')));
          break;
        }
        case 'gain':
          buf.push(/денье/.test(f.text) ? 'В кошеле прибавилось: ' + pluralMoney(f.text) + '.' : 'Теперь у вас есть ' + f.text.toLowerCase() + '.');
          break;
        case 'spend':
          buf.push('Ушло ' + pluralMoney(f.text) + '.');
          break;
        case 'note':
          buf.push(f.text);
          break;
        case 'read':
          buf.push(f.text);
          break;
        case 'word':
          buf.push('Одно слово цепляется в память: «' + f.text + '». Кто его произносит — понятно по руке и взгляду.');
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
    if (h.hunger < 30) tail.push('есть хочется');
    if (h.thirst < 30) tail.push('во рту сухо');
    if (h.fatigue < 30) tail.push('тянет лечь');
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
      режим: st.business ? 'производство' : (st.realm ? 'государство' : 'личный'),
      факты_хода: res.facts.map(f => f.t === 'say' ? (f.who + ': «' + f.text + '»') : (f.list ? f.list.join('; ') : f.text)),
      исход: res.tier,
      последние_записи: st.log.slice(-4).map(l => (l.paras || []).join(' ')).join(' | ')
    };
  }

  // Два вида игры: с кадром — сухо, без кадра — литературно.
  function systemPrompt(frames) {
    if (frames) {
      return [
        'Ты — голос мира в исторической симуляции. Кадр хода уже нарисован: обстановку, свет и людей показывает изображение.',
        'Описывать окружение не нужно. Твоя работа — короткий сухой протокол: что герой сделал, чем это кончилось,',
        'что он теперь знает или чувствует телом. Пиши по-русски, во втором лице, в настоящем времени.',
        'Один-два абзаца, 30–60 слов, короткие фразы. Без пейзажей, метафор, сравнений, эпитетов и внутренних монологов.',
        'Не называй эпоху, город и страну; не меняй числа и не добавляй новых событий, имён и предметов.',
        'Речь местных передавай как непонятную: звучание, темп, жест, лицо. Не предлагай вариантов и не задавай вопросов.'
      ].join(' ');
    }
    return [
      'Ты — голос мира в исторической симуляции. Мир — северный торговый город позднего Средневековья, но игрок этого не знает:',
      'никаких дат, названий эпох, пояснений «кто это был» и отсылок к учебникам.',
      'Пиши по-русски, во втором лице, в настоящем времени, 3–5 абзацев, без списков и заголовков.',
      'Кадра нет: мир существует только в твоём тексте, поэтому обстановку рисуешь ты — подробно, плотно, телесно:',
      'свет и холод, запахи, звуки, вес вещей, фактуру стен, мокрой ткани, дерева, рук.',
      'Ты получаешь уже рассчитанный результат хода. Не меняй числа, не добавляй новых событий, имён и предметов.',
      'Если в фактах сказано «3 денье» — значит три, не больше.',
      'Речь иноземцев передавай как непонятную, но интонированную: «он говорит быстро, с нажимом».',
      'Не объясняй правил игры. Не предлагай вариантов действий. Просто мир, который отвечает.'
    ].join(' ');
  }

  async function llm(res, cfg) {
    const body = {
      model: cfg.model,
      temperature: 0.85,
      max_tokens: 700,
      messages: [
        { role: 'system', content: systemPrompt(cfg && cfg.frames) },
        { role: 'user', content: 'РЕЗУЛЬТАТ ХОДА (JSON):\n' + JSON.stringify(pack(res), null, 1) + '\n\nДействие игрока: ' + res.text }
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
        const t = await r.text().catch(() => '');
        throw new Error('Сервер ответил ' + r.status + (t ? ': ' + t.slice(0, 160) : ''));
      }
      const j = await r.json();
      const text = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
      if (!text.trim()) throw new Error('Пустой ответ модели');
      return text.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
    } catch (e) {
      clearTimeout(timer);
      if (e.name === 'AbortError') throw new Error('Модель не ответила за 25 секунд');
      if (e instanceof TypeError || /fetch/i.test(e.message || '')) {
        throw new Error('Сервер модели недоступен. Проверьте адрес и запущен ли прокси (start.cmd или python server.py)');
      }
      throw e;
    }
  }

  return { compose, llm, pack, systemPrompt };
})();
