(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = id => document.getElementById(id), all = (list, root = document) => [...root.querySelectorAll(list)];
  const WA = 'https://wa.me/77000000000?text=';
  const nice = text => text.replace(/\u00a0/g, ' ');
  const lower = text => text[0].toLowerCase() + text.slice(1);
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const make = (tag, text, cls) => { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; return el; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  all('a.wa[data-msg]').forEach(a => { a.href = WA + encodeURIComponent(a.dataset.msg); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    all('.reveal').forEach(el => io.observe(el));
  } else all('.reveal').forEach(el => el.classList.add('in'));

  /* ---------- что выбрал пациент: одно место для схемы, прайса и заявки ---------- */
  const state = { tooth: '', sign: '', svc: 'osmotr', estimate: false, day: '', part: '' };

  // Приёмы и цены живут в разметке прайса, здесь только читаются.
  const visits = {};
  for (const button of all('[data-svc]')) visits[button.dataset.svc] = { name: button.querySelector('span').textContent, price: button.querySelector('b').textContent };
  visits.konsult = { name: $('r-cons').querySelector('span').textContent, price: 'бесплатно' };

  // Сайт не ставит диагноз: жалоба ведёт только к приёму, на котором с ней разберутся.
  const LOOK = 'Врач посмотрит зуб и назовёт цену до начала лечения. Если лечим в тот же день, за осмотр отдельно не берём.';
  const SIGNS = {
    bol: { say: 'болит или ноет', svc: 'osmotr' },
    holod: { say: 'ноет от холодного', svc: 'osmotr' },
    skol: { say: 'скол или выпала пломба', svc: 'osmotr' },
    desna: { say: 'кровит десна', svc: 'osmotr' },
    nalet: { say: 'налёт или камень', svc: 'chistka' },
    net: { say: 'нет зуба', svc: 'konsult' },
    ostro: { say: 'сильная боль, отёк или температура' },
  };
  const WHY = {
    osmotr: LOOK,
    chistka: 'Перед чисткой врач посмотрит зубы и дёсны и назовёт точную цену.',
    konsult: 'Врач посмотрит место, расскажет, какие есть варианты, и посчитает цену.',
    deti: 'Первый визит посвящаем знакомству: кресло, зеркальце, водичка.',
  };
  const visitFor = sign => sign === 'net' && state.tooth[1] === '8' ? 'osmotr' : SIGNS[sign].svc;

  /* ---------- зубы ---------- */
  const KIND = { 1: 'передний', 2: 'передний', 3: 'клык', 4: 'малый жевательный', 5: 'малый жевательный', 6: 'большой жевательный', 7: 'большой жевательный', 8: 'зуб мудрости' };
  const SIDE = { 1: 'сверху справа', 2: 'сверху слева', 3: 'снизу слева', 4: 'снизу справа' };
  // «Зуб 36, зуба нет» звучит нелепо, поэтому для отсутствующего зуба своя фраза.
  const trouble = (tooth, sign) => sign === 'net' ? `Нет зуба${tooth ? ` ${tooth}` : ''}` : tooth ? `Зуб ${tooth}, ${SIGNS[sign].say}` : SIGNS[sign].say[0].toUpperCase() + SIGNS[sign].say.slice(1);
  const toothName = code => `${SIDE[code[0]]}, ${KIND[code[1]]}`;
  // Цены работ зависят от зуба: у жевательных больше каналов.
  const CARE = {
    front: [['Пломба', 'от 12 000 ₸'], ['Лечение нерва', 'от 20 000 ₸'], ['Винир', 'от 70 000 ₸'], ['Коронка из циркония', 'от 90 000 ₸']],
    pre: [['Пломба', 'от 12 000 ₸'], ['Лечение нерва', 'от 25 000 ₸'], ['Удаление', 'от 6 000 ₸'], ['Коронка, металлокерамика', 'от 55 000 ₸']],
    molar: [['Пломба', 'от 15 000 ₸'], ['Лечение нерва, 3–4 канала', 'от 35 000 ₸'], ['Удаление', 'от 8 000 ₸'], ['Коронка, металлокерамика', 'от 55 000 ₸']],
    wisdom: [['Объёмный снимок', '10 000 ₸'], ['Простое удаление', 'от 15 000 ₸'], ['Сложное удаление', 'от 25 000 ₸']],
  };
  const group = d => d <= 3 ? 'front' : d <= 5 ? 'pre' : d <= 7 ? 'molar' : 'wisdom';
  // Вид сверху: контур показывает, какой это зуб. Наружная сторона вверху.
  const SHAPE = {
    front: 'M4 11Q20 3 36 11Q38 25 29 36Q20 41 11 36Q2 25 4 11Z',
    canine: 'M20 3Q33 8 36 21Q34 36 20 42Q6 36 4 21Q7 8 20 3Z',
    pre: 'M20 3Q36 4 37 20Q38 41 20 43Q2 41 3 20Q4 4 20 3Z',
    molar: 'M11 3Q16 2.4 20 4Q24 2.4 29 3Q38 4 37.6 13Q37.4 18 36.4 23Q37.4 29 37 34Q35.5 43.4 27 43.4Q23 43.6 20 42.2Q17 43.6 13 43.4Q4.500 43.4 3 34Q2.600 29 3.600 23Q2.600 18 2.400 13Q2 4 11 3Z',
  };
  // Строка прайса написана для простого случая. Если зуб уже выбран, берём цену именно для него.
  const SAME = { plomba: 'Пломба', kanaly: 'Лечение нерва', udal: 'Удаление' };
  function visitNow() {
    const visit = visits[state.svc], d = +state.tooth[1];
    if (!d || !SAME[state.svc]) return visit;
    if (d === 8 && state.svc === 'udal') return visits.mudr;
    const own = CARE[group(d)].find(([name]) => name.startsWith(SAME[state.svc]));
    return own ? { name: visit.name, price: own[1], own: true } : visit;
  }
  function incompatible(svc, tooth) {
    const d = +tooth[1];
    if (!d) return false;
    if (svc === 'mudr') return d !== 8;
    if (svc === 'vinir') return d > 5;
    if (svc === 'deti' || svc === 'moloch') return true; // На схеме только постоянные зубы.
    return d === 8 && ['konsult', 'borozdki', 'ftor'].includes(svc);
  }
  function why(visit) {
    const { svc, tooth } = state;
    return WHY[svc] || `${visit.own ? `Цена для зуба ${tooth}, примерная.` : 'Цена примерная.'} Точную врач назовёт после осмотра и снимка, до начала работы.`;
  }
  const arch = $('arch'), box = $('teeth'), teeth = {};
  // Порядок обхода клавиатурой: слева направо по верхней челюсти, потом по нижней.
  const ROWS = [[1, 2], [4, 3]].map(([left, right]) => [8, 7, 6, 5, 4, 3, 2, 1].map(d => `${left}${d}`).concat([1, 2, 3, 4, 5, 6, 7, 8].map(d => `${right}${d}`)));
  for (const code of ROWS.flat()) {
    const d = +code[1], b = document.createElement('button');
    b.type = 'button'; b.className = 'tooth'; b.dataset.tooth = code; b.tabIndex = code === '18' ? 0 : -1;
    b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `Зуб ${code}, ${toothName(code)}`);
    b.innerHTML = `<svg viewBox="0 0 40 46" preserveAspectRatio="none" aria-hidden="true"><path d="${SHAPE[d === 3 ? 'canine' : d < 3 ? 'front' : d < 6 ? 'pre' : 'molar']}"/></svg><span>${code}</span>`;
    box.append(b); teeth[code] = b;
  }

  // Дуга строится под ширину экрана так, чтобы на каждый зуб приходилось не меньше 41 px.
  const POWER = 2.7, DEPTH = 46, GAP = 30, PITCH = 41;
  function curve(a, b) {
    const points = []; let length = 0;
    for (let i = 0; i <= 400; i++) {
      const t = i / 400 * Math.PI / 2, x = a * Math.sin(t) ** (2 / POWER), y = b * Math.cos(t) ** (2 / POWER);
      if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      points.push({ x, y, length });
    }
    return points;
  }
  let width = 0;
  function layout() {
    const w = arch.clientWidth; if (!w || w === width) return; width = w;
    const a = w / 2 - DEPTH / 2 - 3;
    let h = Math.max(530, Math.min(600, w * 1.26)), points;
    for (;; h += 4) { points = curve(a, h / 2 - DEPTH / 2 - 3); if (points[400].length - GAP / 2 >= PITCH * 8 || h > 700) break; }
    const pitch = (points[400].length - GAP / 2) / 8;
    arch.style.height = h + 'px';
    const at = length => { let i = 1; while (i < 400 && points[i].length < length) i++; const p = points[i - 1], q = points[i], k = (length - p.length) / (q.length - p.length || 1); return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, dx: q.x - p.x, dy: q.y - p.y }; };
    for (const code in teeth) {
      const right = code[0] === '2' || code[0] === '3' ? 1 : -1, up = code[0] < 3 ? 1 : -1, p = at(pitch * (+code[1] - .5));
      const turn = Math.atan2(-p.dy, p.dx) * 180 / Math.PI; // 0 у передних зубов, 90 у крайних
      const angle = up > 0 ? right * turn : 180 - right * turn, s = teeth[code].style;
      s.width = pitch - 1 + 'px'; s.height = DEPTH + 'px';
      s.left = w / 2 + right * p.x + 'px'; s.top = h / 2 - up * p.y + 'px';
      s.setProperty('--r', angle + 'deg');
    }
    const line = [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([x, y], i) => (i % 2 ? [...points].reverse() : points).filter((_, n) => n % 8 === 0).map(p => `${(w / 2 + x * p.x).toFixed(1)} ${(h / 2 + y * p.y).toFixed(1)}`).join('L')).join('L');
    $('gum').setAttribute('viewBox', `0 0 ${w} ${h}`); $('gum').innerHTML = `<path d="M${line}Z"/>`;
  }
  layout(); addEventListener('resize', layout);

  // Длинное название в примерке делает шапку выше: заголовок под неё уезжать не должен.
  const bar = document.querySelector('.bar');
  if ('ResizeObserver' in window) new ResizeObserver(() => { document.documentElement.style.scrollPaddingTop = bar.offsetHeight + 12 + 'px'; }).observe(bar);

  box.addEventListener('keydown', event => {
    const code = event.target.dataset?.tooth; if (!code) return;
    const row = ROWS[0].includes(code) ? 0 : 1, at = ROWS[row].indexOf(code);
    const next = { ArrowLeft: [row, Math.max(0, at - 1)], ArrowRight: [row, Math.min(15, at + 1)], ArrowUp: [0, at], ArrowDown: [1, at], Home: [row, 0], End: [row, 15] }[event.key];
    if (!next) return;
    event.preventDefault(); rove(ROWS[next[0]][next[1]]); teeth[ROWS[next[0]][next[1]]].focus();
  });
  const rove = code => { for (const key in teeth) teeth[key].tabIndex = key === code ? 0 : -1; };

  /* ---------- дни и часы: Петропавловск, UTC+5, на каких бы часах ни жил телефон ---------- */
  const span = name => $('chasy').textContent.match(new RegExp(name + ' (\\d+):00–(\\d+):00')).slice(1).map(Number);
  const WORK = span('Пн–Пт'), SAT = span('Сб');
  const hoursOf = week => week === 0 ? null : week === 6 ? SAT : WORK;
  const MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
  const WEEK = 'воскресенье понедельник вторник среда четверг пятница суббота'.split(' '), SHORT = 'вс пн вт ср чт пт сб'.split(' ');
  const IN = 'в воскресенье,в понедельник,во вторник,в среду,в четверг,в пятницу,в субботу'.split(',');
  const now = () => new Date(Date.now() + 5 * 3600e3), iso = date => date.toISOString().slice(0, 10);
  const days = () => { const start = now(); return Array.from({ length: 8 }, (_, i) => { const date = new Date(start.getTime() + i * 864e5); return { i, id: iso(date), week: date.getUTCDay(), date: date.getUTCDate(), month: MONTHS[date.getUTCMonth()] }; }); };
  const PARTS = [['utro', 'Утром', 9, 12], ['den', 'Днём', 12, 16], ['vecher', 'Вечером', 16, 24]];
  // Сегодня предлагаем только то, до чего ещё можно доехать: не раньше чем через полчаса, с целого часа.
  function partsOf(day) {
    const hours = hoursOf(day.week); if (!hours) return [];
    const n = now(), soon = day.i ? 0 : Math.ceil((n.getUTCHours() * 60 + n.getUTCMinutes() + 30) / 60);
    return PARTS.map(([id, name, from, to]) => ({ id, name, from: Math.max(from, hours[0], soon), to: Math.min(to, hours[1]) })).filter(p => p.from < p.to);
  }
  function settle() {
    const was = state.day + state.part, list = days(), first = list.find(d => partsOf(d).length);
    const day = list.find(d => d.id === state.day && partsOf(d).length) || first, free = partsOf(day);
    state.day = day.id; if (!free.some(p => p.id === state.part)) state.part = free[0].id;
    return Boolean(was) && was !== state.day + state.part;
  }
  function openNow() {
    const n = now(), hour = n.getUTCHours(), hours = hoursOf(n.getUTCDay());
    if (hours && hour >= hours[0] && hour < hours[1]) return { open: true, text: `Клиника сейчас работает, до ${hours[1]}:00. По телефону быстрее решат, когда вас принять.` };
    const next = days().find(d => hoursOf(d.week) && (d.i || hour < hoursOf(d.week)[0]));
    return { open: false, text: `Откроется ${['сегодня', 'завтра'][next.i] || IN[next.week]} в ${hoursOf(next.week)[0]}:00. В переписке ответят тоже только после открытия.` };
  }

  const chip = (name, value, text, small, checked, disabled) => {
    const label = make('label', '', 'chip'), input = Object.assign(document.createElement('input'), { type: 'radio', name, value, checked, disabled }), body = make('span', text);
    body.append(' ', make('small', small)); label.append(input, body); return label;
  };
  let drawn = '';
  function drawTime() {
    const list = days(), day = list.find(d => d.id === state.day), free = partsOf(day);
    const key = JSON.stringify([list.map(d => [d.id, partsOf(d).length]), free, state.day, state.part]);
    if (key === drawn) return; drawn = key;
    const focus = $('zapis').contains(document.activeElement) && document.activeElement.name;
    $('days').replaceChildren(...list.map(d => {
      const ok = partsOf(d).length > 0;
      return chip('day', d.id, d.i ? d.i === 1 ? 'Завтра' : SHORT[d.week] : 'Сегодня', ok ? `${d.date} ${d.month.slice(0, 3)}` : d.week ? 'на сегодня всё' : 'выходной', d.id === state.day, !ok);
    }));
    $('parts').replaceChildren(...PARTS.map(([id, name, from, to]) => {
      const p = free.find(x => x.id === id), [start, end] = hoursOf(day.week);
      const unavailable = from >= end || to <= start ? 'не работаем' : 'уже поздно';
      return chip('part', id, name, p ? `${p.from}:00–${p.to}:00` : unavailable, id === state.part, !p);
    }));
    if (focus === 'day' || focus === 'part') document.querySelector(`input[name=${focus}]:checked`)?.focus({ preventScroll: true });
  }

  /* ---------- экран ---------- */
  let step = 'tooth', moved = false;
  function show(next) { step = next; for (const el of all('[data-step]')) el.hidden = el.dataset.step !== step; }

  function estimate() {
    const extra = options.filter(input => input.checked);
    return { sum: 267000 + extra.reduce((total, input) => total + +input.dataset.price, 0), names: extra.map(input => lower(input.dataset.name)) };
  }
  const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

  function message() {
    const visit = visitNow(), day = days().find(d => d.id === state.day), part = partsOf(day).find(p => p.id === state.part);
    const name = $('v-name').value.trim().replace(/\s+/g, ' '), kid = ['deti', 'moloch', 'borozdki', 'ftor'].includes(state.svc);
    const lines = [`Здравствуйте! Хочу записаться в «Эмаль».`, `Приём: ${lower(visit.name)}, ${visit.price}`];
    if (kid) lines.push('Запись для ребёнка');
    const gone = state.sign === 'net' && state.tooth;
    if (state.tooth) lines.push(`${gone ? 'Нет зуба' : 'Зуб'}: ${state.tooth} (${toothName(state.tooth)})`);
    if (state.sign && state.sign !== 'ostro' && !gone) lines.push(`Беспокоит: ${SIGNS[state.sign].say}`);
    if (state.estimate && state.svc === 'konsult') { const e = estimate(); lines.push(`На сайте посчитано: имплант под ключ${e.names.length ? ` (${e.names.join(', ')})` : ''}, от ${money(e.sum)} ₸`); }
    lines.push(`Когда удобно: ${day.i < 2 ? ['сегодня', 'завтра'][day.i] : WEEK[day.week]}, ${day.date} ${day.month}, с ${part.from}:00 до ${part.to}:00`);
    if (name) lines.push(`Имя: ${name}`);
    lines.push('Подскажите, есть ли свободное время?');
    return nice(lines.join('\n'));
  }

  function update() {
    // Время могло уйти между проверками: сначала ставим ближайшее свободное.
    if (settle()) moved = true;
    const { tooth, sign, svc } = state, visit = visitNow(), hot = sign === 'ostro', clinic = openNow();
    for (const code in teeth) teeth[code].setAttribute('aria-pressed', code === tooth);
    for (const button of all('[data-sign]')) button.setAttribute('aria-pressed', button.dataset.sign === sign);
    for (const button of all('[data-svc]')) button.classList.toggle('on', !hot && button.dataset.svc === (state.estimate ? 'implant' : svc) && (svc !== 'osmotr' || Boolean(tooth || sign || picked)));

    // Внутри схемы
    $('a-tooth').replaceChildren(...(tooth ? [make('b', tooth), make('span', toothName(tooth))] : [make('span', 'Зуб покажете на приёме')]));
    if (sign) {
      set($('a-what'), trouble(tooth, sign));
      set($('a-visit'), hot ? clinic.open ? 'Лучше позвонить' : 'Клиника закрыта' : visit.name);
      set($('a-price'), hot ? clinic.open ? 'Не ждите ответа в переписке' : 'При отёке и температуре звоните 103' : visit.price);
      $('a-price').classList.toggle('soft', hot);
      set($('a-go'), hot ? clinic.open ? 'Позвонить' : 'Что делать' : 'Выбрать день'); $('a-go').setAttribute('href', hot && clinic.open ? 'tel:+77000000000' : '#zapis');
    }

    // Заявка
    $('v-call').hidden = !hot; $('v-form').hidden = hot;
    if (hot) {
      set($('v-call').firstElementChild, clinic.open ? 'Звоните, не ждите ответа в переписке' : 'Клиника сейчас закрыта');
      set($('v-open'), clinic.text);
      set($('v-phone'), clinic.open ? 'Позвонить в клинику' : 'Позвонить после открытия');
    }
    set($('v-h'), visit.name); set($('v-price'), visit.price);
    set($('v-why'), why(visit));
    set($('v-tooth'), tooth ? `${sign === 'net' ? 'Нет зуба' : 'Зуб'} ${tooth}: ${toothName(tooth)}${sign && !hot && sign !== 'net' ? `. Беспокоит: ${SIGNS[sign].say}` : ''}` : sign && !hot ? `Беспокоит: ${SIGNS[sign].say}. Зуб покажете на приёме` : 'Зуб не выбран, покажете на приёме');
    $('v-clear').hidden = !tooth && !sign;
    const care = !tooth ? [] : sign === 'net' ? tooth[1] === '8' ? [] : [[visits.implant.name, visits.implant.price]] : svc === 'osmotr' ? CARE[group(+tooth[1])] : [];
    $('v-care').hidden = !care.length;
    if (care.length) {
      set($('v-care-h'), sign === 'net' ? 'Сколько стоит имплант' : `Сколько стоит лечение зуба ${tooth}`);
      $('v-list').replaceChildren(...care.map(([name, price]) => { const li = document.createElement('li'); li.append(make('span', name), ' ', make('b', price)); return li; }));
    }
    drawTime();
    set($('v-note'), `${moved ? 'Прежнее время уже прошло, поставили ближайшее. ' : ''}Это пожелание: свободное время администратор назовёт в ответе. В праздники часы могут отличаться.`);
    const code = encodeURIComponent(message());
    $('send').href = WA + code;
    // На экране ровно то, что уйдёт: primerka.js меняет название внутри encodeURIComponent.
    set($('msg'), decodeURIComponent(code));
  }

  let picked = false; // приём выбран строкой прайса, а не жалобой
  const say = text => { $('say').textContent = nice(text); };
  function chooseTooth(code) {
    state.tooth = code; rove(code);
    if (picked && incompatible(state.svc, code)) {
      picked = false; state.estimate = false; state.svc = 'osmotr';
    }
    if (state.sign && state.sign !== 'ostro' && !picked) state.svc = visitFor(state.sign);
    show(state.sign ? 'result' : 'sign'); update();
    say(state.sign ? `Зуб ${code}. ${$('a-visit').textContent}, ${$('a-price').textContent}` : `Зуб ${code}, ${toothName(code)}. Отметьте, что беспокоит`);
  }
  box.addEventListener('click', event => { const b = event.target.closest('.tooth'); if (b) chooseTooth(b.dataset.tooth); });
  $('no-tooth').addEventListener('click', () => { show('sign'); update(); $('signs').firstElementChild.focus({ preventScroll: true }); });
  $('signs').addEventListener('click', event => {
    const b = event.target.closest('[data-sign]'); if (!b) return;
    state.sign = b.dataset.sign; picked = false; state.estimate = false;
    if (state.sign !== 'ostro') state.svc = visitFor(state.sign);
    show('result'); update(); $('a-visit').focus({ preventScroll: true });
  });
  $('a-back').addEventListener('click', () => { show('sign'); ($('signs').querySelector('[aria-pressed=true]') || $('signs').firstElementChild).focus({ preventScroll: true }); });
  $('v-clear').addEventListener('click', () => {
    state.tooth = state.sign = ''; if (!picked) { state.svc = 'osmotr'; state.estimate = false; }
    show('tooth'); update(); $('v-h').focus({ preventScroll: true }); say('Зуб и жалоба убраны');
  });

  // Боль терпимая: возвращаемся к обычной заявке, выбранное сохраняется.
  $('v-calm').addEventListener('click', () => {
    state.sign = 'bol'; if (!picked) state.svc = visitFor('bol');
    show('result'); update(); $('v-h').focus({ preventScroll: true });
  });

  // При выборе из прайса сохраняем день и совместимые данные со схемы.
  function toForm() {
    if (state.sign === 'ostro') state.sign = '';
    if (state.sign === 'net' && !['osmotr', 'konsult'].includes(state.svc)) state.sign = state.tooth = '';
    if (incompatible(state.svc, state.tooth)) state.tooth = '';
    show(state.sign ? 'result' : state.tooth ? 'sign' : 'tooth'); update();
    $('v-h').focus({ preventScroll: true }); $('zapis').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
  }
  $('uslugi').addEventListener('click', event => {
    const b = event.target.closest('[data-svc]'); if (!b) return;
    // На имплант сначала записывают на консультацию, расчёт уходит вместе с заявкой.
    state.estimate = b.dataset.svc === 'implant'; state.svc = state.estimate ? 'konsult' : b.dataset.svc; picked = true; toForm();
  });
  $('implant-go').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); state.svc = 'konsult'; picked = true; state.estimate = true; toForm();
  });

  $('zapis').addEventListener('submit', event => event.preventDefault());
  $('zapis').addEventListener('change', event => {
    if (event.target.name === 'day') state.day = event.target.value;
    else if (event.target.name === 'part') state.part = event.target.value;
    else return;
    settle(); moved = false; update();
  });
  $('v-name').addEventListener('input', update);

  // Страница могла долго лежать открытой: если время ушло, сначала показываем новое.
  const tick = () => { if (settle()) { moved = true; update(); return true; } update(); return false; };
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  $('send').addEventListener('click', event => { if (tick()) { event.preventDefault(); $('days').scrollIntoView({ block: 'center' }); } });
  // Название в примерке сменили: сообщение собирается заново.
  new MutationObserver(update).observe(document.querySelector('.wordmark'), { childList: true, characterData: true, subtree: true });

  /* ---------- чек импланта ---------- */
  const options = all('.opts input'), rows = new Map();
  function recount() {
    options.forEach((input, i) => {
      if (input.checked && !rows.has(i)) {
        const row = make('div', '', 'r-row opt add'); row.append(make('span', input.dataset.name), make('b', money(+input.dataset.price)));
        const next = options.findIndex((_, j) => j > i && rows.has(j));
        $('r-rows').insertBefore(row, next < 0 ? null : rows.get(next)); rows.set(i, row);
      } else if (!input.checked && rows.has(i)) { rows.get(i).remove(); rows.delete(i); }
    });
    set($('r-total'), 'от ' + money(estimate().sum)); update();
  }
  options.forEach(input => input.addEventListener('change', recount));

  settle(); recount();
  addEventListener('pageshow', event => { if (event.persisted) tick(); else recount(); });
})();
