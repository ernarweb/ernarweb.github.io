'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const money = value => Math.round(value).toLocaleString('ru-RU') + ' ₸';
const whatsapp = text => 'https://wa.me/77000000000?text=' + encodeURIComponent(text);
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function initMenu() {
  const header = $('.masthead');
  const toggle = $('.menu-toggle');
  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('expanded', open);
  }
  toggle.addEventListener('click', () => setOpen(!header.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      setOpen(false);
      toggle.focus();
    }
  });
  header.classList.add('enhanced');
  toggle.hidden = false;
}

const DAY = 86400000;
const ZONE = 5 * 3600000;
const shortDays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const longDays = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const printDate = stamp => dateFormat.format(stamp);
const weekday = stamp => longDays[new Date(stamp).getUTCDay()];

// Календарная дата зала хранится как полночь UTC. Смещение вычитаем только
// при переводе времени начала в абсолютную отметку для сравнения с часами.
function studioDate(now) {
  return Math.floor((now + ZONE) / DAY) * DAY;
}

function when(lesson, today) {
  const day = lesson.date === today ? 'сегодня' :
    lesson.date === today + DAY ? 'завтра' : printDate(lesson.date);
  return day + ' в ' + lesson.time;
}

function getWeek(now, slots, filters) {
  const today = studioDate(now);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = today + index * DAY;
    const day = new Date(date).getUTCDay();
    const lessons = slots
      .filter(slot => slot.day === day && (!filters.name || filters.name === slot.name)
        && (!filters.who || filters.who === slot.who) && (!filters.level || filters.level === slot.level))
      .map(slot => ({ ...slot, date, start: date - ZONE + slot.minutes * 60000 }))
      .filter(slot => slot.start > now)
      .sort((a, b) => a.start - b.start);
    return { date, day, lessons };
  });
  const next = days.find(day => day.lessons.length)?.lessons[0];
  return { today, days, next };
}

const ages = { 'Хип-хоп': '7–12 лет', 'Балет для детей': '5–9 лет' };
const FIRST = 6;

const clothes = {
  'Хип-хоп': 'Свободная футболка, брюки и чистые кроссовки с гибкой подошвой.',
  'Джаз-фанк': 'Футболка или топ, свободные брюки и кроссовки для зала.',
  'High heels': 'Легинсы, наколенники и туфли, которые хорошо держат стопу. Для начала подойдут кроссовки.',
  'Растяжка': 'Эластичные брюки, футболка и носки. Коврик можно взять в зале.',
  'Балет для детей': 'Легинсы, облегающая футболка и мягкие балетки. Длинные волосы лучше собрать.',
  'Латина в паре': 'Одежда, в которой удобно поворачиваться, и сменная обувь на гладкой подошве.'
};

function readSlots() {
  return $$('.week-list li').flatMap(row => {
    const name = row.querySelector('b').textContent;
    const who = row.querySelector('span').textContent;
    const level = row.querySelector('em').textContent;
    const duration = who === 'Ребёнок' ? 45 : name === 'Растяжка' ? 50 : 60;
    return Array.from(row.querySelectorAll('time'), node => {
      const time = node.textContent.trim().split(' ').pop();
      const [hours, minutes] = time.split(':').map(Number);
      return { name, who, level, duration, day: Number(node.dataset.day), time, minutes: hours * 60 + minutes };
    });
  });
}

function bookingDetails(lesson, single) {
  const pair = lesson.who === 'Пара';
  const day = capital(weekday(lesson.date)) + ', ' + printDate(lesson.date)
    + ' ' + new Date(lesson.date).getUTCFullYear() + ' года в ' + lesson.time;
  const cost = 'примерно ' + money(single * (pair ? 2 : 1)) + (pair ? ' за двоих' : ' за занятие');
  const action = pair ? 'записаться вдвоём' : lesson.who === 'Ребёнок' ? 'записать ребёнка' : 'записаться';
  const message = [
    'Здравствуйте! Хочу ' + action + ' на занятие «' + lesson.name + '».',
    day + ', Петропавловск (UTC+5).',
    'Уровень — «' + lesson.level + '».',
    'Длительность — ' + lesson.duration + ' мин. Разовое посещение — ' + cost + '.',
    'Есть свободные места?'
  ].join('\n');
  return { day, cost, message };
}

