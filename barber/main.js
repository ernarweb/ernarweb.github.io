'use strict';

const services = {
  cut:    ['Мужская стрижка', 4000, 45],
  buzz:   ['Под машинку', 2500, 25],
  beard:  ['Борода', 3000, 30],
  combo:  ['Стрижка и борода', 6000, 75],
  child:  ['Детская стрижка', 3000, 40],
  family: ['Отец и сын', 6500, 90]
};
const looks = { fade: 'Фейд', crop: 'Кроп', long: 'Удлинённая', beard: 'Борода', buzz: 'Под машинку', child: 'Детская' };
const lengths = [0.5, 3, 6, 10, 13];
const hours = [10, 12, 14, 16, 18, 19, 20];
const dayMs = 86400000;
const money = n => String(n).replace(/(\d)(\d{3})$/, '$1 $2') + ' ₸';
const mm = n => String(n).replace('.', ',') + ' мм';
const clock = h => h + ':00';

function selection(look, extra, number) {
  const adult = ['fade', 'crop', 'long'].includes(look);
  const extras = adult ? ['combo', 'family'] : look === 'child' ? ['family'] : [];
  if (!extras.includes(extra)) extra = '';
  const service = extra || (adult ? 'cut' : look);
  const [name, price, minutes] = services[service];
  const count = look === 'long' || look === 'beard' ? 0 : look === 'fade' ? 2 : 5;
  const valid = Number.isInteger(number) && number >= 0 && number < count;
  // Номер необязателен: пока клиент его не выбрал, в заявку он не попадает.
  const guard = valid ? number : null;
  const length = guard === null ? null : lengths[guard];
  const growth = guard === null ? null : Math.round(length + 5);
  let title = looks[look];
  if (extra === 'combo') title += ' и борода';
  if (extra === 'family') title = 'Отец и сын';
  let description = name;
  if (extra === 'family') description += look === 'child' ? '' : ', для отца ' + looks[look].toLowerCase();
  else if (adult || extra) description += ' (' + looks[look].toLowerCase() + ')';
  if (guard !== null) description += (extra === 'family' && look === 'child' ? ', насадка для сына ' : ', насадка ') + '№' + guard + ' (' + mm(length) + ')';
  return { look, extra, extras, service, title, description, price, minutes, count, guard, length, growth };
}

// Даты календаря храним как начало дня в сдвинутой шкале UTC+5.
function calendar(now, minutes, day, hour) {
  const local = now + 5 * 3600000;
  const today = Math.floor(local / dayMs) * dayMs;
  const allowed = hours.filter(h => h * 60 + minutes <= 21 * 60);
  const remaining = allowed.filter(h => today + h * 3600000 >= local + 30 * 60000);
  const first = remaining.length ? today : today + dayMs;
  const days = Array.from({ length: 7 }, (_, i) => first + i * dayMs);
  const earliest = remaining.length ? remaining[0] : allowed[0];
  if (!days.includes(day)) {
    day = first;
    hour = earliest;
  }
  const times = day === today ? remaining : allowed;
  if (!times.includes(hour)) hour = hour > times[times.length - 1] ? times[times.length - 1] : times[0];
  return { today, first, earliest, days, times, day, hour };
}

function dateLabel(day) {
  const d = new Date(day);
  const weekday = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][d.getUTCDay()];
  return weekday + ' ' + d.getUTCDate() + '.' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

function request(pick, schedule, barber) {
  const when = dateLabel(schedule.day) + ' в ' + clock(schedule.hour);
  const who = barber === 'Любой' ? 'любой барбер' : barber;
  const amount = money(pick.price);
  const size = pick.guard === null ? '' : ' №' + pick.guard;
  const summary = [pick.title + size, who, when, amount].join(' · ');
  const message = 'Здравствуйте. Хочу записаться на ' + when + '. ' + pick.description +
    ', ' + who + '. ' + amount + ', ' + pick.minutes + ' минут. Подтвердите, пожалуйста, время.';
  return { summary, message, href: 'https://wa.me/77000000000?text=' + encodeURIComponent(message) };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { selection, calendar, request, money, services, dateLabel };
} else {
  init();
}

