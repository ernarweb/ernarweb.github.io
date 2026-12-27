'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// В узком окне без скрипта ссылки меню остаются прямо в шапке.
const menu = $('.menu');
const nav = $('#nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.header')) toggleMenu(false);
});
menu.hidden = false;
$('.header').classList.add('with-menu');

const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const shortDays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const periods = ['Утро', 'День', 'Вечер', 'Суббота'];
const ages = [1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10];
const ageNumber = age => String(age).replace('.', ',');
const years = age => ageNumber(age) + (age < 5 ? ' года' : ' лет');
const wa = message => 'https://wa.me/77000000000?text=' + encodeURIComponent(message);
const trial = $('#trial-price').textContent;

const supplies = {
  early: 'Сменная обувь для ребёнка и взрослого, вода.',
  school: 'Сменная обувь, тетрадь в клетку и пенал.',
  art: 'Сменная обувь и фартук. Материалы дадим.',
  speech: 'Сменная обувь и тетрадь для домашних игр.',
  after: 'Сменная обувь, школьный рюкзак и перекус.'
};

// У каждой группы один интервал времени. Номера дней совпадают с getUTCDay().
// Название и обе цены берём из видимой таблицы, доступной и без JavaScript.
const groups = [
  { course: 'early',  min: 1.5, max: 2.5, days: [1, 3], start: '09:30', end: '10:10', limit: 5 },
  { course: 'early',  min: 1.5, max: 3,   days: [5, 6], start: '10:00', end: '10:40', limit: 5 },
  { course: 'early',  min: 2.5, max: 4,   days: [2, 4], start: '10:45', end: '11:30', limit: 6 },
  { course: 'early',  min: 3,   max: 4,   days: [1, 4], start: '17:00', end: '17:45', limit: 6 },
  { course: 'school', min: 5,   max: 6,   days: [2, 4], start: '09:30', end: '10:30', limit: 8 },
  { course: 'school', min: 5,   max: 7,   days: [1, 3], start: '17:30', end: '18:30', limit: 8 },
  { course: 'school', min: 5,   max: 7,   days: [5, 6], start: '12:00', end: '13:00', limit: 8 },
  { course: 'art',    min: 3,   max: 5,   days: [2, 4], start: '15:30', end: '16:20', limit: 6 },
  { course: 'art',    min: 4,   max: 6,   days: [2, 4], start: '17:30', end: '18:30', limit: 8 },
  { course: 'art',    min: 3,   max: 6,   days: [5, 6], start: '11:00', end: '11:50', limit: 6 },
  { course: 'art',    min: 7,   max: 10,  days: [1, 3], start: '18:00', end: '19:00', limit: 8 },
  { course: 'art',    min: 7,   max: 10,  days: [5, 6], start: '13:30', end: '14:30', limit: 8 },
  { course: 'speech', min: 3,   max: 10,  days: [3],    start: '11:00', end: '11:40', limit: 1 },
  { course: 'speech', min: 3,   max: 10,  days: [1],    start: '15:00', end: '15:40', limit: 1 },
  { course: 'speech', min: 3,   max: 10,  days: [2],    start: '17:00', end: '17:40', limit: 1 },
  { course: 'speech', min: 3,   max: 10,  days: [6],    start: '10:30', end: '11:10', limit: 1 },
  { course: 'after',  min: 6,   max: 10,  days: [1, 2, 3, 4, 5], start: '13:00', end: '18:00', limit: 10 }
].map(group => {
  const [name, month, single] = $('#' + group.course).cells;
  return {
    ...group,
    name: name.textContent,
    month: month.textContent,
    single: single.textContent,
    take: supplies[group.course],
    ageRange: ageNumber(group.min) + '–' + years(group.max),
    hours: group.start + '–' + group.end
  };
});

// Сравниваем календарные даты и часы центра, даже если телефон в другом поясе.
// Весь Казахстан живёт по UTC+5 без перевода часов. Старые телефоны об этом не знают, поэтому считаем сами.
const centreOffset = 5 * 3600000;
const dateLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC', day: 'numeric', month: 'long'
});
const fullDate = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric'
});
const oneDay = 86400000;
function nowAtCentre() {
  const now = Date.now() + centreOffset;
  // На сегодня записываем не позже чем за полчаса до начала.
  const soon = new Date(now + 1800000);
  const date = Math.floor(now / oneDay) * oneDay;
  return { date, time: soon.getTime() - date >= oneDay ? '24:00' : soon.toISOString().slice(11, 16) };
}

const today = new Date(nowAtCentre().date).getUTCDay();
const state = { age: 5, period: 2, day: today || 1, group: null, date: null };
const fitsAge = group => state.age >= group.min && state.age <= group.max;
function periodOf(group, day) {
  if (day === 6) return 3;
  if (group.start < '12:00') return 0;
  return group.start < '17:00' ? 1 : 2;
}
const fitsPeriod = (group, day) => periodOf(group, day) === state.period;