function initSchedule() {
  const dialog = $('#class-dialog');
  if (typeof dialog.showModal !== 'function') return;
  const slots = readSlots();
  const single = Number($('.tariffs [data-size="1"] data').value);
  const direction = $('#direction');
  const level = $('#level');
  const who = $('#who');
  const daysBox = $('#days');
  const results = $('#results');
  const nextButton = $('#next');
  const booking = $('#booking');
  let week;
  let active;
  let soonest;
  let expanded = false;
  let selected;

  for (const name of new Set(slots.map(slot => slot.name))) {
    direction.add(new Option(name, name));
  }

  function hasExpired() {
    if (!selected || selected.start > Date.now()) return false;
    if (document.activeElement === booking) $('.close').focus();
    booking.hidden = true;
    booking.removeAttribute('href');
    $('#expired').textContent = 'Занятие уже началось. Закройте окно и выберите другое время.';
    return true;
  }

  function openClass(lesson) {
    if (!lesson || lesson.start <= Date.now()) {
      updateWeek();
      return;
    }
    selected = lesson;
    const { day, cost, message } = bookingDetails(lesson, single);
    $('#class-name').textContent = lesson.name;
    $('#class-day').textContent = day + ' (UTC+5)';
    $('#class-who').textContent = lesson.who + (lesson.who === 'Ребёнок' ? ', ' + ages[lesson.name] : '');
    $('#class-level').textContent = lesson.level;
    $('#class-length').textContent = lesson.duration + ' минут';
    $('#class-clothes').textContent = clothes[lesson.name];
    $('#class-price').textContent = capital(cost);
    $('#expired').textContent = '';
    booking.href = whatsapp(message);
    booking.hidden = false;
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function lessonButton(lesson) {
    const button = element('button', '', 'lesson');
    button.type = 'button';
    button.dataset.start = lesson.start;
    button.setAttribute('aria-haspopup', 'dialog');
    const time = element('span', '', 'time');
    if (lesson === week.next) {
      button.classList.add('nearest');
      time.append(element('b', 'Ближайшее'), when(lesson, week.today));
    } else {
      time.append(element('b', lesson.time));
    }
    button.append(time, element('strong', lesson.name), element('span', lesson.who, 'audience'),
      element('span', lesson.level, 'level'), $('#next svg').cloneNode(true));
    button.addEventListener('click', () => openClass(lesson));
    return button;
  }

  // Кроме одного дня можно выбрать сразу выходные или всю неделю.
  const isWeekend = day => day.day === 0 || day.day === 6;
  const inChoice = day => active === 'all' || (active === 'weekend' ? isWeekend(day) : active === String(day.date));

  function showDay(value) {
    active = value;
    for (const button of daysBox.children) {
      button.setAttribute('aria-pressed', String(button.value === active));
    }
    const list = document.createDocumentFragment();
    const visible = [];
    const total = week.days.reduce((sum, day) => sum + day.lessons.length, 0);
    for (const day of week.days) {
      if (!day.lessons.length || !inChoice(day)) continue;
      const prefix = day.date === week.today ? 'сегодня, ' : day.date === week.today + DAY ? 'завтра, ' : '';
      const label = capital(prefix + weekday(day.date)) + ', ' + printDate(day.date);
      list.append(element('p', label, 'day-label'));
      visible.push(...day.lessons);
      for (const lesson of day.lessons) list.append(lessonButton(lesson));
      const rest = total - visible.length;
      if (active === 'all' && !expanded && visible.length >= FIRST && rest > 2) {
        const more = element('button', 'Показать ещё ' + visitText(rest), 'button more-days');
        more.type = 'button';
        more.addEventListener('click', () => {
          const shown = visible.length;
          expanded = true;
          showDay('all');
          $$('#results .lesson')[shown].focus();
        });
        list.append(more);
        break;
      }
    }
    if (!week.next) {
      const empty = element('div', '', 'empty');
      const clear = element('button', 'Сбросить фильтры', 'button');
      clear.type = 'button';
      clear.addEventListener('click', () => {
        resetFilters();
        direction.focus();
      });
      empty.append(element('p', 'С таким сочетанием фильтров занятий в расписании нет. Попробуйте изменить один из них.'), clear);
      list.append(empty);
    }
    results.replaceChildren(list);
    const first = visible[0];
    $('#schedule-status').textContent = first
      ? 'В списке ' + visitText(visible.length) + (active === 'all' && visible.length < total ? ' из ' + total : '') + '. Первое — ' + first.name + ', ' + when(first, week.today) + '.'
      : 'Нет занятий с таким сочетанием фильтров.';
  }

  function updateWeek(keepDay = false, nearest = false) {
    const focus = document.activeElement;
    const onDay = daysBox.contains(focus), onResult = results.contains(focus);
    const filters = { name: direction.value, level: level.value, who: who.value };
    week = getWeek(Date.now(), slots, filters);
    const { today, days, next } = week;
    $('#range').textContent = printDate(today) + ' — ' + printDate(days[6].date);
    $('#reset').disabled = !(filters.name || filters.level || filters.who);
    soonest = getWeek(Date.now(), slots, {}).next;
    nextButton.hidden = !soonest;
    if (soonest) {
      $('#next-level').textContent = 'Ближайшее занятие · ' + soonest.level;
      $('#next-title').textContent = soonest.name + ', ' + when(soonest, today);
    }
    const buttons = days.map(day => {
      const button = element('button');
      button.type = 'button';
      button.value = String(day.date);
      button.disabled = !day.lessons.length;
      const near = day.date === today ? 'Сегодня' : day.date === today + DAY ? 'Завтра' : '';
      button.setAttribute('aria-label', (near && near + ', ') + weekday(day.date) + ', ' + printDate(day.date)
        + (button.disabled ? ', нет занятий' : ''));
      button.append(element('span', near || shortDays[day.day]), element('b', String(new Date(day.date).getUTCDate())));
      return button;
    });
    const weekendDays = days.filter(day => isWeekend(day) && day.lessons.length);
    const label = weekendDays.map(day => shortDays[day.day]).join(' и ').toLowerCase();
    const weekend = element('button', label ? capital(label) : 'Сб и вс');
    weekend.type = 'button';
    weekend.value = 'weekend';
    weekend.disabled = !weekendDays.length;
    weekend.setAttribute('aria-label', weekendDays.map(day => weekday(day.date) + ', ' + printDate(day.date)).join(' и ') || 'В выходные занятий нет');
    const all = element('button', 'Все дни');
    all.type = 'button';
    all.value = 'all';
    // Быстрый выбор стоит первым, за ним остальные дни недели.
    // Остался один выходной: его кнопка уже есть среди дней, вторая такая же не нужна.
    buttons.splice(2, 0, ...(weekendDays.length === 1 ? [all] : [weekend, all]));
    daysBox.replaceChildren(...buttons);
    const keep = keepDay && buttons.some(button => button.value === active && !button.disabled);
    if (!keepDay) expanded = false;
    // Сначала показываем только ближайший день с занятиями, а не всю неделю.
    showDay(keep ? active : nearest && next ? String(next.date) : 'all');
    if (onDay || onResult) {
      const same = onDay ? buttons.find(b => b.value === focus.value && !b.disabled)
        : focus.dataset.start ? results.querySelector(`[data-start="${focus.dataset.start}"]`)
        : results.querySelector(focus.classList.contains('more-days') ? '.more-days' : 'button');
      (same || buttons.find(b => b.value === active) || all).focus({ preventScroll: true });
    }
  }

  function resetFilters(name = '') {
    direction.value = name;
    level.value = '';
    who.value = '';
    updateWeek(false, !name);
  }

  daysBox.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && !button.disabled) showDay(button.value);
  });
  for (const field of [direction, level, who]) field.addEventListener('change', () => updateWeek());
  $('#reset').addEventListener('click', () => resetFilters());
  nextButton.addEventListener('click', () => openClass(soonest));
  $('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    selected = null;
    refresh();
  });
  booking.addEventListener('click', event => {
    if (hasExpired()) event.preventDefault();
  });
  for (const detail of $$('.repertoire details')) {
    detail.querySelector('a').addEventListener('click', () => {
      resetFilters(detail.querySelector('summary').textContent);
      $('#schedule-title').focus({ preventScroll: true });
    });
  }

  function refresh() {
    const now = Date.now();
    if (dialog.open) hasExpired();
    else if (week.today !== studioDate(now) || week.next?.start <= now || soonest?.start <= now) updateWeek(true, true);
  }

  function onMinute() {
    setTimeout(() => {
      refresh();
      onMinute();
    }, 60020 - Date.now() % 60000);
  }

  updateWeek(false, true);
  $('#planner').hidden = false;
  $('#weekly').hidden = true;
  onMinute();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
}

