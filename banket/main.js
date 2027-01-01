'use strict';

const money = value => value.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₸';
const pad = value => String(value).padStart(2, '0');
const iso = date => date.toISOString().slice(0, 10);
const longDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
});
const shortDate = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'
});
const dateWords = day => longDate.format(new Date(day + 'T00:00:00Z'));

function guestLabel(count) {
  const last = count % 10;
  if (count % 100 >= 11 && count % 100 <= 14) return 'гостей';
  return last === 1 ? 'гость' : last >= 2 && last <= 4 ? 'гостя' : 'гостей';
}

function localClock(timestamp) {
  const date = new Date(timestamp + 5 * 3600000);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const lastDay = new Date(Date.UTC(year + 1, month + 1, 0)).getUTCDate();
  return {
    today: iso(date),
    tomorrow: iso(new Date(Date.UTC(year, month, day + 1))),
    prepared: iso(new Date(Date.UTC(year, month, day + 3))),
    limit: iso(new Date(Date.UTC(year + 1, month, Math.min(day, lastDay)))),
    minute: date.getUTCHours() * 60 + date.getUTCMinutes() + (date.getUTCSeconds() || date.getUTCMilliseconds() ? 1 : 0)
  };
}

function defaultDay(clock, lunch) {
  const date = new Date((lunch ? clock.prepared : clock.today) + 'T00:00:00Z');
  const weekday = date.getUTCDay();
  const offset = lunch ? (weekday === 6 ? 2 : weekday === 0 ? 1 : 0) : 21 + 6 - weekday;
  date.setUTCDate(date.getUTCDate() + offset);
  return iso(date);
}

// 1 и 2 января зал закрыт для просмотра.
const closed = day => /-01-0[12]$/.test(day);
function openDay(day) {
  const date = new Date(day + 'T00:00:00Z');
  while (closed(iso(date))) date.setUTCDate(date.getUTCDate() + 1);
  return iso(date);
}

const hours = { lunch: [12, 14], visit: [10, 19.5], banquet: [11, 20] };
function schedule(clock, mode, day) {
  const [start, end] = hours[mode];
  const earliestVisit = clock.minute + 120;
  const min = mode === 'visit'
    ? openDay(earliestVisit > end * 60 ? clock.tomorrow : clock.today)
    : clock.prepared;
  const times = [];
  if (/^\d{4}-\d{2}-\d{2}$/.test(day) && day >= min && day <= clock.limit && !(mode === 'visit' && closed(day)) &&
      Number.isFinite(Date.parse(day)) && iso(new Date(day)) === day) {
    for (let m = start * 60; m <= end * 60; m += 30) {
      if (day !== clock.today || m >= earliestVisit) times.push(pad(Math.floor(m / 60)) + ':' + pad(m % 60));
    }
  }
  return { min, times };
}

function minGuests(day, lunch) {
  return !lunch && [5, 6, 0].includes(new Date(day + 'T00:00:00Z').getUTCDay()) ? 60 : 30;
}

function quote(count, price, extras) {
  const food = count * price;
  const service = food / 10;
  const total = extras.reduce((sum, item) => sum + item.price, food + service);
  return { food, service, total, tables: Math.ceil(count / 10) };
}

// A central aisle separates the two banks of tables. An odd table closes the aisle.
function layout(tables, lunch) {
  const points = [];
  const put = (x, y, scale) => points.push({ x, y, scale });
  if (lunch) {
    const cols = Math.ceil(Math.sqrt(tables * .8));
    const rows = Math.ceil(tables / cols);
    for (let row = 0; row < rows; row++) {
      const n = Math.min(cols, tables - row * cols);
      for (let i = 0; i < n; i++) {
        put(350 + (i - (n - 1) / 2) * (650 / cols), 251 + (row - (rows - 1) / 2) * Math.min(140, 470 / rows), 1);
      }
    }
  } else {
    const side = Math.floor(tables / 2);
    const columns = side > 5 ? [Math.ceil(side / 2), Math.floor(side / 2)] : [side];
    columns.forEach((n, col) => {
      const x = side > 5 ? 68 + col * 108 : 132;
      const step = Math.min(165, 510 / n);
      for (let i = 0; i < n; i++) {
        const y = 270 + (i - (n - 1) / 2) * step;
        const scale = side > 5 || n === 5 ? .9 : 1.16;
        put(x, y, scale);
        put(700 - x, y, scale);
      }
    });
    if (tables % 2) put(350, 432, 1.12);
  }
  return points;
}

