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

  // Веб-альфа (08.web.js): запросы идут прямо в Pollinations через BYOP-виджет.
  // Без входа в этой вкладке игра честно остаётся офлайн: говорит движок.
  const webMode = () => (typeof HRONIKA_WEB !== 'undefined' && HRONIKA_WEB.active);
  const liveNarrator = () => settings.bridge && (!webMode() || HRONIKA_WEB.isConnected());

  /* ---------------- Индикатор сохранения ----------------
     Показываем только то, что действительно знаем: «на сервере» — лишь после
     ответа сервера; без сервера честно говорим, что мир живёт в браузере. */
  const SAVE_TEXT = {
    local: ['в браузере', 'Сохранено в этом браузере.'],
    pending: ['отправляю…', 'Отправляю состояние мира на сервер.'],
    synced: ['на сервере', 'Сервер подтвердил запись мира в project/memory.'],
    error: ['ошибка записи', 'Сервер ответил ошибкой: состояние сохранено только в этом браузере.'],
    offline: ['без сервера', 'Сервер недоступен: мир хранится только в этом браузере.']
  };

  function setSave(kind) {
    const el = $('saveState');
    if (!el) return;
    const it = SAVE_TEXT[kind] || SAVE_TEXT.local;
    el.setAttribute('data-state', kind);
    el.textContent = it[0];
    el.title = it[1];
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
    x.setAttribute('aria-label', 'Закрыть уведомление');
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
    if (/^data:image\//.test(name) || /^https?:\/\//.test(name)) return name;
    if (webMode()) return name; // на хостинге кадры приходят готовыми data:URL или именем из media/
    if (location.protocol === 'file:') return 'media/' + encodeURIComponent(name);
    return '/media/' + encodeURIComponent(name);
  }

  function entryHTML(e) {
    const stamp = '<div class="stamp"><b>д.' + e.day + '</b>' + String(e.hour).padStart(2, '0') + ':' + String(e.minute || 0).padStart(2, '0') + '</div>';
    const paras = (e.paras || []).map(p => {
      const m = /^\*(.+)\*$/.exec(p);
      return m ? '<p class="state">' + esc(m[1]) + '</p>' : '<p>' + esc(p) + '</p>';
    }).join('');
    let why = '';
    if (e.breakdown && e.breakdown.length) {
      why = '<details class="why"><summary>почему так вышло</summary><ul>' +
        e.breakdown.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul></details>';
    }
    const act = e.action
      ? '<p class="act"><span>Вы</span> ' + esc(e.action) + '</p>'
      : '';
    const frame = e.image
      ? '<figure class="frame"><div class="frame-box"><img alt="" src="' + mediaURL(e.image) + '">' +
        '<span class="frame-note">проявляется…</span></div>' +
        '<figcaption><span>' + esc(e.caption || '') + '</span>' +
        '<button class="linkish" type="button" data-retake="' + esc(e.image) + '">переснять</button></figcaption></figure>'
      : '';
    const sign = e.source
      ? '<div class="sign ' + e.source + '">' + (e.source === 'model' ? 'рассказчик' : 'движок') + (e.late ? ' · позже' : '') + '</div>'
      : '';
    return '<article class="entry ' + (e.kind || '') + '">' + stamp + act + paras + frame + why + sign + '</article>';
  }

  function scrollToEnd() {
    const box = $('chronicle');
    const last = box.lastElementChild;
    if (!last) return;
    try { last.scrollIntoView({ block: 'end' }); } catch (e) { box.scrollTop = box.scrollHeight; }
  }

  function renderChronicle() {
    const box = $('chronicle');
    const log = S().log;
    if (!log.length) {
      box.innerHTML = '<div class="empty-state"><strong>Пока пусто</strong>Мир ещё не сказал ни слова. Введите первое действие внизу.</div>';
      return;
    }
    box.innerHTML = log.map(entryHTML).join('');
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
          n.textContent = 'кадр не открылся';
          n.title = img.getAttribute('src') || '';
        }
      });
    });
    document.querySelectorAll('[data-retake]').forEach(b => {
      b.addEventListener('click', () => retake(b.getAttribute('data-retake')));
    });
  }

  async function retake(image) {
    const note = prompt('Что изменить в кадре? Можно оставить пустым.', '');
    if (note === null) return;
    try {
      const r = await fetch('/api/retake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: image, note: note })
      });
      if (!r.ok) throw new Error('сервер ' + r.status);
      const j = await r.json().catch(() => ({}));
      if (j && j.image) {
        const entry = S().log.find(x => x.image === image);
        if (entry) {
          entry.image = j.image;
          if (j.caption) entry.caption = j.caption;
          DB.save();
        }
        renderChronicle();
        toast('Кадр переснят');
      } else {
        toast('Попросил переснять — кадр придёт со следующим пингом');
      }
    } catch (e) {
      toast(webMode() ? 'Переснять не вышло: проверьте вход через Pollinations' : 'Переснять можно только через start.cmd', 'err');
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
    const word = w === 'storm' ? 'гроза' : w === 'cloud' ? 'облачно' : 'ясно';
    $('weather').textContent = word + ', ' + Math.round(S().world.temp) + '°';
    $('modeChip').textContent = ENG.modeLabel();
  }

  function renderNeeds() {
    const n = S().hero.needs;
    const rows = [
      ['Сыт', 'hunger'], ['Пит', 'thirst'], ['Отдохнул', 'fatigue'],
      ['Здоров', 'health'], ['Согрет', 'warmth'], ['Духом', 'mood']
    ];
    $('needs').innerHTML = rows.map(([lab, key]) => {
      const v = Math.round(n[key]);
      const warn = v < 30 ? ' warn' : '';
      return '<div class="gauge"><span class="lab">' + lab + '</span><span class="val">' + v + '</span>' +
        '<div class="track"><div class="fill' + warn + '" style="width:' + Math.max(0, Math.min(100, v)) + '%"></div></div></div>';
    }).join('');
    const conds = S().hero.conditions.concat(S().hero.wounds.map(w => w.name));
    $('conditionHint').textContent = conds.length ? 'Состояния: ' + conds.join(', ') : 'Ничего не болит. Пока.';
  }

  function renderInv() {
    const inv = S().hero.inv;
    $('inv').innerHTML = inv.length
      ? inv.map(i => '<li><span>' + esc(i.name) + (i.note ? ' <em>' + esc(i.note) + '</em>' : '') + '</span><span class="n">' + i.qty + '</span></li>').join('')
      : '<li><span class="empty">Пусто</span></li>';
    $('money').textContent = Math.round(S().hero.money.deniers);
  }

  function renderKnow() {
    const k = S().knowledge;
    const met = Object.values(S().people).filter(p => p.met);
    const block = (lab, arr, empty) =>
      '<div class="k-block"><div class="k-lab">' + lab + '</div>' +
      (arr.length ? arr.map(x => esc(x)).join('<br>') : '<span class="empty">' + empty + '</span>') + '</div>';
    $('know').innerHTML =
      block('Слова', k.words, 'ни одного') +
      block('Люди', met.map(p => p.name + ' — ' + p.role), 'никого') +
      block('Услышано', k.rumors.slice(0, 3), 'ничего');
  }

  function renderPanel() {
    const st = S();
    const mode = ENG.mode();
    const panel = $('panel');
    let html = '';

    if (st.dead) {
      panel.innerHTML = '<div class="panel-head"><h2>Запись окончена</h2></div>' +
        '<p class="note" style="color:#c4735d">Тело не выдержало. Так заканчиваются такие истории чаще, чем хочется: без злодея, без подвига — просто вода кончилась раньше, чем вы дошли до неё.</p>' +
        '<div class="panel-actions"><button class="chip" data-act="snapshots">Вернуться к снимку</button>' +
        '<button class="chip" data-act="restart">Начать заново</button></div>';
      panel.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
        if (b.getAttribute('data-act') === 'restart') {
          if (!confirm('Начать новую запись? Текущая будет стёрта.')) return;
          DB.reset(); seedIntro(); renderAll(); renderChronicle(); return;
        }
        openModal('Снимки', snapshotsHTML());
        bindSnapshots();
      }));
      $('action').disabled = true;
      $('send').disabled = true;
      $('action').placeholder = 'Запись окончена';
      return;
    }

    if (mode === 'workshop' && st.business) {
      const b = st.business;
      const t = MODES.TYPES[b.type];
      const base = st.world.prices[t.out] || t.basePrice;
      const demand = Math.round(t.demand * Math.max(0.25, Math.min(1.7, 1 / Math.pow(b.price / base, 1.6))) * (st.world.marketDay ? 1.5 : 1));
      html += '<div class="panel-head"><h2>Производство</h2><span class="small">' + esc(b.name) + '</span></div>';
      html += '<div class="badge">смена считается на закате</div>';
      html += '<div class="kv">' +
        '<span>Работников</span><b>' + b.workers + '</b>' +
        '<span>Цена за штуку</span><b>' + b.price + '</b>' +
        '<span>Спрос в день</span><b>' + demand + '</b>' +
        '<span>Касса</span><b>' + Math.round(b.cash) + '</b>' +
        '<span>Склад</span><b>' + Object.keys(b.stock).filter(k => b.stock[k] > 0).map(k => k + ': ' + Math.round(b.stock[k])).join(', ') || 'пусто' + '</b>' +
        '</div>';
      html += '<div class="panel-actions">' +
        '<button class="chip" data-cmd="закупить 4">Закупить сырьё</button>' +
        '<button class="chip" data-cmd="произвести">Произвести</button>' +
        '<button class="chip" data-cmd="нанять работника">Нанять</button>' +
        '<button class="chip" data-cmd="цена ' + (b.price + 0.5) + '">Поднять цену</button>' +
        '</div>';
      if (b.ledger.length) {
        html += '<table class="ledger"><thead><tr><th>День</th><th>Сделано</th><th>Продано</th><th class="n">Касса</th></tr></thead><tbody>' +
          b.ledger.slice(0, 6).map(l => '<tr><td>' + l.day + '</td><td>' + l.made + '</td><td>' + l.sold + '</td><td class="n ' + (l.cash >= 0 ? 'pos' : 'neg') + '">' + Math.round(l.cash) + '</td></tr>').join('') +
          '</tbody></table>';
      } else {
        html += '<p class="note">Первая смена ещё не закрыта. Деньги считаются на закате: сырьё, порча, плата работнику, аренда.</p>';
      }
      if (b.warnDebt) html += '<p class="note" style="color:#c4735d">Касса в минусе: платить нечем, работник ворчит.</p>';
    } else if (st.realm) {
      const r = st.realm;
      html += '<div class="panel-head"><h2>Государство</h2><span class="small">месяц ' + r.month + '</span></div>';
      html += '<div class="kv">' +
        '<span>Казна</span><b>' + Math.round(r.treasury) + '</b>' +
        '<span>Налог</span><b>' + r.taxRate + '%</b>' +
        '<span>Смута</span><b>' + Math.round(r.unrest) + '</b>' +
        '<span>Легитимность</span><b>' + Math.round(r.legitimacy) + '</b>' +
        '<span>Войско</span><b>' + r.army + '</b>' +
        '</div>';
      if (r.lastMonth) {
        html += '<p class="note">За месяц: +' + r.lastMonth.income + ' сборов, −' + r.lastMonth.upkeep + ' содержания.</p>';
      }
      html += '<table class="ledger"><thead><tr><th>Земля</th><th>Люди</th><th>Смута</th><th class="n">Гарнизон</th></tr></thead><tbody>' +
        r.provinces.map(p => '<tr><td>' + esc(p.name) + '</td><td>' + p.pop + '</td><td>' + Math.round(p.unrest) + '</td><td class="n">' + p.garrison + '</td></tr>').join('') +
        '</tbody></table>';
      html += '<div class="panel-actions">' +
        '<button class="chip" data-cmd="налог 15">Налог 15%</button>' +
        '<button class="chip" data-cmd="набрать 100 воинов">Набрать воинов</button>' +
        '<button class="chip" data-cmd="дорога в Остии">Дорога</button>' +
        '<button class="chip" data-cmd="поход">Поход</button>' +
        '</div>';
    } else if (mode === 'trade') {
      const p = st.world.prices;
      html += '<div class="panel-head"><h2>Оборот</h2><span class="small">рынок</span></div>';
      html += '<div class="kv"><span>Кошель</span><b>' + Math.round(st.hero.money.deniers) + '</b><span>День</span><b>' + st.clock.day + '</b></div>';
      html += '<table class="ledger"><thead><tr><th>Товар</th><th class="n">Цена</th></tr></thead><tbody>' +
        '<tr><td>Хлеб</td><td class="n">' + p.bread.toFixed(1) + '</td></tr>' +
        '<tr><td>Похлёбка</td><td class="n">' + (p.stew || 2) + '</td></tr>' +
        '<tr><td>Вино, кружка</td><td class="n">' + (p.wine_cup || 2) + '</td></tr>' +
        '<tr><td>Ночлег</td><td class="n">' + (p.lodging || 3) + '</td></tr>' +
        '</tbody></table>';
      html += '<p class="note">Денег хватает, чтобы не думать только о еде. Пора открывать дело: пекарню или мастерскую.</p>';
      html += '<div class="panel-actions"><button class="chip" data-cmd="открыть пекарню">Открыть пекарню</button><button class="chip" data-cmd="открыть мастерскую сетей">Мастерская</button></div>';
    } else {
      html += '<div class="panel-head"><h2>Выживание</h2><span class="small">день ' + st.clock.day + '</span></div>';
      html += '<p class="note">Пока считается только одно: дожить до следующего дня. Работа на пристани, вода, еда, место, где лечь.</p>';
      html += '<div class="kv"><span>Голод</span><b>' + Math.round(100 - st.hero.needs.hunger) + '</b><span>Жажда</span><b>' + Math.round(100 - st.hero.needs.thirst) + '</b></div>';
      html += '<div class="panel-actions">' +
        '<button class="chip" data-cmd="идти на пристань и просить работу">Искать работу</button>' +
        '<button class="chip" data-cmd="найти воду и напиться">Вода</button>' +
        '<button class="chip" data-cmd="идти в таверну и поесть">Еда</button>' +
        '</div>';
      html += '<p class="note">Каждое действие съедает время. Чем дольше вы без еды и воды, тем хуже идут дела.</p>';
    }

    // новости дня — общие для всех режимов
    const news = st.world.news.slice(0, 2);
    if (news.length) {
      html += '<div class="panel-head" style="margin-top:18px"><h2>На улице говорят</h2></div>' +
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
      'осмотреться', 'сказать ему несколько слов', 'отступить к воде'
    ];
    const byPlace = {
      wharf: ['просить работу у артельщика', 'заговорить с грузчиком'],
      clothhall: ['заговорить с маклером', 'посмотреть на сукно'],
      market: ['купить хлеба', 'спросить торговку о ценах'],
      tavern: ['заказать похлёбку', 'спросить хозяйку о ночлеге'],
      weavers: ['просить работу у ткача', 'посмотреть на станок'],
      fullers: ['наняться крутить колесо', 'спросить про воду'],
      dyeworks: ['наняться в красильню', 'спросить про краску'],
      gates: ['спросить у стражника дорогу', 'пройти за ворота'],
      belfry: ['посмотреть на ратушу', 'заговорить с советником'],
      church: ['заговорить с монахом', 'попросить хлеба'],
      begijnhof: ['попросить воды', 'спросить о ночлеге'],
      country: ['идти по дороге', 'осмотреться на поле']
    };
    const extra = byPlace[st.place] || [];
    const chips = extra.concat(base).slice(0, 5);
    $('chips').innerHTML = chips.map(c => '<button class="chip" type="button" data-cmd="' + esc(c) + '">' + esc(c) + '</button>').join('');
    $('chips').querySelectorAll('[data-cmd]').forEach(b => {
      b.addEventListener('click', () => submit(b.getAttribute('data-cmd')));
    });
  }

  function renderAll() {
    renderClock(); renderNeeds(); renderInv(); renderKnow(); renderPanel(); renderChips();
  }

  /* ---------------- Ход ---------------- */
  function setBusy(v) {
    busy = v;
    $('send').disabled = v;
    $('action').disabled = v;
    $('send').textContent = v ? 'Мир отвечает' : 'Записать';
  }

  async function submit(text) {
    if (busy) return;
    if (S().dead) { toast('Запись окончена: начните заново или вернитесь к снимку', 'warn'); return; }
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
    pend.innerHTML = '<div class="stamp"><b>д.' + S().clock.day + '</b>' + String(S().clock.hour).padStart(2, '0') + ':' + String(S().clock.minute).padStart(2, '0') + '</div>' +
      '<p class="pending">ход у рассказчика<span class="dots"></span> <button class="linkish" type="button" data-cancel>сказать самому</button></p>';
    box.appendChild(pend);
    scrollToEnd();
    const cancelBtn = pend.querySelector('[data-cancel]');
    if (cancelBtn) cancelBtn.addEventListener('click', () => {
      cancelled = true;
      try { ctl.abort(); } catch (e) { /* уже отменено */ }
      const line = pend.querySelector('.pending');
      if (line) line.textContent = 'говорит движок';
    });

    const turnId = 'd' + S().clock.day + '-' + Date.now().toString(36);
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
          toast('Рассказчик нарушил правила мира — текст заменён движком', 'warn');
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
      toast('Поздний ответ рассказчика не прошёл проверку — оставлен текст движка', 'warn');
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
          toast('Рассказчик ответил — запись обновлена');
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
        toast('Рассказчик ответил — последняя запись обновлена');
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
        inv: st.hero.inv.map(i => i.name + ' ×' + i.qty),
        conditions: st.hero.conditions,
        business: st.business ? { name: st.business.name, workers: st.business.workers, price: st.business.price } : null,
        realm: st.realm ? { provinces: st.realm.provinces.length, treasury: Math.round(st.realm.treasury) } : null
      },
      full: JSON.parse(DB.exportJSON()),
      wantImage: !!draw,
      frames: !!draw,
      history: st.log.slice(-6).map(e => ({
        штамп: 'д.' + e.day + ' ' + String(e.hour).padStart(2, '0') + ':' + String(e.minute || 0).padStart(2, '0'),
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
            else if (ir.data && ir.data.error) toast('Кадр не вышел: ' + ir.data.error, 'warn');
          } catch (e) {
            toast('Кадр не вышел: сервер не ответил', 'warn');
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
        const msg = (r.data && r.data.error) || ('сервер ответил ' + r.status);
        toast('Рассказчик: ' + msg, 'warn');
        return null;   // сервер жив, но модель не ответила — движок не ждём
      }
    } catch (e) {
      if (opts.cancelled && opts.cancelled()) return null;
      if (webMode()) {
        toast('Рассказчик не ответил — говорит движок', 'warn');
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
      if (!r.ok) throw new Error('сервер ' + r.status);
    } catch (e) {
      if (!bridgeWarned) {
        toast('Рассказчик не подключён: говорит движок. Нужен start.cmd', 'warn');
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
      if (line && Date.now() - started > 15000) line.firstChild.textContent = 'рассказчик ещё пишет';
    }
    return null;
  }

  /* ---------------- Модальные окна ---------------- */
  function openModal(title, html) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = html;
    $('modal').hidden = false;
    const first = $('modalBody').querySelector('input,button,select,textarea');
    if (first) first.focus();
  }
  function closeModal() {
    $('modal').hidden = true;
    // Настройки открывались из экрана сценария — возвращаем игрока на экран.
    if (scen.fromSettings) {
      scen.fromSettings = false;
      openScenario(scen.step || 'form');
    }
  }

  function snapshotsHTML() {
    const st = S();
    if (!st) return '<p class="note">Снимков нет: мир ещё не начат.</p>';
    return st.snapshots.map((s, i) =>
      '<div class="snap"><span>' + esc(s.label) + ' <span class="meta">' + new Date(s.at).toLocaleString('ru-RU') + '</span></span>' +
      '<button class="btn mini" data-restore="' + i + '">Вернуться</button></div>').join('') ||
      '<p class="note">Снимков нет. Снимок — точка, к которой можно откатиться.</p>';
  }

  function bindSnapshots() {
    document.querySelectorAll('[data-restore]').forEach(b => {
      b.addEventListener('click', () => {
        const i = parseInt(b.getAttribute('data-restore'), 10);
        if (!confirm('Вернуться к этому снимку? Текущая запись будет заменена.')) return;
        if (DB.restore(i)) { renderAll(); renderChronicle(); closeModal(); toast('Откатились к снимку'); }
      });
    });
  }

  function settingsHTML() {
    const web = webMode();
    const narratorField = web
      ? '<div class="field"><label><input type="checkbox" id="bridgeOn" ' + (settings.bridge ? 'checked' : '') + '> Рассказчик и кадры — через Pollinations</label>' +
        '<span class="help">Вход через Pollinations BYOP: запросы идут прямо из браузера с вашим ключом этой вкладки и тратят ваш баланс Pollen. Числа и смерть всегда считает движок: рассказчик только описывает. Пока аккаунт не подключён или модель молчит — говорит движок, и в записи видно, кто именно.</span></div>'
      : '<div class="field"><label><input type="checkbox" id="bridgeOn" ' + (settings.bridge ? 'checked' : '') + '> Рассказчик — живой, через мост</label>' +
        '<span class="help">Ход уходит в turn.json, ответ читается из reply.json. Нужен запуск через start.cmd. Числа и смерть всегда считает движок: рассказчик только описывает. Пока он молчит — говорит движок, и в записи видно, кто именно.</span></div>' +
        '<div class="field"><label for="bridgeTimeout">Ждать ответа, секунд</label><input id="bridgeTimeout" type="number" min="10" max="180" value="' + settings.timeout + '"></div>';
    const keyField = web
      ? '<div class="field"><label>Аккаунт Pollinations</label><div class="note" id="polStatus">проверяю…</div>' +
        '<span class="help">Вход — кнопкой в шапке экрана. Ключ выдаёт Pollinations после вашего согласия; он хранится только в этой вкладке (sessionStorage) и тратит ваш баланс Pollen. После закрытия вкладки войдите заново. Без входа игра работает офлайн: рассказчик — движок, кадров нет.</span></div>'
      : '<div class="field"><label>Ключ Pollinations</label><div class="note" id="polStatus">проверяю…</div>' +
        '<div class="row"><input id="polKey" type="password" placeholder="sk_…" style="flex:1;min-width:160px">' +
        '<button class="btn" id="polSave" type="button">Сохранить ключ</button>' +
        '<button class="btn ghost" id="polClear" type="button">Убрать</button></div>' +
        '<span class="help">Ключ с enter.pollinations.ai/keys. Лежит на сервере в project/pollinations.key и в браузер не возвращается. Без ключа рассказчик работает бесплатно (45 секунд между ответами), кадров нет.</span></div>';
    const stateRow = web
      ? '<div class="row"><button class="btn" id="snapNow" type="button">Сделать снимок</button>' +
        '<button class="btn ghost" id="exportBtn" type="button">Скачать файл</button>' +
        '<button class="btn ghost" id="importBtn" type="button">Загрузить состояние</button>' +
        '<input type="file" id="importFile" accept=".json,application/json" hidden></div>' +
        '<p class="note">Мир и хроника хранятся в localStorage этого браузера и никуда не отправляются, кроме запросов к Pollinations при подключённом аккаунте. «Скачать файл» сохраняет резервную копию.</p>'
      : '<div class="row"><button class="btn" id="snapNow" type="button">Сделать снимок</button>' +
        '<button class="btn" id="pushState" type="button">Сохранить state.json</button>' +
        '<button class="btn ghost" id="exportBtn" type="button">Скачать файл</button>' +
        '<button class="btn ghost" id="importBtn" type="button">Загрузить состояние</button>' +
        '<input type="file" id="importFile" accept=".json,application/json" hidden></div>' +
        '<p class="note">При запуске через start.cmd состояние и хроника пишутся сами в project/memory — «Сохранить state.json» нужен только для ручной пересборки памятки. Без сервера используйте «Скачать файл».</p>';
    return '' +
      narratorField +
      '<div class="field"><label>Вид игры</label>' +
      '<div class="view-modes">' +
      '<button type="button" class="btn mode-btn' + (settings.frames ? ' active' : '') + '" data-view="frame">С кадром</button>' +
      '<button type="button" class="btn mode-btn' + (!settings.frames ? ' active' : '') + '" data-view="prose">Без кадра</button>' +
      '</div>' +
      '<span class="help">С кадром: обстановку показывает изображение, рассказчик пишет сухо и коротко — только действие, следствие и телесные ощущения. Без кадра: изображений нет, рассказчик рисует мир текстом — подробно и литературно.</span></div>' +
      '<div class="field"><label>Сценарий</label>' +
      '<div class="row"><button class="btn" id="scenarioFromSettings" type="button">Сценарий и прохождения</button></div>' +
      '<span class="help">Свой мир по анкете, готовый канон и список прохождений. Тот же экран открывает кнопка «Сценарий» в шапке.</span></div>' +
      '<div class="sep"></div>' +
      keyField +
      '<div class="row"><button class="btn" id="saveSettings" type="button">Сохранить</button></div>' +
      '<div class="sep"></div>' +
      stateRow +
      '<div class="sep"></div>' + snapshotsHTML() +
      '<div class="sep"></div>' +
      '<div class="row"><button class="btn" id="resetBtn" type="button">Начать заново</button></div>' +
      '<p class="note">Начать заново стирает текущую запись в этом браузере. Сначала сделайте снимок или выгрузите состояние.</p>';
  }

  function memoryHTML() {
    const st = S();
    if (!st) return '<p class="note">Мир ещё не начат: выберите сценарий — готовый мир или анкету.</p>';
    const k = st.knowledge;
    const people = Object.values(st.people).filter(p => p.met);
    const facts = k.facts.length ? k.facts.map(f => '<li>' + esc(f) + '</li>').join('') : '<li class="note" style="list-style:none">Пока ничего не записано.</li>';
    const words = k.words.length ? k.words.join(', ') : 'ни одного';
    const rumors = st.world.news.slice(0, 6).map(n => '<li>' + esc(n.text) + ' <span class="meta">д.' + n.day + '</span></li>').join('') || '<li>тихо</li>';
    const ppl = people.map(p => '<li>' + esc(p.name) + ' — ' + esc(p.role) + ', ' + (p.attitude >= 0 ? 'расположен' : 'не расположен') + ' (' + p.attitude + ')</li>').join('') || '<li>никого</li>';
    const integ = (() => { const v = DB.validate(); return v.ok ? 'целостность: ок' : 'целостность: ' + v.issues.join('; '); })();
    const viol = (st.mem && st.mem.violations) || [];
    const violHTML = viol.length
      ? viol.slice(-3).reverse().map(v =>
          '<li>' + esc((v.issues || []).join('; ')) + ' <span class="meta">' + new Date(v.at).toLocaleString('ru-RU') + '</span></li>').join('')
      : '<li>противоречий не поймано</li>';
    return '' +
      '<p class="note">Это то, что игра помнит независимо от модели: слова, люди, слухи, факты. Отсюда ничего не пропадает между ходами. ' +
      'Схема v' + DB.schema + ' · записей ' + st.log.length + ' · в архиве ' + (st.archive || []).length + ' · ' + esc(integ) + '.</p>' +
      '<div class="field"><label>Слова</label><div class="note">' + esc(words) + '</div></div>' +
      '<div class="field"><label>Люди</label><ul class="inv" style="padding-left:16px">' + ppl + '</ul></div>' +
      '<div class="field"><label>Слухи</label><ul class="inv" style="padding-left:16px">' + rumors + '</ul></div>' +
      '<div class="field"><label>Факты</label><ul class="inv" style="padding-left:16px">' + facts + '</ul></div>' +
      '<div class="field"><label>Проверка рассказа</label><ul class="inv" style="padding-left:16px">' + violHTML + '</ul></div>' +
      (webMode()
        ? '<p class="note">Веб-версия хранит мир только в localStorage этого браузера; история ходов доступна здесь же и в файле, скачанном через «Настройки → Скачать файл».</p>'
        : '<div class="row"><button class="btn" id="restoreFromServer" type="button">Взять мир с сервера</button></div>' +
          '<p class="note">Журнал ходов и брифинг лежат в project/memory: state.json, chronicle.jsonl, briefing.md. Если браузер потерял сохранение, мир поднимается отсюда.</p>') +
      '<details class="why"><summary>брифинг для рассказчика</summary><pre style="white-space:pre-wrap;font-size:10px;color:#8d8270;max-height:40vh;overflow:auto">' +
      esc(MEMO.briefing(st)) +
      '</pre></details>' +
      '<details class="why"><summary>полное состояние (JSON)</summary><pre style="white-space:pre-wrap;font-size:10px;color:#8d8270;max-height:40vh;overflow:auto">' +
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
      if (!r.ok) throw new Error(j.error || ('сервер ' + r.status));
      const t = j.text_models && j.text_models[0];
      el.textContent = web
        ? (j.key_configured ? 'Аккаунт Pollinations: подключён' : 'Аккаунт Pollinations: не подключён — вход кнопкой в шапке') +
          ' · рассказчик: ' + (t ? t.name : '?') +
          ' · кадры: ' + (j.image_model || '?') +
          ' · вид: ' + (settings.frames ? 'с кадром' : 'без кадра')
        : (j.key_configured ? 'Ключ: есть · ' : 'Ключа нет · ') +
          'рассказчик: ' + (t ? (t.name + ' — ' + t.prompt + '/' + t.completion + ' $ за 1M') : '?') +
          ' · кадры: ' + j.image_model +
          ' · вид: ' + (settings.frames ? 'с кадром' : 'без кадра');
    } catch (e) {
      el.textContent = web ? 'Нет связи с Pollinations: проверьте интернет' : 'Сервер не отвечает: нужен start.cmd';
    }
  }

  function bindSettings() {
    const scenBtn = $('scenarioFromSettings');
    if (scenBtn) scenBtn.addEventListener('click', () => {
      $('modal').hidden = true;
      scen.fromSettings = false;
      openScenario('start');
    });
    const save = $('saveSettings');
    if (save) save.addEventListener('click', () => {
      const b = $('bridgeOn');
      const t = $('bridgeTimeout');
      if (b) settings.bridge = b.checked;
      if (t) settings.timeout = Math.max(10, Math.min(180, parseInt(t.value, 10) || 60));
      saveSettings();
      if (S()) { S().ui.frames = !!settings.frames; DB.save(); }
      toast('Настройки сохранены');
    });
    document.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        settings.frames = btn.getAttribute('data-view') === 'frame';
        document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b === btn));
        saveSettings();
        if (S()) { S().ui.frames = !!settings.frames; DB.save(); }
        toast(settings.frames
          ? 'С кадром: текст сухой, обстановку показывает изображение'
          : 'Без кадра: рассказчик описывает мир подробно');
      });
    });
    const polSave = $('polSave');
    if (polSave) polSave.addEventListener('click', async () => {
      const field = $('polKey');
      const value = field ? field.value.trim() : '';
      if (!value) { toast('Вставьте ключ sk_…', 'warn'); return; }
      polSave.disabled = true;
      const r = await postJSON('/api/key', { key: value }, 15000);
      polSave.disabled = false;
      if (r.ok) {
        if (field) field.value = '';
        toast('Ключ сохранён на сервере');
        polStatus();
      } else {
        toast('Не вышло: ' + ((r.data && r.data.error) || r.status), 'err');
      }
    });
    const polClear = $('polClear');
    if (polClear) polClear.addEventListener('click', async () => {
      const r = await postJSON('/api/key', { key: '' }, 15000);
      if (r.ok) { toast('Ключ убран — бесплатный режим'); polStatus(); }
      else toast('Не вышло: ' + ((r.data && r.data.error) || r.status), 'err');
    });
    polStatus();
    const snap = $('snapNow');
    if (snap) snap.addEventListener('click', () => { DB.snapshot(); toast('Снимок сделан'); closeModal(); });
    const push = $('pushState');
    if (push) push.addEventListener('click', async () => {
      if (!S()) { toast('Мир ещё не начат: выберите сценарий', 'warn'); return; }
      push.disabled = true;
      const label = push.textContent;
      push.textContent = 'Сохраняю';
      try {
        const r = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: DB.exportJSON()
        });
        if (!r.ok) throw new Error('сервер ответил ' + r.status);
        const j = await r.json();
        setSave('synced');
        toast('state.json сохранён (день ' + j.day + ')');
      } catch (e) {
        setSave('offline');
        toast('Не вышло: нужен запуск через start.cmd', 'err');
      } finally {
        push.disabled = false;
        push.textContent = label;
      }
    });
    const exp = $('exportBtn');
    if (exp) exp.addEventListener('click', () => {
      if (!S()) { toast('Мир ещё не начат: выберите сценарий', 'warn'); return; }
      const blob = new Blob([DB.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'chronica-день-' + S().clock.day + '.json';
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
      fr.onload = () => {
        try {
          DB.importJSON(fr.result);
          renderAll(); renderChronicle(); closeModal();
          setSave('local');
          toast('Состояние загружено');
        } catch (e) {
          toast('Не вышло: ' + e.message, 'err');
        }
      };
      fr.readAsText(f, 'utf-8');
    });
    const reset = $('resetBtn');
    if (reset) reset.addEventListener('click', () => {
      if (!confirm('Стереть текущую запись и начать сначала?')) return;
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
      if (!r.ok) throw new Error('сервер ответил ' + r.status);
      const j = await r.json();
      if (!j.state || !j.state.hero) throw new Error('на сервере нет состояния');
      DB.importJSON(JSON.stringify(j.state));
      renderAll();
      renderChronicle();
      scrollToEnd();
      setSave('synced');
      if (!silent) toast('Мир восстановлен из памяти сервера: день ' + S().clock.day);
      return true;
    } catch (e) {
      if (!silent) toast('Не вышло: ' + e.message, 'err');
      return false;
    }
  }

  function bindMemory() {
    const btn = $('restoreFromServer');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (!confirm('Заменить текущий мир тем, что записан в памяти сервера?')) return;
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
      epoch: d.epoch || '', place: d.place || '', season: d.season || '',
      tone: d.tone || '', order: d.order || '', names: d.names || '',
      situation: d.situation || '', brief: d.brief || '',
      heroName: h.name || 'Вы', heroAge: h.age == null ? 23 : h.age,
      heroOrigin: h.origin || '', heroTrade: h.trade || '',
      heroMoney: h.money == null ? 0 : h.money
    };
  }

  /* --- аккуратные вызовы контракта §2/§4/§5: если поток данных ещё не подключён,
         экран не падает, а работает с тем, что есть --- */
  function dataDefaultWorld() {
    if (typeof DATA.defaultWorld === 'function') {
      try { const w = DATA.defaultWorld(); if (w && w.data) return w; } catch (e) { /* ниже запасной вариант */ }
    }
    return {
      v: 1, wv: DATA.worldVersion, title: DATA.title || 'Хроника', scenario: null,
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
        return { ok: false, issues: ['проверка мира промолчала'] };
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
    try { return DB.activateWorld(id); } catch (e) { return null; }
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

  /* --- анкета §2 --- */
  function scenarioFormHTML() {
    const v = draftValues();
    const seasons = [['', 'решай сам'], ['весна', 'весна'], ['лето', 'лето'], ['осень', 'осень'], ['зима', 'зима']];
    return scenarioErrorHTML() +
      '<p class="scenario-lead">Мир собирается один раз: время, место, порядок, люди, начало. Пустое поле значит «решай сам».</p>' +
      '<div class="scenario-form">' +
        '<div class="scenario-group"><h2>Мир</h2><div class="scenario-grid">' +
          scenInput('scEpoch', 'Эпоха и время', v.epoch, 'например: конец XIV века, торговый город у большой реки') +
          scenInput('scPlace', 'Место', v.place, 'провинциальный порт на реке, горный монастырь, степная застава') +
          scenSelect('scSeason', 'Сезон', v.season, seasons, '') +
          scenInput('scTone', 'Тон', v.tone, 'жёсткое выживание, тёплая сказка, сухой протокол') +
          scenInput('scOrder', 'Кто здесь правит', v.order, 'совет цехов, налоги тяжёлые') +
          scenInput('scNames', 'Имена и говор', v.names, 'короткие ремесленные имена, говор с шипящими') +
        '</div></div>' +
        '<div class="scenario-group"><h2>Герой</h2><div class="scenario-grid">' +
          scenInput('scHeroName', 'Имя', v.heroName, 'в игре герой всё равно «Вы»') +
          scenInput('scHeroAge', 'Возраст', v.heroAge, '', 'number', ' min="14" max="90"') +
          scenInput('scHeroOrigin', 'Откуда', v.heroOrigin, 'откуда герой пришёл в этот мир') +
          scenInput('scHeroTrade', 'Ремесло', v.heroTrade, 'плотник, умеет считать') +
          scenInput('scHeroMoney', 'Деньги на старте', v.heroMoney, 'денье, 0–200', 'number', ' min="0" max="200"') +
        '</div></div>' +
        '<div class="scenario-group"><h2>Начало</h2>' +
          scenArea('scSituation', 'С чего начинается', v.situation, 'просыпаюсь один на пристани, денег нет, вокруг чужие') +
          scenArea('scBrief', 'Свободное описание', v.brief, 'всё, что важно рассказать о мире: до 1200 символов') +
        '</div>' +
      '</div>' +
      '<div class="scenario-actions">' +
        '<button class="btn ghost" id="scenarioBack" type="button">Назад</button>' +
        '<button class="btn write" id="scenarioBuild" type="button">Собрать мир</button>' +
      '</div>' +
      '<p class="note">Новый мир собирает рассказчик, для этого нужен ключ и start.cmd. Готовый мир и прохождения создаются в браузере и без ключа.</p>';
  }

  /* --- ожидание ответа модели --- */
  function scenarioWaitHTML() {
    return '<div class="scenario-wait">' +
      '<p class="pending">Рассказчик собирает мир<span class="dots"></span></p>' +
      '<p class="note">Один заход модели: места, люди, цены, слухи, начало. Обычно меньше минуты.</p>' +
      '<div class="scenario-actions"><button class="btn ghost" id="scenarioCancel" type="button">Отменить</button></div>' +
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
    const priceRows = [['bread', 'хлеб'], ['ale', 'эль'], ['cloth', 'сукно']]
      .filter(p => prices[p[0]] != null)
      .map(p => '<tr><td>' + esc(p[1]) + '</td><td class="n">' + esc(prices[p[0]]) + '</td></tr>')
      .join('');
    const placeRows = placeIds.map(id => {
      const p = places[id] || {};
      const sub = esc(p.short || '') + (p.work && p.work.name ? ' · работа: ' + esc(p.work.name) : '');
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
      ? '<div class="field"><label for="scEditTitle">Название мира</label>' +
        '<input id="scEditTitle" type="text" maxlength="60" value="' + esc(w.title || '') + '"></div>'
      : '<h2 class="scenario-title">' + esc(w.title || 'Новый мир') + '</h2>';
    const tone = (w.scenario && w.scenario.tone) || '';
    const toneBlock = editing
      ? scenInput('scEditTone', 'Тон', tone, '')
      : (tone ? '<p class="scenario-meta">тон: ' + esc(tone) + '</p>' : '');
    const startPlaceName = (places[start.place] && places[start.place].name) || start.place || 'не задано';
    const startBlock = editing
      ? '<div class="scenario-grid">' +
        scenSelect('scEditStart', 'Стартовое место', start.place || '',
          placeIds.map(id => [id, (places[id] && places[id].name) || id]), '') +
        scenInput('scEditHour', 'Час начала', start.hour == null ? 6 : start.hour, '0–23', 'number', ' min="0" max="23"') +
        '</div>'
      : '<p class="scenario-start">' + esc(startPlaceName) +
        ' · день ' + esc(start.day == null ? 1 : start.day) +
        ' · ' + String(start.hour == null ? 0 : start.hour).padStart(2, '0') + ':' +
        String(start.minute == null ? 0 : start.minute).padStart(2, '0') + '</p>';
    const introBlock = intro.length
      ? intro.map(p => '<p class="scenario-intro-p">' + esc(p) + '</p>').join('')
      : '<p class="note">Интро не задано.</p>';
    const actions = editing
      ? '<button class="btn ghost" id="scenarioEditCancel" type="button">Отмена</button>' +
        '<button class="btn write" id="scenarioEditSave" type="button">Сохранить правку</button>'
      : '<button class="btn ghost" id="scenarioRetry" type="button">Собрать заново</button>' +
        '<button class="btn" id="scenarioEdit" type="button">Поправить</button>' +
        '<button class="btn write" id="scenarioStart" type="button">Начать</button>';
    return '<div class="scenario-preview">' +
        '<div class="scenario-preview-head"><span class="badge">' + (editing ? 'правка' : 'новый мир') + '</span>' +
        titleBlock + toneBlock + '</div>' +
        '<div class="scenario-preview-grid">' +
          '<div class="scenario-block"><h3>Места (' + placeIds.length + ')</h3>' +
            '<ul class="scenario-list">' + (placeRows || '<li>нет мест</li>') + '</ul></div>' +
          '<div class="scenario-block"><h3>Люди (' + npcIds.length + ')</h3>' +
            '<ul class="scenario-list">' + (npcRows || '<li>нет людей</li>') + '</ul></div>' +
        '</div>' +
        '<div class="scenario-block"><h3>Цены</h3><table class="ledger"><tbody>' +
          (priceRows || '<tr><td>не заданы</td></tr>') + '</tbody></table></div>' +
        '<div class="scenario-block"><h3>Старт</h3>' + startBlock + '</div>' +
        '<div class="scenario-block"><h3>Интро</h3>' + introBlock + '</div>' +
      '</div>' +
      scenarioErrorHTML() +
      '<div class="scenario-actions">' + actions + '</div>' +
      (editing
        ? '<p class="note">Правка проверяется тем же валидатором, что и на сервере: названия мест и людей должны остаться разными и осмысленными.</p>'
        : '');
  }

  /* --- стартовая карточка --- */
  function scenarioStartHTML() {
    const w = worldsInfo();
    const count = w.list.length;
    return scenarioErrorHTML() +
      '<p class="scenario-lead">Каждый сценарий — отдельная жизнь: свой мир, свой герой, своя запись. Время и названия остаются здесь, в прозе их не произносят.</p>' +
      '<div class="scenario-cards">' +
        '<button class="scenario-card" type="button" data-scenario="preset">' +
          '<span class="scenario-card-kind">готовый мир</span>' +
          '<strong>Речной суконный город</strong>' +
          '<span>Канон игры: пристань, суконный двор, рынок. Без рассказачика и без ключа — можно играть сразу.</span>' +
          '<span class="scenario-card-go">играть в каноне</span>' +
        '</button>' +
        '<button class="scenario-card" type="button" data-scenario="new">' +
          '<span class="scenario-card-kind">свой сценарий</span>' +
          '<strong>Собрать мир</strong>' +
          '<span>Анкета: время, место, порядок, герой, начало. Рассказчик один раз соберёт таблицы мира.</span>' +
          '<span class="scenario-card-go">заполнить анкету</span>' +
        '</button>' +
      '</div>' +
      '<div class="scenario-links">' +
        '<button class="linkish" type="button" data-scenario="worlds">Мои прохождения' +
          (count ? ' (' + count + ')' : '') + '</button>' +
        (draftExists() ? '<span class="scenario-draft-note">черновик анкеты сохранён</span>' : '') +
      '</div>';
  }

  /* --- мои прохождения --- */
  function scenarioWorldsHTML() {
    const w = worldsInfo();
    const rows = w.list.map(x => {
      const id = x.id;
      const isActive = !!w.active && id === w.active;
      let created = '';
      try { created = x.createdAt ? new Date(x.createdAt).toLocaleDateString('ru-RU') : ''; } catch (e) { created = ''; }
      return '<div class="scenario-world' + (isActive ? ' active' : '') + '" data-world-id="' + esc(id) + '">' +
        '<div class="scenario-world-text"><strong>' + esc(x.title || 'Хроника') + '</strong>' +
          '<span class="scenario-sub">' + esc(x.wv || '') + (created ? ' · ' + esc(created) : '') + '</span></div>' +
        '<div class="row">' +
          '<button class="btn mini" type="button" data-world-id="' + esc(id) + '" data-world-act="use"' +
            (isActive ? ' disabled' : '') + '>' + (isActive ? 'идёт' : 'Продолжить') + '</button>' +
          '<button class="btn mini ghost" type="button" data-world-id="' + esc(id) + '" data-world-act="delete">Удалить</button>' +
        '</div></div>';
    }).join('');
    return '<p class="scenario-lead">Прохождений может быть несколько: у каждого свой мир и своя запись. «Идёт» — тот мир, что открыт в игре.</p>' +
      (rows ? '<div class="scenario-worlds">' + rows + '</div>'
            : '<p class="note">Прохождений пока нет. Создайте первое — готовый мир или анкету.</p>') +
      scenarioErrorHTML() +
      '<div class="scenario-actions">' +
        '<button class="btn ghost" id="scenarioBack" type="button">Назад</button>' +
        '<button class="btn write" id="scenarioNew" type="button">Новое прохождение</button>' +
      '</div>';
  }

  function scenarioErrorHTML() {
    const e = scen.error;
    if (!e) return '';
    const issues = (e.issues || []).slice(0, 12);
    return '<div class="errorbox" role="alert"><strong>' + esc(e.title || 'Не вышло') + '</strong>' +
      (e.text ? '<div>' + esc(e.text) + '</div>' : '') +
      (issues.length ? '<ul>' + issues.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>' : '') +
      '<div class="row">' +
        (e.settings ? '<button class="btn" id="scenarioSettings" type="button">Настройки</button>' : '') +
        (e.retry ? '<button class="btn ghost" id="scenarioRetryBuild" type="button">Собрать ещё раз</button>' : '') +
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
    if (close) close.textContent = step === 'start' ? 'Позже' : 'Закрыть';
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
        name: fieldValue('scHeroName') || 'Вы',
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
      r = await postJSON('/api/scenario', { scenario: scenario }, 240000, ctl ? ctl.signal : null);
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
            title: 'Нет связи с Pollinations',
            text: 'Новый мир собирает рассказчик через ваш аккаунт Pollinations. Проверьте интернет и вход кнопкой в шапке; анкета сохранена — заполнять заново не нужно.',
            settings: true, retry: true
          }
        : {
            title: 'Сервер не отвечает',
            text: 'Новый мир собирает рассказчик: нужен start.cmd и ключ. Анкета сохранена — заполнять заново не нужно.',
            settings: true, retry: true
          };
      renderScenario();
      return;
    }
    if (r.ok && data.world) {
      const chk = checkWorld(data.world);
      if (!chk.ok) {
        scen.step = 'form';
        scen.error = { title: 'Мир вернулся с ошибками', issues: chk.issues, retry: true };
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
        title: 'Для нового сценария нужен ключ Pollinations',
        text: webMode()
          ? 'Анкета сохранена в этой вкладке. Подключите аккаунт Pollinations кнопкой в шапке; готовый мир запускается и без входа.'
          : 'Анкета сохранена в этой вкладке. Ключ вставляется в настройках; готовый мир запускается и без него.',
        settings: true, retry: true
      };
      renderScenario();
      return;
    }
    scen.step = 'form';
    scen.error = {
      title: 'Мир не собрался',
      text: data.error || ('сервер ответил ' + (r ? r.status : '—')),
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
    toast('Сборка отменена — анкета на месте');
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
      scen.error = { title: 'Правка не прошла проверку', issues: chk.issues };
      renderScenario();
      return;
    }
    scen.world = w;
    scen.edit = false;
    scen.error = null;
    renderScenario();
    toast('Правка принята');
  }

  /* --- запуск миров --- */
  function startPresetWorld() {
    const world = dataDefaultWorld();
    const r = createWorld(world);
    if (!r || r.ok === false) {
      scen.error = { title: 'Готовый мир не открылся', text: (r && r.error) || '' };
      renderScenario();
      return;
    }
    closeScenario(true);
    refreshGame('Речной суконный город — запись начата');
  }

  function startScenarioWorld() {
    if (!scen.world) return;
    const world = scen.world;
    const r = createWorld(world);
    if (!r || r.ok === false) {
      scen.error = { title: 'Мир не начался', text: (r && r.error) || 'хранилище не приняло мир' };
      renderScenario();
      return;
    }
    scen.world = null;
    closeScenario(true);
    refreshGame('Мир «' + (world.title || 'новый') + '» — запись начата');
  }

  function useScenarioWorld(id) {
    if (!id) return;
    activateScenarioWorld(id);
    if (!DB.state) {
      scen.step = 'worlds';
      scen.error = { title: 'Прохождение не открылось', text: 'его состояние не нашлось' };
      renderScenario();
      return;
    }
    closeScenario(true);
    refreshGame('Прохождение открыто');
  }

  function deleteScenarioWorld(id) {
    if (!id) return;
    if (!confirm('Удалить это прохождение? Запись этого мира пропадёт.')) return;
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
    openModal('Настройки', settingsHTML());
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
    st.knowledge.facts.push('Язык вокруг незнакомый: слова короткие, согласные жёсткие.');
    st.knowledge.facts.push('В кармане телефон: 12 %, сети нет. Зарядки нет.');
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
    $('btnSettings').addEventListener('click', () => {
      openModal('Настройки', settingsHTML());
      bindSettings();
    });
    document.addEventListener('hronika:auth', () => {
      const connected = webMode() && HRONIKA_WEB.isConnected();
      toast(connected ? 'Аккаунт Pollinations подключён — рассказчик и кадры ожили' : 'Аккаунт Pollinations отключён — говорит движок');
      if ($('polStatus')) polStatus();
    });
    $('btnMemory').addEventListener('click', () => { openModal('Память мира', memoryHTML()); bindMemory(); });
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

  function boot() {
    loadSettings();
    const hadSave = DB.hasSave();
    DB.boot();
    bind();
    setSave('local');
    updateCounter();
    // Хранилище прохождений может быть пустым: тогда играть пока не в чем,
    // и стартовый экран — единственный вход. Остальное рисуем только с миром.
    if (DB.state) {
      renderAll();
      renderChronicle();
      scrollToEnd();
    }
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
    if (liveNarrator() && DB.state) { recoverLast(); recheckLatest(); }
    // Первый заход в этой вкладке или пустое хранилище — показываем «Сценарий».
    if (!scenarioSeen() || !DB.state) {
      openScenario('start');
      return;
    }
    try { $('action').focus({ preventScroll: true }); } catch (e) { $('action').focus(); }
  }

  return { boot, submit, toast, renderAll };
})();

document.addEventListener('DOMContentLoaded', UI.boot);