function visitText(count) {
  const last = count % 10;
  const ending = count % 100 >= 11 && count % 100 <= 14 ? 'занятий'
    : last === 1 ? 'занятие' : last >= 2 && last <= 4 ? 'занятия' : 'занятий';
  return count + ' ' + ending;
}

// Для сравнения каждого тарифа покупаем хотя бы один абонемент.
// Для неполного последнего блока выбираем разовые или ещё один такой же.
function comparePlans(plans, visits) {
  const single = plans.find(plan => plan.size === 1).price;
  const rows = plans.map(plan => {
    const { size, price } = plan;
    let packs = 1;
    let extra = 0;
    if (size > 0) {
      packs = Math.max(1, Math.floor(visits / size));
      extra = Math.max(0, visits - packs * size);
      if (extra * single >= price) {
        packs += 1;
        extra = 0;
      }
    }
    const total = packs * price + extra * single;
    return { ...plan, total, packs, extra, unit: total / visits };
  });
  const best = rows.reduce((winner, row) => row.total < winner.total ? row : winner);
  return { rows, best, saved: single * visits - best.total };
}

function initPasses() {
  const plans = $$('.tariffs li').map(node => ({
    size: Number(node.dataset.size),
    price: Number(node.querySelector('data').value),
    label: node.querySelector('b').textContent,
    node,
    comparison: element('p', '', 'comparison')
  }));
  const less = $('#less');
  const more = $('#more');
  let frequency = 2;

  function display() {
    const count = frequency * 4;
    const { rows, best, saved } = comparePlans(plans, count);
    less.disabled = frequency <= 1;
    more.disabled = frequency >= 7;
    $('#visits').textContent = frequency;
    for (const row of rows) {
      row.node.classList.toggle('best', row === best);
      const base = row.size === 1 ? visitText(count) + ' разово'
        : row.size === 0 ? 'Безлимит' : row.packs + ' × ' + visitText(row.size);
      const extra = row.extra ? ' и ещё ' + visitText(row.extra) + ' разово' : '';
      row.comparison.textContent = base + extra + ' — примерно ' + money(row.total)
        + ' за 4 недели, ' + money(row.unit) + ' за занятие.';
    }
    const name = best.size ? 'абонемент на ' + best.label : 'безлимит';
    $('#recommendation').textContent = 'За 4 недели — ' + visitText(count) + '. Выгоднее всего ' + name + '.';
    $('#total').textContent = 'Примерно ' + money(best.total);
    $('#saving').textContent = 'Примерно ' + money(best.unit) + ' за занятие. По сравнению с разовой оплатой вы сэкономите ' + money(saved) + '.';
    const message = 'Здравствуйте! Хочу оформить ' + name + ' на 30 дней для одного человека. '
      + 'Планирую ' + visitText(frequency) + ' в неделю, за 4 недели — ' + visitText(count) + '. '
      + 'По расчёту это примерно ' + money(best.total) + ', за занятие примерно ' + money(best.unit) + '.';
    $('#pass-request').href = whatsapp(message);
  }

  less.addEventListener('click', () => { if (frequency > 1) frequency--; display(); });
  more.addEventListener('click', () => { if (frequency < 7) frequency++; display(); });
  display();
  for (const plan of plans) plan.node.append(plan.comparison);
  $('#calculator').hidden = false;
  $('#method').hidden = false;
}

function initRental() {
  const hours = $('#hours');
  const rate = Number($('#hourly').value);
  function display() {
    const duration = hours.selectedOptions[0].textContent;
    const cost = 'примерно ' + money(rate * Number(hours.value));
    $('#rent-total').textContent = 'За ' + duration + ' — ' + cost;
    $('#rent-request').href = whatsapp('Здравствуйте! Хочу арендовать зал на ' + duration
      + '. По расчёту это ' + cost + '. Когда зал свободен?');
  }
  hours.addEventListener('change', display);
  display();
  $('#duration').hidden = false;
}

// Ошибка в одном блоке не должна мешать остальным и прятать статический прайс.
for (const init of [initMenu, initSchedule, initPasses, initRental]) {
  try { init(); }
  catch (error) { console.error(error); }
}
