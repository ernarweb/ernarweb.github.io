'use strict';

(function () {
  const signs = {
    bol: 'болит или ноет', holod: 'ноет от холодного', skol: 'скол или выпала пломба',
    desna: 'кровит десна', nalet: 'налёт или камень', net: 'нет зуба',
    ostro: 'острая боль, отёк или температура'
  };
  const kids = ['deti', 'moloch', 'borozdki', 'ftor'];
  const order = 'первый второй третий четвёртый пятый шестой седьмой восьмой'.split(' ');
  const rows = [[1, 2], [4, 3]].map(([right, left]) =>
    Array.from({ length: 16 }, (_, i) => i < 8 ? right + String(8 - i) : left + String(i - 7)));
  const toothName = code => [
    code[0] <= 2 ? 'верхний' : 'нижний', order[code[1] - 1],
    '14'.includes(code[0]) ? 'справа' : 'слева'
  ].join(' ');

  const care = {
    front: [['Пломба', 12000], ['Лечение нерва', 20000], ['Винир', 70000], ['Коронка из циркония', 90000]],
    pre: [['Пломба', 12000], ['Лечение нерва', 25000], ['Удаление', 6000], ['Коронка, металлокерамика', 55000]],
    molar: [['Пломба', 15000], ['Лечение нерва, 3–4 канала', 35000], ['Удаление', 8000], ['Коронка, металлокерамика', 55000]],
    wisdom: [['Объёмный снимок', 10000], ['Простое удаление', 15000], ['Сложное удаление', 25000]]
  };
  const careFor = d => care[d <= 3 ? 'front' : d <= 5 ? 'pre' : d <= 7 ? 'molar' : 'wisdom'];
  const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
  const amount = value => Number(value.replace(/\D/g, ''));
  const estimate = (base, extra) => base.concat(extra).reduce((sum, item) => sum + amount(item.price), 0);

  function compatible(id, tooth) {
    if (!tooth) return true;
    const d = +tooth[1];
    if (id === 'mudr') return d === 8;
    if (id === 'vinir') return d <= 5;
    if (id === 'deti' || id === 'moloch') return false;
    if (id === 'borozdki' && d < 4) return false;
    return d !== 8 || !['implant', 'borozdki', 'ftor'].includes(id);
  }

  // Выбранная в прайсе услуга уточняет приём, пока не изменили жалобу.
  function resolveVisit({ tooth, sign, picked }, visits, sum) {
    if (sign === 'ostro') return { id: 'call' };
    const d = +tooth[1];
    let id = picked || 'osmotr';
    if (!picked && sign === 'nalet') id = 'chistka';
    if (!picked && sign === 'net' && d !== 8) id = 'konsult';
    if (id === 'implant') return { ...visits.konsult, id: 'konsult', sum };
    if (id === 'udal' && d === 8) id = 'mudr';
    const visit = { ...visits[id], id };
    const prefix = { plomba: 'Пломба', kanaly: 'Лечение нерва', udal: 'Удаление' }[id];
    if (d && prefix) {
      const match = careFor(d).find(([name]) => name.startsWith(prefix));
      if (match) visit.price = 'от ' + money(match[1]);
    }
    return visit;
  }

  const holidays = new Set(['01-01','01-02','01-07','03-08','03-15','03-21','03-22','03-23',
    '05-01','05-07','05-09','07-06','10-25','12-16']);
  const months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
  const week = 'Вс Пн Вт Ср Чт Пт Сб'.split(' ');
  const periods = [['Утром', 9, 12], ['Днём', 12, 16], ['Вечером', 16, 19]];
  const hour = 3600000;
  function calendar(timestamp) {
    // Все компоненты даты читаем в UTC после сдвига в UTC+5.
    const local = timestamp + 5 * hour;
    const midnight = Math.floor(local / (24 * hour)) * 24 * hour;
    const elapsed = local - midnight;
    const days = Array.from({ length: 8 }, (_, i) => {
      const date = new Date(midnight + i * 24 * hour);
      const id = date.toISOString().slice(0, 10);
      const wd = date.getUTCDay();
      const closed = holidays.has(id.slice(5)) ? 'Праздник' : wd === 0 ? 'Выходной' : '';
      const end = closed ? 0 : wd === 6 ? 15 : 19;
      const soon = i ? 9 : Math.ceil((elapsed + hour / 2) / hour);
      const parts = periods.map(([name, start, finish]) => ({
        name, from: Math.max(start, soon), to: Math.min(finish, end)
      })).filter(p => p.from < p.to);
      const label = date.getUTCDate() + ' ' + months[date.getUTCMonth()];
      const title = closed || (!parts.length ? 'Поздно' : ['Сегодня', 'Завтра'][i] || week[wd]);
      return { id, label, title, end, parts };
    });
    const open = elapsed >= 9 * hour && elapsed < days[0].end * hour;
    const next = days.find((d, i) => d.end && (i || elapsed < 9 * hour));
    const opening = open ? 'Клиника открыта до ' + days[0].end + ':00.' :
      'Клиника закрыта. Откроемся ' + next.label + ' в 9:00.';
    return { days, open, opening };
  }

  function slotFor(days, date, period) {
    const day = days.find(d => d.id === date && d.parts.length) || days.find(d => d.parts.length);
    const part = day.parts.find(p => p.name === period) || day.parts[0];
    return { day, part };
  }

  function message(brand, state, visit, slot, extra) {
    if (visit.id === 'call') return '';
    const { tooth, sign } = state;
    const { day, part } = slot;
    const lines = [`Здравствуйте! Хочу записаться в «${brand}».`, `Приём: ${visit.name}, ${visit.price}`];
    if (kids.includes(visit.id)) lines.push('Запись для ребёнка');
    if (tooth) lines.push(`${sign === 'net' ? 'Нет зуба' : 'Зуб'}: ${tooth} (${toothName(tooth)})`);
    if (sign && !(sign === 'net' && tooth)) lines.push('Беспокоит: ' + signs[sign]);
    if (visit.sum) {
      lines.push('Имплант под ключ: от ' + money(visit.sum));
      if (extra.length) lines.push('В расчёте: ' + extra.map(item => item.name).join(', '));
    }
    lines.push(`Когда удобно: ${day.label}, с ${part.from}:00 до ${part.to}:00`, 'Есть ли свободное время?');
    return lines.join('\n');
  }

  // Центры правой половины верхней дуги, от резца до восьмёрки.
  const points = [[17,20,5],[50,25,14],[82,36,25],[111,53,39],
    [135,77,53],[152,106,69],[161,138,81],[163,171,89]];
  function position(code) {
    const [x,y,angle] = points[code[1] - 1];
    const side = '14'.includes(code[0]) ? -1 : 1;
    const top = code[0] <= 2;
    return { x: (180 + side * x) / 360, y: (top ? y : 376 - y) / 376,
      angle: (top ? 0 : 180) + (top ? side : -side) * angle };
  }
  const codes = rows.flat();
  function nearest(x, y, width, height) {
    let best = 32 * 32, chosen = '';
    for (const code of codes) {
      const p = position(code);
      const distance = (x - p.x * width) ** 2 + (y - p.y * height) ** 2;
      if (distance < best) { best = distance; chosen = code; }
    }
    return chosen;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { signs, rows, toothName, careFor, compatible, resolveVisit, estimate,
      calendar, slotFor, message, nearest, position };
    return;
  }

  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  function set(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }
  function element(tag, value) {
    const el = document.createElement(tag);
    el.textContent = value;
    return el;
  }
  const read = el => ({ name: el.querySelector('span').textContent, price: el.querySelector('b').textContent });
  const services = all('[data-svc]');
  const base = all('#base li').map(read);
  const extras = all('#extras input');
  const visits = { konsult: { name: base[0].name, price: 'бесплатно' } };
  services.forEach(button => { visits[button.dataset.svc] = read(button); });
  const reasons = {
    osmotr: 'Врач посмотрит зубы, объяснит, что нужно лечить, и назовёт цену.',
    chistka: 'Перед чисткой врач проверит состояние дёсен и уточнит цену.',
    konsult: 'Врач посмотрит, как можно восстановить зуб, и уточнит стоимость.',
    deti: 'Ребёнок познакомится с врачом и попробует посидеть в кресле.'
  };
  const state = { tooth: '', sign: '', picked: '', choosing: false };
  const shapes = [
    'M4 11Q20 3 36 11Q38 25 29 36Q20 41 11 36Q2 25 4 11Z',
    'M20 3Q33 8 36 21Q34 36 20 42Q6 36 4 21Q7 8 20 3Z',
    'M20 3Q36 4 37 20Q38 41 20 43Q2 41 3 20Q4 4 20 3Z',
    'M11 3Q16 2 20 4Q35 0 37 13L36 23Q41 47 20 42Q0 47 4 23Q0 4 11 3Z'
  ];
  const grooves = ['M11 17Q20 13 29 17','M12 23L20 18L28 23','M12 22Q20 26 28 22',
    'M10 16Q21 21 30 15M20 19L20 28M10 31Q21 25 30 31'];
  const teeth = {};
  for (const code of codes) {
    const d = +code[1], kind = d < 3 ? 0 : d === 3 ? 1 : d < 6 ? 2 : 3;
    const b = document.createElement('button'), p = position(code);
    b.className = 'tooth';
    b.dataset.tooth = code;
    b.tabIndex = code === '18' ? 0 : -1;
    b.setAttribute('aria-label', 'Зуб ' + code + ', ' + toothName(code));
    b.style.left = (100 * p.x) + '%';
    b.style.top = (100 * p.y) + '%';
    b.style.setProperty('--angle', p.angle + 'deg');
    b.style.setProperty('--size', [36,36,37,36][kind] + 'px');
    b.innerHTML = `<svg viewBox="0 0 40 46" preserveAspectRatio="none" aria-hidden="true"><path class="enamel" d="${shapes[kind]}"/><path class="groove" d="${grooves[kind]}"/></svg><span>${code}</span>`;
    $('teeth').append(b);
    teeth[code] = b;
  }
  function focusTooth(code) {
    for (const key of codes) teeth[key].tabIndex = key === code ? 0 : -1;
    teeth[code].focus({ preventScroll: true });
  }
  $('teeth').addEventListener('keydown', event => {
    const code = event.target.dataset.tooth;
    const row = rows[0].includes(code) ? 0 : 1, index = rows[row].indexOf(code);
    const target = {
      ArrowLeft: rows[row][(index + 15) % 16], ArrowRight: rows[row][(index + 1) % 16],
      ArrowUp: rows[0][index], ArrowDown: rows[1][index],
      Home: rows[row][0], End: rows[row][15]
    }[event.key];
    if (!target) return;
    event.preventDefault();
    focusTooth(target);
    teeth[target].scrollIntoView({ block: 'nearest' });
  });

  const dayInputs = [], partInputs = [];
  function createSlots(parent, list, count) {
    for (let i = 0; i < count; i++) {
      const label = document.createElement('label'), input = document.createElement('input');
      const caption = element('span', ''), small = element('small', '');
      const title = document.createTextNode('');
      input.type = 'radio';
      input.name = parent;
      caption.append(title, small);
      label.append(input, caption);
      $(parent).append(label);
      list.push({ input, title, small });
    }
  }
  createSlots('days', dayInputs, 8);
  createSlots('parts', partInputs, periods.length);
  function displaySlot(ui, value, title, small, checked, disabled) {
    ui.input.value = value;
    ui.input.disabled = disabled;
    ui.input.checked = checked;
    set(ui.title, title);
    set(ui.small, small);
  }
  let slot, changed = false;
  function drawTime(days) {
    days.forEach((d, i) => displaySlot(dayInputs[i], d.id, d.title, d.label.slice(0, d.label.indexOf(' ') + 4),
      d === slot.day, !d.parts.length));
    periods.forEach(([name], i) => {
      const p = slot.day.parts.find(item => item.name === name);
      displaySlot(partInputs[i], name, name, p ? `${p.from}:00–${p.to}:00` : 'Недоступно',
        p === slot.part, !p);
    });
    set($('note'), (changed ? 'Прежнее время прошло. Проверьте новый вариант. ' : '') +
      'Свободное время подтвердит администратор.');
  }

  function drawCare(visit) {
    const { tooth, sign } = state;
    const list = !tooth ? [] : sign === 'net' ?
      (tooth[1] === '8' || visit.sum ? [] : [[visits.implant.name, amount(visits.implant.price)]]) :
      visit.id === 'osmotr' ? careFor(+tooth[1]) : [];
    $('care').hidden = !list.length;
    if (!list.length) return;
    set($('care-title'), sign === 'net' ? 'Сколько стоит имплант' : 'Цены для этого зуба');
    const ul = $('care-list');
    ul.textContent = '';
    for (const [name, price] of list) {
      const li = document.createElement('li');
      li.append(element('span', name), element('b', (name === 'Объёмный снимок' ? '' : 'от ') + money(price)));
      ul.append(li);
    }
  }

  function drawSelection(visit, clock) {
    const { tooth, sign, picked, choosing } = state;
    const hot = visit.id === 'call';
    $('hint').hidden = choosing;
    $('symptoms').hidden = !choosing;
    set($('which'), tooth ? toothName(tooth) : 'Что беспокоит?');
    for (const code of codes) teeth[code].setAttribute('aria-pressed', String(tooth === code));
    for (const b of all('[data-sign]')) b.setAttribute('aria-pressed', String(b.dataset.sign === sign));
    for (const b of services) b.classList.toggle('on', b.dataset.svc === (picked || (sign && visit.id)));
    const summary = [tooth && toothName(tooth), sign && signs[sign]].filter(Boolean).join(' · ');
    set($('chosen'), summary || (choosing ? 'Зуб покажете на приёме' : 'Услуга из прайса'));
    $('selection').hidden = !choosing && !picked;
    $('urgent').hidden = !hot;
    $('regular').hidden = hot;
    set($('visit'), hot ? 'Острая боль, отёк или температура' : visit.name);
    set($('price'), hot ? 'Звоните сейчас' : visit.price);
    set($('go'), hot ? (clock.open ? 'В клинику' : '103') : 'К заявке');
    $('go').href = hot ? (clock.open ? $('phone').getAttribute('href') : 'tel:103') : '#zapis';
    if (hot) {
      set($('opening'), clock.opening);
      set($('phone'), clock.open ? 'В клинику' : 'Телефон клиники');
      $('send').removeAttribute('href');
      set($('msg'), '');
      return 'Не ждите ответа в чате. ' + clock.opening + ' При отёке лица, температуре или затруднённом глотании звоните 103.';
    }
    const why = visit.sum ? 'Имплант под ключ от ' + money(visit.sum) + '. Расчёт приложим к заявке.' :
      reasons[visit.id] || 'Врач уточнит объём работы и цену на осмотре.';
    set($('why'), why);
    drawCare(visit);
    return [summary, visit.name, visit.price, why].filter(Boolean).join('. ');
  }

  function update(action, value) {
    const clock = calendar(Date.now());
    const previous = slot;
    const date = action === 'days' ? value : previous && previous.day.id;
    const period = action === 'parts' ? value : previous && previous.part.name;
    slot = slotFor(clock.days, date, period);
    const moved = previous && (previous.day.id !== slot.day.id ||
      previous.part.name !== slot.part.name || previous.part.from !== slot.part.from);
    if (action === 'days' || action === 'parts') changed = false;
    else if (moved) changed = true;
    const extra = extras.filter(input => input.checked).map(input => read(input.parentElement));
    const sum = estimate(base, extra);
    set($('sum'), 'от ' + money(sum));
    const visit = resolveVisit(state, visits, sum);
    const answer = drawSelection(visit, clock);
    if (visit.id !== 'call') {
      drawTime(clock.days);
      const text = message(document.querySelector('.wordmark').textContent.trim(), state, visit, slot, extra);
      const encoded = encodeURIComponent(text);
      set($('msg'), decodeURIComponent(encoded));
      $('send').href = 'https://wa.me/77000000000?text=' + encoded;
    }
    if (action === 'estimate') set($('say'), 'Имплант под ключ от ' + money(sum));
    else if (action === 'choose') set($('say'), state.choosing && !state.sign && !state.picked ?
      (state.tooth ? toothName(state.tooth) + '. ' : '') + 'Отметьте, что беспокоит. ' + visit.name + ', ' + visit.price : answer);
    else if (action === 'tick' && moved && visit.id !== 'call') set($('say'), $('note').textContent);
    return moved;
  }

  $('arch').addEventListener('click', event => {
    if (event.target.closest('.inside button')) return;
    const b = event.target.closest('.tooth');
    const box = $('arch').getBoundingClientRect();
    const code = event.detail === 0 && b ? b.dataset.tooth :
      nearest(event.clientX - box.left, event.clientY - box.top, box.width, box.height);
    if (!code) return;
    state.tooth = code;
    state.choosing = true;
    if (!compatible(state.picked, code)) state.picked = '';
    focusTooth(code);
    update('choose');
  });
  $('unknown').addEventListener('click', () => {
    state.choosing = true;
    update('choose');
    $('signs').firstElementChild.focus({ preventScroll: true });
  });
  function chooseSign(sign) {
    state.sign = sign;
    state.picked = '';
    update('choose');
  }
  $('signs').addEventListener('click', event => {
    if (event.target.dataset.sign) chooseSign(event.target.dataset.sign);
  });
  $('clear').addEventListener('click', () => {
    const code = state.tooth || '18';
    Object.assign(state, { tooth: '', sign: '', picked: '', choosing: false });
    update('choose');
    focusTooth(code);
    $('zuby').scrollIntoView({ block: 'start' });
  });
  $('calm').addEventListener('click', () => {
    chooseSign('bol');
    $('zapis').focus({ preventScroll: true });
  });
  function toBooking() {
    $('zapis').focus({ preventScroll: true });
    $('zapis').scrollIntoView({ block: 'start' });
  }
  $('go').addEventListener('click', event => {
    if (state.sign === 'ostro') { update('tick'); return; }
    event.preventDefault();
    toBooking();
  });
  function pick(id) {
    if (state.sign !== 'ostro') {
      if (state.sign === 'net' && !['osmotr','implant'].includes(id)) state.sign = state.tooth = '';
      if (!compatible(id, state.tooth)) state.tooth = '';
      if (kids.includes(id)) state.sign = '';
      state.choosing = Boolean(state.tooth || state.sign);
      state.picked = id;
    }
    update('choose');
    toBooking();
  }
  services.forEach(b => {
    b.disabled = false;
    b.addEventListener('click', () => pick(b.dataset.svc));
  });
  $('consult').addEventListener('click', () => pick('implant'));
  extras.forEach(input => {
    input.disabled = false;
    input.addEventListener('change', () => update('estimate'));
  });
  $('zapis').addEventListener('change', event => update(event.target.name, event.target.value));
  $('send').addEventListener('click', event => {
    if (update('tick') || changed) {
      event.preventDefault();
      changed = false;
      $('days').scrollIntoView({ block: 'center' });
    }
  });
  update('init');
  for (const id of ['zuby','result','zapis','pick-tip','consult']) $(id).hidden = false;
  const tick = () => update('tick');
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('pageshow', tick);
  new MutationObserver(tick).observe(document.querySelector('.wordmark'), {
    characterData: true, childList: true, subtree: true
  });
})();
