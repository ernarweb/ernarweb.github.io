'use strict';

const cabins = [
  { name: 'Малый', limit: 4, rates: [5000, 6000] },
  { name: 'Средний', limit: 6, rates: [6500, 8000] },
  { name: 'Большой', limit: 10, rates: [9000, 11000] }
];
const extras = [
  { name: 'Берёзовый веник', price: 1500 },
  { name: 'Дубовый веник', price: 2000 },
  { name: 'Банный набор', price: 1000 }
];
const grillPrice = 3000;
// Государственные праздники Казахстана и 31 декабря: тариф как в выходные, цену подтверждает администратор.
const holidays = ['01-01', '01-02', '01-07', '03-08', '03-15', '03-21', '03-22', '03-23', '05-01', '05-07', '05-09', '07-06', '10-25', '12-16', '12-31'];
const broomLimit = 10;
const modes = { 60: 'Мягко', 75: 'Обычно', 90: 'Жарко' };
const hour = 3600000;
const day = 24 * hour;
const weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const time = value => String(value).padStart(2, '0') + ':00';
const money = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const plural = (n, one, few, many) => n === 1 ? one : n >= 2 && n <= 4 ? few : many;
const hours = n => n + '\u00a0' + plural(n, 'час', 'часа', 'часов');
const guests = (n, genitive = false) => n + ' ' + (genitive
  ? plural(n, 'гостя', 'гостей', 'гостей')
  : plural(n, 'гость', 'гостя', 'гостей'));
const fits = count => cabins.findIndex(cabin => cabin.limit >= count);
const rateFor = (cabin, date) => cabin.rates[Number(date.weekend || date.holiday)];

// Дату храним как полночь местного календаря на шкале UTC. Пояс устройства не участвует.
function calendar(now) {
  const local = now + 5 * hour;
  const midnight = Math.floor(local / day) * day;
  const earliest = Math.max(11, Math.ceil((local - midnight) / hour) + 4);
  const first = earliest <= 22 ? midnight : midnight + day;
  return Array.from({ length: 10 }, (_, index) => {
    const stamp = first + index * day;
    const date = new Date(stamp);
    const weekday = date.getUTCDay();
    const monthIndex = date.getUTCMonth();
    const month = months[monthIndex];
    const number = date.getUTCDate();
    return {
      stamp, number, month, weekday: weekdays[weekday],
      label: number + ' ' + month + ' ' + date.getUTCFullYear() + ' года',
      weekend: weekday === 0 || weekday >= 5,
      holiday: holidays.includes(date.toISOString().slice(5, 10)),
      today: stamp === midnight,
      from: stamp === midnight ? earliest : 11
    };
  });
}

function initialChoice() {
  return { count: 2, cabin: 0, date: null, start: 18, duration: 2, heat: 75, quantities: [0, 0, 0], grill: false };
}

function adjust(choice, dates) {
  const selected = dates.find(d => d.stamp === choice.date) || dates[0];
  choice.date = selected.stamp;
  choice.count = Math.max(1, Math.min(10, choice.count));
  choice.cabin = Math.max(fits(choice.count), Math.min(2, choice.cabin));
  choice.start = Math.max(selected.from, Math.min(22, choice.start));
  choice.duration = Math.max(2, Math.min(24 - choice.start, choice.duration));
  choice.quantities[0] = Math.min(broomLimit, choice.quantities[0]);
  choice.quantities[1] = Math.min(broomLimit - choice.quantities[0], choice.quantities[1]);
  choice.quantities[2] = Math.min(choice.count, choice.quantities[2]);
  return selected;
}

function estimate(choice, date) {
  const cabin = cabins[choice.cabin];
  const rate = rateFor(cabin, date);
  const rent = rate * choice.duration;
  const start = time(choice.start);
  const finish = time(choice.start + choice.duration);
  const fire = time(choice.start - 3);
  const items = [];
  choice.quantities.forEach((qty, i) => {
    if (qty) items.push({ label: extras[i].name + ' × ' + qty, cost: extras[i].price * qty });
  });
  if (choice.grill) items.push({ label: 'Уголь и шампуры', cost: grillPrice });
  const total = items.reduce((sum, item) => sum + item.cost, rent);
  const message = [
    'Здравствуйте! Хочу забронировать баню «Поддай».',
    `${cabin.name} домик, ${guests(choice.count)}.`,
    `${date.label}, с ${start} до ${finish} (${hours(choice.duration)}).`,
    `Натопите ${choice.heat === 75 ? 'как обычно' : modes[choice.heat].toLowerCase()}, примерно до ${choice.heat} °C.`,
    `Домик: ${hours(choice.duration)} по ${money(rate)}, ${money(rent)}.`,
    ...(items.length ? items.map(item => item.label + ' — ' + money(item.cost)) : ['Без дополнений.']),
    `Итого примерно ${money(total)}.`,
    ...(date.holiday ? ['Подскажите праздничную цену.'] : []),
    'Подтвердите, пожалуйста, время и сумму. Какие условия предоплаты и отмены?'
  ].join('\n');
  return { rate, rent, items, total, start, finish, fire, message };
}

