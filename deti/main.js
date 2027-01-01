'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Меняем страницу так, чтобы нажатое место осталось под пальцем, даже если выше что-то свернулось.
function holdStill(element, change) {
  const root = document.documentElement;
  const before = element.getBoundingClientRect().top;
  change();
  const shift = element.getBoundingClientRect().top - before;
  if (Math.abs(shift) < 1) return;
  root.style.scrollBehavior = 'auto';
  window.scrollBy(0, shift);
  root.style.scrollBehavior = '';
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

const wa = message => 'https://wa.me/77000000000?text=' + encodeURIComponent(message);
const trial = $('#trial-price').textContent;
const fullDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
// Название и обе цены берём из видимой таблицы.
const courses = {};
for (const row of $$('#prices tbody tr')) {
  const [name, month, single] = [...row.cells].map(cell => cell.textContent);
  courses[row.id] = { name, month, single };
}

const state = { age: 5, period: 2, place: null, day: dayOf(nowAtCentre().date) || 1, week: 0, group: null, date: null };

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
  const name = trialName(group);
  total.textContent = `${name[0].toUpperCase() + name.slice(1)} ${dateLabel.format(date)} в ${group.start}, ${places[group.place].street.replace(' ', '\u00a0')}. Примерно ${trial}.`;
  send.href = wa(trialMessage(group, courses[group.course].name, age, date, trial));
}

function drawDates(dates, fits) {
  const group = state.group;
  if (!dates.includes(state.date)) state.date = (fits && dates.find(fits)) || dates[0];
  const focused = datesBox.contains(document.activeElement);
  datesBox.textContent = '';
  for (const date of dates) {
    const day = dayOf(date);
    option(datesBox, 'date', date, shortDays[day] + '\n' + dateLabel.format(date),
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
  const dates = nextDates(state.group, date => date === state.date);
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
    previous.querySelector('.choice-action').textContent = 'Выбрать день';
    booking.remove();
  }
  state.date = null;
  state.group = null;
  if (previous === button) return;
  state.group = group;
  button.setAttribute('aria-expanded', 'true');
  button.querySelector('.choice-action').textContent = 'Свернуть';
  booking.querySelector('.kit').textContent = 'С собой: ' + supplies[group.course][0].toLowerCase() + supplies[group.course].slice(1);
  // Показываем ближайшие дни группы, а выбранным ставим тот, что подходит по времени.
  const fits = date => preferredDay ? dayOf(date) === preferredDay : periodOf(group, dayOf(date)) === state.period;
  drawDates(nextDates(group, preferredDay && fits), fits);
  button.after(booking);
}

function choice(group) {
  const { name, month, single } = courses[group.course];
  const button = make('button', 'choice');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  const info = make('span', 'choice-info');
  info.append(make('span', '', `${places[group.place].short} · ${language(group)}`),
    make('span', '', `${ageRange(group)} · ${group.limit === 1 ? 'один на один' : 'до ' + group.limit + ' детей'}`));
  button.append(
    make('span', 'choice-title', name),
    make('span', 'choice-action', 'Выбрать день'),
    make('span', 'choice-time', group.days.length === 5 ? 'Пн–Пт · ' + hours(group) : group.days.map(day => shortDays[day]).join(', ') + ' · ' + hours(group)),
    info,
    make('span', 'choice-cost', `Примерно ${month} в месяц, ${fullDay.includes(group.course) ? 'один день' : 'разово'} ${single}`)
  );
  button.addEventListener('click', () => {
    holdStill(button, () => openGroup(group, button));
    // Если дни записи не видны, подвигаем страницу ровно настолько, чтобы их показать.
    const hiddenPart = booking.isConnected ? booking.getBoundingClientRect().bottom + 12 - window.innerHeight : 0;
    if (hiddenPart > 0) window.scrollBy(0, Math.min(hiddenPart, button.getBoundingClientRect().top - 8));
  });
  return button;
}

function showMatches(selected, preferredDay) {
  state.group = null;
  state.date = null;
  booking.remove();
  const results = $('#results');
  results.textContent = '';
  const pick = pickGroups(state.age, state.period, state.place);
  $('#match-count').textContent = pickText(state.age, state.period, state.place, pick);
  let chosen;
  for (const group of pick.found) {
    const button = choice(group);
    const item = make('div', 'result');
    item.append(button);
    results.append(item);
    if (selected === group) chosen = button;
  }
  $('#wish').href = wa(wishMessage(state.age, state.period, state.place, pick.exact));
  if (chosen) {
    chosen.focus({ preventScroll: true });
    openGroup(selected, chosen, preferredDay);
    chosen.scrollIntoView({ block: 'start' });
  }
}

function showDay(day) {
  state.day = day;
  $$('.day-buttons button').forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index + 1 === day));
  });
  $$('.weekday').forEach((item, index) => item.classList.toggle('current', index + 1 === day));
}