function nextDates(group, preferredDay) {
  const now = nowAtCentre();
  const dates = [];
  for (let i = 0; i <= 21; i++) {
    if (i === 0 && group.start <= now.time) continue;
    const date = now.date + i * oneDay;
    const day = new Date(date).getUTCDay();
    if (group.days.includes(day)) dates.push(date);
  }
  const first = dates.slice(0, 3);
  const wanted = preferredDay ? dates.find(date => new Date(date).getUTCDay() === preferredDay) : state.date;
  if (dates.includes(wanted) && !first.includes(wanted)) first[2] = wanted;
  return first;
}

function option(box, name, value, label, checked, accessibleLabel) {
  const wrapper = make('label');
  const input = make('input');
  Object.assign(input, { type: 'radio', name, value, checked });
  if (accessibleLabel) input.setAttribute('aria-label', accessibleLabel);
  wrapper.append(input, make('span', '', label));
  box.append(wrapper);
}

const booking = $('#trial-template').content.firstElementChild.cloneNode(true);
const datesBox = booking.querySelector('.dates');
const total = booking.querySelector('.total');
const send = booking.querySelector('.send');

function updateTotal() {
  const { group, date, age } = state;
  const when = `${dateLabel.format(date)} (${shortDays[new Date(date).getUTCDay()].toLowerCase()}) в ${group.start}`;
  total.textContent = 'Пробное занятие — ' + dateLabel.format(date) + ' в ' + group.start + ', примерно ' + trial + '.';
  send.href = wa(`Здравствуйте! Хочу записаться на пробное занятие в «Кубарем». Ребёнку ${years(age)}. ` +
    `${group.name} (${group.ageRange}), ${when}. Пробное занятие стоит примерно ${trial}. Есть свободное место?`);
}

function drawDates(dates, preferredDay) {
  const group = state.group;
  // Показываем все ближайшие дни группы, а выбранным ставим тот, что подходит под фильтр.
  const fits = date => {
    const day = new Date(date).getUTCDay();
    return preferredDay ? day === preferredDay : fitsPeriod(group, day);
  };
  if (!dates.includes(state.date)) state.date = dates.find(fits);
  if (!dates.includes(state.date)) state.date = dates[0];
  const focused = datesBox.contains(document.activeElement);
  datesBox.replaceChildren();
  for (const date of dates) {
    const day = new Date(date).getUTCDay();
    option(datesBox, 'date', date, shortDays[day] + ', ' + dateLabel.format(date),
      state.date === date, days[day] + ', ' + fullDate.format(date) + ' в ' + group.start);
  }
  if (focused) datesBox.querySelector('input:checked').focus({ preventScroll: true });
  updateTotal();
}
datesBox.addEventListener('change', event => {
  state.date = Number(event.target.value);
  updateTotal();
});

// Если страницу не закрывали, уже начавшееся занятие исчезнет из выбора.
function refreshDates() {
  if (!state.group) return;
  const dates = nextDates(state.group);
  if (dates[0] === Number(datesBox.querySelector('input').value)) return;
  const expired = !dates.includes(state.date);
  drawDates(dates);
  if (expired) total.prepend('На прежнюю дату запись закрыта. Проверьте новую. ');
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDates();
});
window.setInterval(refreshDates, 30000);
send.addEventListener('click', event => {
  const previous = state.date;
  refreshDates();
  if (state.date !== previous) event.preventDefault();
});

function openGroup(group, button, preferredDay) {
  const previous = $('#results [aria-expanded="true"]');
  if (previous) {
    previous.setAttribute('aria-expanded', 'false');
    previous.querySelector('.choice-action').textContent = 'Выбрать дату';
    booking.remove();
  }
  state.date = null;
  state.group = null;
  if (previous === button) return;
  state.group = group;
  button.setAttribute('aria-expanded', 'true');
  button.querySelector('.choice-action').textContent = 'Свернуть';
  booking.querySelector('.kit').textContent = 'С собой — ' + group.take[0].toLowerCase() + group.take.slice(1);
  drawDates(nextDates(group, preferredDay), preferredDay);
  button.after(booking);
  if (preferredDay || booking.getBoundingClientRect().bottom > window.innerHeight) {
    button.scrollIntoView({ block: 'start' });
  }
}