function changeGuests(choice, delta) {
  const auto = choice.cabin === fits(choice.count);
  choice.count = Math.max(1, Math.min(10, choice.count + delta));
  if (auto || cabins[choice.cabin].limit < choice.count) choice.cabin = fits(choice.count);
}

function init() {
  const byId = id => document.getElementById(id);
  const choice = initialChoice();
  const start = byId('start');
  const duration = byId('duration');
  const days = byId('days');
  const grill = byId('grill');
  const send = byId('send');
  const houses = Array.from(document.querySelectorAll('.choose'));
  const heat = Array.from(byId('heat').children);
  let dates = [];
  let timer;
  let failed = false;

  function recover(error) {
    failed = true;
    clearTimeout(timer);
    document.body.classList.remove('active');
    console.error(error);
  }

  function onClick(button, action) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      action();
      refresh();
    });
  }

  function stepper(box, label, change) {
    const value = box.querySelector('output');
    const [less, more] = box.querySelectorAll('button');
    if (label) {
      less.setAttribute('aria-label', 'Убавить — ' + label);
      more.setAttribute('aria-label', 'Добавить — ' + label);
    }
    onClick(less, () => change(-1));
    onClick(more, () => change(1));
    return (n, min, max) => {
      value.textContent = n;
      less.setAttribute('aria-disabled', String(n <= min));
      more.setAttribute('aria-disabled', String(n >= max));
    };
  }

  byId('total').setAttribute('aria-live', 'polite');
  const showGuests = stepper(byId('count').parentNode, '', delta => changeGuests(choice, delta));
  const counters = extras.map((item, i) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = '<span></span><div class="step"><button type="button">−</button>' +
      '<output></output><button type="button">+</button></div>';
    const title = row.firstElementChild;
    title.textContent = item.name;
    const price = document.createElement('small');
    price.textContent = money(item.price) + (i === 2 ? ' · простыня, полотенце и тапочки' : ' за штуку');
    title.appendChild(price);
    const box = row.lastElementChild;
    box.querySelector('output').setAttribute('aria-label', item.name + ', шт.');
    byId('items').appendChild(row);
    return stepper(box, item.name, delta => { choice.quantities[i] += delta; });
  });

  houses.forEach((button, i) => onClick(button, () => { choice.cabin = i; }));
  heat.forEach(button => onClick(button, () => { choice.heat = Number(button.dataset.mode); }));
  start.addEventListener('change', () => { choice.start = Number(start.value); refresh(); });
  duration.addEventListener('change', () => { choice.duration = Number(duration.value); refresh(); });
  grill.addEventListener('change', () => { choice.grill = grill.checked; refresh(); });

  function options(select, min, max, format, value) {
    if (select.options.length !== max - min + 1) {
      select.options.length = 0;
      for (let i = min; i <= max; i++) select.add(new Option(format(i), String(i)));
    }
    select.value = String(value);
  }

  function drawDays(selected, reset) {
    dates.forEach((date, i) => {
      let button = days.children[i];
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        onClick(button, () => { choice.date = dates[i].stamp; });
        days.appendChild(button);
      }
      if (reset) {
        button.textContent = date.today ? 'Сегодня' : date.weekday;
        const number = document.createElement('b');
        number.textContent = date.number + ' ' + date.month.slice(0, 3);
        button.appendChild(number);
        button.className = date.weekend || date.holiday ? 'weekend' : '';
      }
      button.setAttribute('aria-pressed', String(date === selected));
      button.setAttribute('aria-label', date.weekday + ', ' + date.label + ', ' +
        money(rateFor(cabins[choice.cabin], date)) + ' в час' + (date.holiday ? ', цену уточним' : ''));
    });
    if (reset) days.scrollLeft = days.children[dates.indexOf(selected)].offsetLeft;
  }

  function billLine(name, cost) {
    const item = document.createElement('dt');
    const amount = document.createElement('dd');
    item.textContent = name;
    amount.textContent = money(cost);
    byId('bill').appendChild(item);
    byId('bill').appendChild(amount);
  }

  function update(clockOnly) {
    const next = calendar(Date.now());
    const reset = !dates.length || dates[0].stamp !== next[0].stamp || dates[0].today !== next[0].today;
    if (clockOnly && !reset && dates[0].from === next[0].from) return;
    const previous = { date: choice.date, start: choice.start, duration: choice.duration };
    dates = next;
    const selected = adjust(choice, dates);
    const result = estimate(choice, selected);
    const cabin = cabins[choice.cabin];
    const name = cabin.name + ' домик';
    const length = hours(choice.duration);
    const date = selected.number + ' ' + selected.month;
    const changed = previous.date !== null && (previous.date !== choice.date || previous.start !== choice.start);
    const shortened = previous.duration !== choice.duration;
    const review = byId('review');
    if (!clockOnly) review.textContent = '';
    if (changed || shortened) {
      review.textContent = 'Время изменилось. Проверьте заявку перед отправкой.';
    }

    showGuests(choice.count, 1, 10);
    options(start, selected.from, 22, time, choice.start);
    options(duration, 2, 24 - choice.start, hours, choice.duration);
    drawDays(selected, reset);
    document.body.dataset.heat = choice.heat;
    heat.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.mode) === choice.heat)));
    byId('ready').innerHTML = 'Затопим в <b>' + result.fire + '</b>,<br>к ' +
      result.start + ' будет <b>' + choice.heat + '°</b>';
    byId('selection').textContent = name + ' · ' + length;
    byId('total').textContent = money(result.total);
    const availability = !dates[0].today ? 'Сегодня уже не успеем натопить.' :
      'Сегодня можно с ' + time(dates[0].from) + '.';
    byId('availability').textContent = (changed ? 'Заезд перенесли. ' : shortened ? 'Сократили до закрытия. ' : availability + ' ') +
      date + ', ' + result.start + '–' + result.finish + (selected.holiday ? ' · цену уточним' : ' · ' + money(result.rate) + '/ч');
    houses.forEach((button, i) => {
      const unavailable = cabins[i].limit < choice.count;
      const picked = i === choice.cabin;
      const text = unavailable ? 'Мало мест' : picked ? 'Выбран' : 'Выбрать';
      button.textContent = text;
      button.setAttribute('aria-label', cabins[i].name + ' домик. ' + text);
      button.setAttribute('aria-pressed', String(picked));
      button.setAttribute('aria-disabled', String(unavailable));
    });
    counters.forEach((show, i) => {
      const max = i === 2 ? choice.count : broomLimit - choice.quantities[1 - i];
      show(choice.quantities[i], 0, max);
    });
    grill.checked = choice.grill;

    byId('visit').textContent = name + ', ' + guests(choice.count) + '. ' + date + ', ' + result.start + '–' + result.finish + '.';
    byId('steam-time').textContent = 'Затопим в ' + result.fire + ', к заезду будет ' + choice.heat + '°.';
    byId('bill').textContent = '';
    billLine(length + ' × ' + money(result.rate), result.rent);
    result.items.forEach(item => billLine(item.label, item.cost));
    byId('amount').textContent = money(result.total);
    byId('holiday').textContent = selected.holiday ? 'На эту дату праздничную цену нужно уточнить.' : '';
    byId('message').textContent = result.message;
    send.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(result.message);
  }

  function refresh(clockOnly = false) {
    if (failed) return;
    try { update(clockOnly); } catch (error) { recover(error); }
  }

  const checkTime = () => refresh(true);
  send.addEventListener('click', event => {
    const previous = send.href;
    checkTime();
    if (failed || previous !== send.href) {
      event.preventDefault();
      if (!failed) {
        byId('preview').open = true;
        byId('order').focus();
      }
    }
  });

  function scheduleCheck() {
    if (failed) return;
    const delay = Math.min(30000, hour - (Date.now() - 1) % hour);
    timer = setTimeout(() => { checkTime(); scheduleCheck(); }, delay);
  }
  refresh();
  if (failed) return;
  document.body.classList.add('active');
  scheduleCheck();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkTime(); });
  window.addEventListener('pageshow', checkTime);
  window.addEventListener('focus', checkTime);
}

if (typeof document !== 'undefined') init();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initialChoice, calendar, adjust, estimate, changeGuests };
}