const check = (name, value) => { $(`input[name=${name}][value="${value}"]`).checked = true; };

function fromWeek(group, day) {
  state.period = periodOf(group, day);
  check('period', state.period);
  if (state.place !== null) {
    state.place = group.place;
    check('place', state.place);
  }
  showMatches(group, day);
}

function drawWeek() {
  const list = $('.week-grid');
  list.textContent = '';
  $('#week-hint').textContent = `Галочкой отмечено, что подходит в ${years(state.age)}. Нажмите и выберите день.`;
  for (let day = 1; day <= 6; day++) {
    const column = make('div', 'weekday');
    column.append(make('p', 'day-name', days[day]));
    const entries = groups.filter(group => group.place === state.week && group.days.includes(day))
      .sort((a, b) => a.start.localeCompare(b.start));
    for (const group of entries) {
      const name = courses[group.course].name;
      const match = state.age >= group.min && state.age <= group.max;
      const row = make(match ? 'button' : 'div', 'session');
      row.append(make('span', 'session-time', hours(group)), make('strong', '', name),
        make('span', 'session-age', ageRange(group) + (group.lang === 'kk' ? ', каз.' : ', рус.')));
      if (match) {
        row.type = 'button';
        row.setAttribute('aria-label', `${days[day]}, ${hours(group)}, ${name}, ${ageRange(group)}, ${language(group)}. Выбрать день`);
        row.addEventListener('click', () => fromWeek(group, day));
      }
      column.append(row);
    }
    list.append(column);
  }
  showDay(state.day);
}

ages.forEach(age => option($('#ages'), 'age', age, age, age === state.age, years(age)));
periods.forEach((period, i) => option($('#periods'), 'period', i, period, i === state.period));
option($('#places'), 'place', '', 'Любой', true, 'Любой адрес');
places.forEach((place, i) => {
  option($('#places'), 'place', i, place.short, false);
  option($('#week-places'), 'week', i, place.short, i === state.week);
});
for (let day = 1; day <= 6; day++) {
  const button = make('button', '', shortDays[day]);
  button.type = 'button';
  button.setAttribute('aria-label', days[day]);
  button.addEventListener('click', () => showDay(day));
  $('.day-buttons').append(button);
}
$('.filters').addEventListener('change', event => {
  const { name, value } = event.target;
  state[name] = value === '' ? null : Number(value);
  showMatches();
  if (name === 'place' && state.place !== null) {
    state.week = state.place;
    check('week', state.week);
  }
  if (name !== 'period') drawWeek();
});
$('#week-places').addEventListener('change', event => {
  state.week = Number(event.target.value);
  drawWeek();
});
showMatches();
drawWeek();
// Не заменяем запасной текст до успешной отрисовки обоих разделов.
$$('.filters, .matches, #calendar').forEach(element => { element.hidden = false; });
$$('.fallback').forEach(element => { element.hidden = true; });

// На широком экране фото стоит справа, поэтому одно занятие всегда открыто. На телефоне каждое открывается отдельно.
const subjects = $$('.subjects details');
const wide = matchMedia('(min-width: 761px)');
function arrangeSubjects() {
  const open = subjects.find(item => item.open) || subjects[0];
  subjects.forEach(item => { item.open = wide.matches && item === open; });
}
arrangeSubjects();
wide.addEventListener('change', arrangeSubjects);
for (const item of subjects) {
  item.firstElementChild.addEventListener('click', event => {
    if (!wide.matches) return;
    event.preventDefault();
    holdStill(item, () => subjects.forEach(other => { other.open = other === item; }));
  });
}