function start() {
  const $ = id => document.getElementById(id);
  const occasion = $('occasion');
  const guests = $('guests');
  const range = $('range');
  const day = $('day');
  const time = $('time');
  const visitDay = $('visit-day');
  const visitTime = $('visit-time');
  const lunch = () => occasion?.value === 'lunch';
  let dateChosen = false;
  let initialized = false;
  const chosen = select => select.selectedOptions[0].textContent;
  const lead = $('lead');
  const leadAlt = lead.alt;
  const originalTitle = document.title;

  const heads = {
    wedding: ['Стол молодых', 2, '#ffae78'],
    uzatu: ['Стол невесты', 3, '#e2b9e1'],
    sundet: ['Стол семьи', 4, '#b1d8ee'],
    tusau: ['Стол семьи', 3, '#a5dfbf'],
    anniversary: ['Стол юбиляра', 1, '#f2d37e'],
    work: ['Президиум', 6, '#c3c8fb']
  };
  let lastPlan;
  function draw(tables) {
    const key = occasion.value + tables;
    if (key === lastPlan) return;
    lastPlan = key;
    let description = (lunch() ? 'Длинных общих столов' : 'Круглых столов') + ' по 10 мест: ' + tables + '.';
    if (!lunch()) {
      const [name, seats, light] = heads[occasion.value];
      $('head-name').textContent = name;
      $('head-decor').innerHTML = Array.from({ length: seats }, (_, i) =>
        '<rect x="' + (340 + (i - (seats - 1) / 2) * 28) + '" y="87" width="20" height="15" rx="5" fill="white" stroke="#b99a84"/>'
      ).join('') + '<use href="#flowers" x="250" y="123"/><use href="#flowers" x="450" y="123"/>';
      $('stage-decor').innerHTML = [257, 443].map(x =>
        '<path d="M' + x + ' 28l-17 56h34z" fill="' + light + '" opacity=".36"/><circle cx="' + x + '" cy="28" r="6" fill="' + light + '"/>'
      ).join('');
      description += ' ' + name + ', сцена с экраном и танцпол.';
    }
    $('hall').setAttribute('aria-label', description + ' Вход внизу по центру.');
    const setting = lunch() ? '<use href="#long-table"/>' : '<use href="#table"/><use href="#flowers"/>';
    $('seating').innerHTML = layout(tables, lunch()).map(({ x, y, scale }) =>
      '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' + setting + '</g>'
    ).join('');
  }

  const bouquetNames = {
    wedding: 'Цветы на стол молодых',
    uzatu: 'Цветы на стол невесты',
    anniversary: 'Цветы на стол юбиляра'
  };
  const endTime = () => ({ 30000: '01:00', 60000: '02:00' })[$('late').value] || '24:00';

  function extrasList() {
    const list = [];
    if (lunch()) return list;
    if ($('hot').checked) list.push({ name: 'Шоу-вынос горячего', price: Number($('hot').value) });
    if (bouquetNames[occasion.value] && $('bouquet').checked) list.push({
      name: bouquetNames[occasion.value], price: Number($('bouquet').value), from: true
    });
    if (Number($('late').value)) list.push({
      name: 'Продление до ' + endTime(),
      price: Number($('late').value)
    });
    return list;
  }

  function link(id, message, valid) {
    const target = $(id);
    if (valid) {
      target.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(message);
      target.removeAttribute('aria-disabled');
    } else {
      target.removeAttribute('href');
      target.setAttribute('aria-disabled', 'true');
    }
  }

  function calculate() {
    const count = Number(range.value);
    const menu = document.querySelector('input[name="menu"]:checked');
    const name = lunch() ? 'Поминальный обед' : menu.closest('label').querySelector('strong').textContent;
    const price = lunch() ? Number($('lunch-price').dataset.price) : Number(menu.value);
    const extras = extrasList();
    const { food, service, total, tables } = quote(count, price, extras);
    const tableText = tables + (tables < 5 ? ' стола' : ' столов');
    draw(tables);
    const totalText = money(total);
    $('tables').textContent = tableText;
    $('finish').textContent = endTime();
    $('total').textContent = totalText;
    $('bar-choice').textContent = count + ' ' + guestLabel(count);
    const extraRows = extras.map(item => [item.name, (item.from ? 'от ' : '') + money(item.price)]);
    const rows = [
      [name + ', ' + count + ' × ' + money(price), money(food)],
      ['Обслуживание 10%', money(service)],
      ...extraRows, ['Итого примерно', totalText]
    ];
    $('bill').textContent = '';
    $('bill').append(...rows.map(([title, value]) => {
      const row = document.createElement('div');
      row.className = 'bill-row';
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = title;
      dd.textContent = value;
      row.append(dt, dd);
      return row;
    }));
    const valid = Boolean(time.value && day.value && guests.value && guests.validity.valid);
    const message = valid ? [
      ...(lunch()
        ? ['Здравствуйте. Хотим провести поминальный обед.']
        : ['Здравствуйте! Хотим заказать зал. Повод: ' + chosen(occasion) + '.']),
      dateWords(day.value) + ', с ' + time.value + ' до ' + (lunch() ? '16:00' : endTime()) + '.',
      'Гостей: ' + count + (lunch() ? '. Длинных общих столов: ' : '. Круглых столов: ') + tables + '.',
      ...(lunch() ? ['Без музыки и экрана.'] : ['Меню: ' + name + '.']),
      ...(!extraRows.length ? [] : ['Дополнения: ' + extras.map(item => item.name).join(', ') + '.']),
      'Примерно ' + totalText + ' с обслуживанием (10%).',
      'Подтвердите, пожалуйста, дату, время и сумму.'
    ].join('\n') : time.value && day.value ? 'Гостей ' + $('guest-limits').textContent + '.' : 'Выберите дату и время.';
    $('message').textContent = message;
    link('send', message, valid);
  }

  const guestWarning = 'В этот день минимум 60 гостей. Расчёт обновлён для 60 человек.';
  function setGuests(value, typing = false) {
    const min = Number(range.min);
    const count = Math.min(200, Math.max(min, Math.round(Number(value) || min)));
    if (!typing) guests.value = count;
    range.value = count;
    range.style.setProperty('--fill', ((count - min) / (200 - min) * 100) + '%');
    if (count > min && $('date-note').textContent === guestWarning) $('date-note').textContent = '';
    $('less').disabled = count <= min;
    $('more').disabled = count >= 200;
    calculate();
  }

  function updateTime(clock, visit, reset, automatic) {
    const date = visit ? visitDay : day;
    const select = visit ? visitTime : time;
    const mode = visit ? 'visit' : lunch() ? 'lunch' : 'banquet';
    const note = visit ? $('visit-note') : $('date-note');
    const old = select.value;
    const { min, times } = schedule(clock, mode, date.value);
    date.min = min;
    date.max = clock.limit;
    const preferred = mode === 'banquet' ? '18:00' : times[0];
    const next = !reset && times.includes(old) ? old : times.includes(preferred) ? preferred : times[0];
    if (select.length !== times.length || select.options[0]?.value !== times[0]) {
      select.textContent = '';
      select.append(...times.map(value => new Option(value, value)));
    }
    select.disabled = !next;
    select.value = next || '';
    if (!times.length) {
      if (date.value && date.value < min && /^\d{4}-\d{2}-\d{2}$/.test(date.value)) {
        const warning = date.value < clock.today ? 'Эта дата уже прошла. Выберите другую.'
          : !visit ? 'Нужно хотя бы 3 дня на подготовку.'
          : closed(date.value) ? '1 и 2 января зал не показываем. Выберите другой день.'
          : 'На сегодня запись закончилась. Выберите другой день.';
        if (note.textContent !== warning) note.textContent = warning;
      } else {
        const warning = visit && closed(date.value) ? '1 и 2 января зал не показываем. Выберите другой день.' : 'Выберите день с ' + dateWords(min) + ' по ' + dateWords(date.max) + ' включительно.';
        if (note.textContent !== warning) note.textContent = warning;
      }
    } else if (old && old !== next && !reset) {
      note.textContent = 'Прежнее время уже недоступно. Проверьте новое время: ' + next + '.';
    } else if (!automatic) {
      note.textContent = '';
    }
  }

  function refresh(reset = false, automatic = false) {
    const clock = localClock(Date.now());
    updateTime(clock, false, reset, automatic);
    const min = time.value ? minGuests(day.value, lunch()) : 30;
    $('guest-limits').textContent = 'от ' + min + ' до 200';
    const dateLink = $('change-day');
    dateLink.textContent = time.value ? shortDate.format(new Date(day.value)) : 'Выбрать дату';
    dateLink.setAttribute('aria-label', 'Изменить дату. ' + dateLink.textContent);
    const previous = Number(range.value);
    guests.min = range.min = String(min);
    if (previous < min) $('date-note').textContent = guestWarning;
    setGuests(previous, automatic && document.activeElement === guests && previous >= min);
  }

  function refreshVisit(automatic = false) {
    updateTime(localClock(Date.now()), true, false, automatic);
    const valid = Boolean(visitDay.value && visitTime.value);
    const message = valid
      ? (lunch() ? 'Здравствуйте.' : 'Здравствуйте!') + ' Хочу посмотреть зал ' + dateWords(visitDay.value) + ' в ' + visitTime.value + '. Подтвердите, пожалуйста, день и время просмотра.'
      : 'Выберите день и время просмотра.';
    link('visit-send', message, valid);
  }

  function changeOccasion() {
    const modeChanged = document.body.classList.contains('memorial') !== lunch();
    document.body.classList.toggle('memorial', lunch());
    if (!dateChosen && (modeChanged || !initialized)) day.value = defaultDay(localClock(Date.now()), lunch());
    const bouquetName = bouquetNames[occasion.value];
    $('bouquet').closest('label').hidden = !bouquetName;
    $('bouquet-name').textContent = bouquetName || '';
    if (modeChanged || !initialized) {
      const image = lunch() ? 'servirovka' : 'zal_belyy';
      lead.srcset = 'assets/' + image + '-m.jpg 760w, assets/' + image + '.jpg 1600w';
      lead.src = 'assets/' + image + '.jpg';
      lead.alt = lunch() ? 'Сервировка стола' : leadAlt;
      document.title = lunch() ? 'Поминальный обед в Петропавловске' : originalTitle;
    }
    refresh(modeChanged);
    if (initialized) refreshVisit(true);
  }

  function watchTime(id, refreshBlock) {
    $(id).onclick = event => {
      const href = $(id).getAttribute('href');
      refreshBlock();
      if (!href || href !== $(id).getAttribute('href')) event.preventDefault();
    };
    // После границы получаса меняется список допустимых просмотров.
    let last = Date.now();
    function tick() {
      const now = Date.now();
      if (Math.ceil(now / 1800000) !== Math.ceil(last / 1800000) || localClock(now).today !== localClock(last).today) {
        refreshBlock();
      }
      last = now;
      setTimeout(tick, Math.min(30000, 1800000 - (now - 1) % 1800000));
    }
    tick();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshBlock(); });
    window.addEventListener('pageshow', refreshBlock);
  }

  function startVisit() {
    visitDay.value = openDay(localClock(Date.now()).tomorrow);
    visitDay.onchange = visitTime.onchange = () => refreshVisit();
    refreshVisit();
    watchTime('visit-send', () => refreshVisit(true));
    $('visit').hidden = false;
  }

  function startOrder() {
    $('less').onclick = () => setGuests(Number(range.value) - 1);
    $('more').onclick = () => setGuests(Number(range.value) + 1);
    range.oninput = () => setGuests(range.value);
    guests.oninput = () => {
      if (guests.validity.valid && guests.value) setGuests(guests.value, true);
      else calculate();
    };
    guests.onchange = guests.onblur = () => setGuests(guests.value);
    occasion.onchange = changeOccasion;
    $('choose-lunch').onclick = () => {
      occasion.value = 'lunch';
      changeOccasion();
      occasion.focus({ preventScroll: true });
    };
    document.querySelectorAll('#menu input, #late').forEach(control => { control.onchange = calculate; });
    day.onchange = () => {
      dateChosen = true;
      refresh();
    };
    time.onchange = () => refresh();
    changeOccasion();
    initialized = true;
    watchTime('send', () => refresh(false, true));
    document.body.classList.add('ready');
  }

  startVisit();
  startOrder();
}

start();