function choice(group) {
  const button = make('button', 'choice');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  const limit = group.limit === 1 ? 'индивидуально' : 'до ' + group.limit + ' детей';
  const weekdays = group.days.map(day => shortDays[day]).join(', ');
  button.append(
    make('span', 'choice-title', group.name),
    make('span', 'choice-time', weekdays + ' · ' + group.hours),
    make('span', 'choice-info', group.ageRange + ' · ' + limit),
    make('span', 'choice-cost', `Примерно ${group.month} в месяц или ${group.single} за ${group.course === 'after' ? 'день' : 'занятие'}.`),
    make('span', 'choice-action', 'Выбрать дату')
  );
  button.addEventListener('click', () => openGroup(group, button));
  return button;
}

function showMatches(selected, preferredDay) {
  state.group = null;
  state.date = null;
  booking.remove();
  const results = $('#results');
  results.replaceChildren();
  const matches = groups.filter(group => fitsAge(group) && group.days.some(day => fitsPeriod(group, day)));
  const count = matches.length;
  $('#age-value').textContent = years(state.age);
  $('#match-count').textContent = count ? (count === 1 ? 'Подходит 1 занятие' : (count < 5 ? 'Подходят ' + count + ' занятия' : 'Подходят ' + count + ' занятий'))
    : 'В это время подходящих занятий нет';
  if (!count) {
    results.append(make('p', 'empty', 'Выберите другое время или напишите, в какие дни вам удобно приходить.'));
  }
  let chosen;
  for (const group of matches) {
    const button = choice(group);
    const item = make('div', 'result');
    item.append(button);
    results.append(item);
    if (selected === group) chosen = button;
  }
  const slot = ['утром в будни', 'днём в будни', 'вечером в будни', 'по субботам'][state.period];
  const wish = count ? 'Хочу обсудить расписание и пожелания к занятиям.' :
    'В расписании «Кубарем» не нашли подходящего варианта. Есть ли другие группы?';
  $('#wish').href = wa(`Здравствуйте. Ребёнку ${years(state.age)}. Удобно заниматься ${slot}. ${wish} Рассчитываем на пробное занятие примерно за ${trial}.`);
  if (chosen) {
    chosen.focus({ preventScroll: true });
    openGroup(selected, chosen, preferredDay);
  }
}

function showDay(day) {
  state.day = day;
  $$('.day-buttons button').forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index + 1 === day));
  });
  $$('.weekday').forEach((item, index) => item.classList.toggle('current', index + 1 === day));
}

function fromWeek(group, day) {
  state.period = periodOf(group, day);
  document.querySelectorAll('input[name=period]')[state.period].checked = true;
  showMatches(group, day);
}

function drawWeek() {
  const list = $('.week-grid');
  list.replaceChildren();
  $('#week-hint').textContent = 'Цветом и галочкой отмечены занятия на возраст ' + years(state.age) +
    '. Нажмите на такое занятие, чтобы выбрать дату.';
  for (let day = 1; day <= 6; day++) {
    const column = make('div', 'weekday');
    column.append(make('p', 'day-name', days[day]));
    const entries = groups.filter(group => group.days.includes(day))
      .sort((a, b) => a.start.localeCompare(b.start));
    for (const group of entries) {
      const match = fitsAge(group);
      const row = make(match ? 'button' : 'div', 'session');
      row.append(make('span', 'session-time', group.hours), make('strong', '', group.name),
        make('span', 'session-age', group.ageRange));
      if (match) {
        row.type = 'button';
        row.setAttribute('aria-label', `${days[day]}, ${group.hours}, ${group.name}, ${group.ageRange}. Выбрать дату`);
        row.addEventListener('click', () => fromWeek(group, day));
      }
      column.append(row);
    }
    list.append(column);
  }
  showDay(state.day);
}

ages.forEach(age => option($('#ages'), 'age', age, ageNumber(age), age === state.age, years(age)));
periods.forEach((period, i) => option($('#periods'), 'period', i, period, i === state.period));
for (let day = 1; day <= 6; day++) {
  const button = make('button', '', shortDays[day]);
  button.type = 'button';
  button.setAttribute('aria-label', days[day]);
  button.addEventListener('click', () => showDay(day));
  $('.day-buttons').append(button);
}
$('.filters').addEventListener('change', event => {
  state[event.target.name] = Number(event.target.value);
  showMatches();
  if (event.target.name === 'age') drawWeek();
});
showMatches();
drawWeek();
$('#rule-trial').textContent = trial;
// Не заменяем запасной текст до успешной отрисовки обоих разделов.
$$('.filters, .matches, #calendar').forEach(element => { element.hidden = false; });
$$('.fallback').forEach(element => { element.hidden = true; });

// На широком экране фото стоит справа, поэтому одно занятие всегда открыто.
for (const summary of document.querySelectorAll('.subjects summary')) {
  summary.addEventListener('click', event => {
    if (summary.parentElement.open && matchMedia('(min-width: 761px)').matches) event.preventDefault();
  });
}