function init() {
  const el = id => document.getElementById(id);
  const buttons = id => Array.from(el(id).querySelectorAll('button'));
  const cuts = Object.keys(looks);
  let pick = selection('fade', '', null);
  let barber = 'Любой';
  const summary = document.createElement('span');
  const spoken = document.createElement('span');
  spoken.className = 'sr-only';
  el('recap').appendChild(summary);
  el('recap').appendChild(spoken);
  let plan;
  let warning = '';
  const expired = 'Прежнее время уже прошло или до него меньше 30 минут. Проверьте новый день и время.';
  const setText = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  function addButton(id, value, label) {
    const b = document.createElement('button');
    b.value = value;
    b.textContent = label;
    el(id).appendChild(b);
    return b;
  }
  const days = Array.from({ length: 7 }, () => {
    const b = addButton('days', '', '');
    b.appendChild(document.createElement('span'));
    b.appendChild(document.createElement('b'));
    return b;
  });
  const times = hours.map(h => addButton('times', h, clock(h)));
  const numbers = lengths.map((n, i) => {
    const b = addButton('numbers', i, i);
    b.setAttribute('aria-label', 'Номер ' + i + ', ' + mm(n));
    return b;
  });
  for (let i = 0; i < 23; i++) {
    const strand = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const x = 2 + i * 4.9;
    strand.setAttribute('d', 'M' + x + ' 62l5 -' + (52 + (i * 3 % 5)));
    el('hair').appendChild(strand);
  }

  function mark(id, value) {
    buttons(id).forEach(b => b.setAttribute('aria-pressed', String(b.value === String(value))));
  }

  function showCut() {
    const { look, count, guard, length, growth } = pick;
    const photo = look === 'child' ? 'buzz' : look;
    el('photos').querySelectorAll('figure').forEach(f => { f.hidden = f.id !== 'photo-' + photo; });
    el('photo-buzz').querySelector('figcaption').textContent = look === 'child' ? 'Детская до 12 лет' : 'Под машинку';
    mark('cuts', look);
    buttons('extras').forEach(b => {
      b.hidden = !pick.extras.includes(b.value);
    });
    mark('extras', pick.extra);
    el('guard').hidden = !count;
    el('method').hidden = !!count;
    if (count) {
      el('guard-label').textContent = look === 'buzz' ? 'Насадка' : 'Бока';
      numbers.forEach((b, i) => { b.hidden = i >= count; });
      mark('numbers', guard);
      const open = guard === null;
      el('hair').style.transform = 'scaleY(' + (open ? 1 : length / 15) + ')';
      el('hair').style.opacity = open ? '.22' : '1';
      el('growth').textContent = open ? 'Можно не выбирать, решим у зеркала.' : mm(length) + '. Через две недели около ' + mm(growth) + '.';
    } else {
      const beard = look === 'beard';
      el('method').firstElementChild.textContent = beard ? 'Оформление бороды' : 'Стрижка ножницами';
      el('method').lastElementChild.textContent = beard
        ? 'Длину подровняем ножницами, контур оформим опасной бритвой.'
        : 'Сохраним длину по бокам. Покажите барберу, сколько хотите убрать.';
    }
    el('sum').textContent = money(pick.price);
    el('duration').textContent = pick.minutes + ' минут';
    el('short').textContent = pick.title;
    el('total').textContent = money(pick.price);
  }

  function update(day, hour, reason) {
    const now = Date.now();
    const old = plan;
    plan = calendar(now, pick.minutes, day, hour);
    const changed = old && (old.day !== plan.day || old.hour !== plan.hour);
    if (reason === 'choose') warning = '';
    if (day !== undefined && (day !== plan.day || hour !== plan.hour)) {
      warning = hour * 60 + pick.minutes > 1260
        ? 'Для этой услуги выбрано другое время, чтобы закончить до 21:00. Проверьте запись.'
        : expired;
    }
    if (reason === 'refresh' && !changed && old.today === plan.today &&
        old.first === plan.first && old.earliest === plan.earliest) return false;
    days.forEach((b, i) => {
      const stamp = plan.days[i];
      const label = dateLabel(stamp);
      b.value = stamp;
      b.setAttribute('aria-label', (stamp === plan.today ? 'Сегодня, ' : stamp === plan.today + dayMs ? 'Завтра, ' : '') + label);
      setText(b.firstChild, label.split(' ')[0]);
      setText(b.lastChild, label.split(' ')[1]);
    });
    const focusedTime = document.activeElement;
    times.forEach(b => { b.hidden = !plan.times.includes(Number(b.value)); });
    mark('days', plan.day);
    mark('times', plan.hour);
    mark('barbers', barber);
    if (times.includes(focusedTime) && focusedTime.hidden) {
      times[hours.indexOf(plan.hour)].focus({ preventScroll: true });
    }
    setText(el('first'), (plan.first === plan.today ? 'Сегодня, ' : 'Завтра, ') + clock(plan.earliest));
    const info = request(pick, plan, barber);
    setText(el('notice'), warning);
    el('notice').hidden = !warning;
    setText(summary, info.summary.split(' · ').map(part => part.replace(/ /g, '\u00a0')).join(' · '));
    setText(spoken, warning ? ' ' + warning : '');
    setText(el('message'), info.message);
    el('send').href = info.href;
    sticky();
    return changed;
  }

  function choose(look, extra, guard) {
    const before = pick.service;
    pick = selection(look, extra, guard);
    if (pick.service !== before) warning = '';
    showCut();
    update(plan.day, plan.hour);
  }
  function switchCut(look) {
    choose(look, pick.extra, pick.guard);
  }
  function step(delta) {
    switchCut(cuts[(cuts.indexOf(pick.look) + delta + cuts.length) % cuts.length]);
  }
  function onPick(id, fn) {
    buttons(id).forEach(b => { b.onclick = () => fn(b.value); });
  }
  onPick('cuts', switchCut);
  onPick('numbers', value => choose(pick.look, pick.extra, Number(value) === pick.guard ? null : Number(value)));
  onPick('extras', value => choose(pick.look, value === pick.extra ? '' : value, pick.guard));
  onPick('barbers', value => { barber = value; update(plan.day, plan.hour); });
  onPick('days', value => {
    const day = Number(value);
    const options = calendar(Date.now(), pick.minutes, day, plan.hour);
    update(day, options.hour, 'choose');
  });
  onPick('times', value => update(plan.day, Number(value), 'choose'));
  el('nearest').onclick = () => {
    update(undefined, undefined, 'choose');
    el('zapis').focus({ preventScroll: true });
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el('zapis').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  };
  el('prev').onclick = () => step(-1);
  el('next').onclick = () => step(1);
  let start;
  el('photos').addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  el('photos').addEventListener('touchcancel', () => { start = null; });
  el('photos').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  document.querySelectorAll('[data-service]').forEach(link => {
    link.onclick = event => {
      event.preventDefault();
      const id = link.dataset.service;
      const normal = ['fade', 'crop', 'long'].includes(pick.look) ? pick.look : 'fade';
      choose(['cut', 'combo', 'family'].includes(id) ? normal : id,
        id === 'combo' || id === 'family' ? id : '', pick.guard);
      el('cuts').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      el('vybor').scrollIntoView({ block: 'start' });
    };
  });

  function sticky() {
    const dock = el('dock');
    const ask = el('zapis').getBoundingClientRect();
    const focus = document.activeElement;
    const covered = el('vybor').contains(focus) && focus.getBoundingClientRect().bottom > window.innerHeight - 76 &&
      focus.getBoundingClientRect().top < window.innerHeight;
    dock.hidden = el('quote').getBoundingClientRect().bottom > 0 ||
      (ask.top < window.innerHeight - 40 && ask.bottom > 0) || covered;
  }
  function refresh() {
    return update(plan.day, plan.hour, 'refresh');
  }
  el('send').onclick = e => { if (refresh()) e.preventDefault(); };
  showCut();
  update();
  document.documentElement.classList.add('ready');
  sticky();
  window.addEventListener('scroll', sticky, { passive: true });
  window.addEventListener('resize', sticky);
  document.addEventListener('focusin', sticky);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(refresh, 30000);
}
