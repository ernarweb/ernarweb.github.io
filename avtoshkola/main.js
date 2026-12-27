'use strict';

const courses = {
  a: {category:'A', gear:'', cost:75000, hours:20, months:2, parts:2},
  b: {category:'B', gear:'механика', cost:120000, hours:50, months:2.5, parts:2},
  auto: {category:'B', gear:'автомат', cost:135000, hours:50, months:2.5, parts:2},
  bc: {category:'BC1', gear:'механика', cost:185000, hours:80, months:5, parts:4}
};
const groups = {
  am: {name:'утренняя', weekday:1, hours:'пн, ср, пт в 9:30'},
  pm: {name:'вечерняя', weekday:2, hours:'вт, чт в 18:30 и сб в 10:30'},
  we: {name:'выходного дня', weekday:6, hours:'сб и вс в 10:30'}
};
const deposit = 30000;
const money = value => value.toLocaleString('ru-RU') + ' ₸';
const day = 86400000;
const dateText = (stamp, options = {day:'numeric', month:'long'}) =>
  new Date(stamp).toLocaleDateString('ru-RU', {...options, timeZone:'UTC'});
const fullDate = stamp => dateText(stamp) + ' ' + new Date(stamp).getUTCFullYear() + ' года';

// После сдвига все операции идут по UTC, независимо от часового пояса устройства.
const localTime = () => Date.now() + 5 * 3600000;
const midnight = now => Math.floor(now / day) * day;
function isOpen(now) {
  const weekday = new Date(now).getUTCDay();
  const minutes = (now - midnight(now)) / 60000;
  if (weekday === 0) return false;
  if (weekday === 6) return minutes >= 600 && minutes < 900;
  return minutes >= 540 && minutes < 1140;
}
function starts(now, group) {
  const results = [];
  const date = new Date(now);
  for (let i = 0; results.length < 3; i++) {
    const first = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + i, 1);
    const shift = (group.weekday + 7 - new Date(first).getUTCDay()) % 7;
    for (const d of [shift, shift + 14]) {
      const start = first + d * day;
      // Место подтверждают вручную, поэтому запись не раньше завтрашнего дня.
      if (start > midnight(now)) results.push(start);
      if (results.length === 3) break;
    }
  }
  return results;
}
function addMonths(start, months) {
  const date = new Date(start);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + Math.floor(months),
    date.getUTCDate() + (months % 1 ? 15 : 0));
}
function installments(course, start, today) {
  const balance = course.cost - deposit;
  const regular = Math.floor(balance / course.parts);
  const rows = [[today, deposit]];
  for (let i = 1; i <= course.parts; i++) {
    const value = i === course.parts ? balance - regular * (i - 1) : regular;
    rows.push([addMonths(start, i), value]);
  }
  return rows;
}
function requestText(course, group, start, language) {
  const gear = course.gear ? ', ' + course.gear : '';
  return 'Здравствуйте. Хочу записаться на категорию ' + course.category + gear +
    '. Группа ' + group.name + ' (' + group.hours + '), занятия на ' + (language === 'Русский' ? 'русском' : 'казахском') + ' языке' +
    '. Начало ' + fullDate(start) + '. За весь курс ' + money(course.cost) +
    ', первый взнос ' + money(deposit) + '. Подтвердите, пожалуйста, место в группе.';
}

const byId = id => document.getElementById(id);
function setupMenu() {
  const button = byId('menu'), links = byId('links');
  function show(open) {
    links.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  }
  button.addEventListener('click', () => show(!links.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!button.contains(e.target)) show(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      show(false);
      button.focus();
    }
  });
  button.parentElement.classList.add('enhanced');
  button.hidden = false;
}

function setupCalculator() {
  const cost = byId('cost'), bar = byId('cost-bar'), summary = byId('summary');
  function updateBar() {
    const edge = bar.getBoundingClientRect();
    if (!edge.height) return;
    const field = cost.querySelector('.calculator :is(label,select):active') ||
      document.activeElement?.closest('.calculator label, .calculator select');
    const rect = field?.getBoundingClientRect();
    const covered = rect && rect.bottom > edge.top && rect.top < edge.bottom && rect.left < edge.right;
    bar.classList.toggle('visible', !covered && cost.getBoundingClientRect().top < edge.top &&
      summary.getBoundingClientRect().top >= edge.bottom);
  }
  const groupInput = byId('group'), language = byId('language'), dates = byId('dates');
  const choices = Array.from({length:3}, (_, i) => {
    const label = document.createElement('label');
    const input = document.createElement('input'), span = document.createElement('span');
    input.type = 'radio';
    input.name = 'start';
    label.append(input, span);
    dates.append(label);
    return {input, span, i};
  });
  let previous = '';
  function refresh(event) {
    const now = localTime(), today = midnight(now);
    const open = isOpen(now);
    byId('office').textContent = open ? 'Сейчас учебный отдел открыт' : 'Сейчас учебный отдел закрыт';
    if (event?.target === groupInput && groupInput.value !== 'am') language.selectedIndex = 0;
    if (language.selectedIndex === 1) groupInput.value = 'am';
    const group = groups[groupInput.value], course = courses[document.querySelector('[name=course]:checked').value];
    const available = starts(now, group);
    const current = Number(choices.find(row => row.input.checked)?.input.value);
    const start = available.includes(current) ? current : available[0];
    const evening = starts(now, groups.pm)[0];
    const key = [today, course.cost, group.name, language.value, start, available[0], evening].join('|');
    if (key === previous) return;
    previous = key;
    for (const {input, span, i} of choices) {
      const stamp = available[i];
      input.value = String(stamp);
      input.checked = stamp === start;
      input.setAttribute('aria-label', fullDate(stamp));
      span.textContent = dateText(stamp);
    }
    byId('hours').textContent = group.hours[0].toUpperCase() + group.hours.slice(1) + '.';
    byId('evening').textContent = 'Ближайший старт ' + fullDate(evening) + '.';
    const end = addMonths(start, course.months);
    const endMonth = dateText(end, {month:'long', year:'numeric'});
    byId('total').textContent = money(course.cost);
    byId('bar-course').textContent = course.category + (course.gear ? ' · ' + course.gear : '');
    byId('bar-total').textContent = money(course.cost);
    byId('practice').textContent = course.hours + ' часов вождения';
    byId('finish').textContent = 'Начало ' + dateText(start) + '. Окончание: примерно ' + endMonth;
    const bills = installments(course, start, today);
    byId('bills').replaceChildren(...bills.map(([stamp, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = dateText(stamp);
      dd.textContent = money(value);
      row.append(dt, dd);
      return row;
    }));
    byId('apply-date').textContent = 'Если записаться сегодня, ' + dateText(today);
    byId('start-date').textContent = fullDate(start);
    byId('duration').textContent = 'Учёба на категорию ' + course.category + ' займёт примерно ' +
      course.months.toLocaleString('ru-RU') + (course.months === 5 ? ' месяцев' : ' месяца') +
      '. Теория в группе (' + group.hours + '), ' + course.hours + ' часов вождения по согласованию с инструктором.';
    byId('end-date').textContent = 'Курс закончится примерно ' + fullDate(end) + '. В конце учёбы вы сдаёте внутренний экзамен.';
    const message = requestText(course, group, start, language.value);
    byId('message').textContent = message;
    byId('whatsapp').href = 'https://wa.me/77000000000?text=' + encodeURIComponent(message);
  }
  cost.addEventListener('change', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  function tick() {
    refresh();
    setTimeout(tick, 60000 - Date.now() % 60000);
  }
  tick();
  ['schedule', 'summary', 'plan', 'send'].forEach(id => { byId(id).hidden = false; });
  window.addEventListener('scroll', updateBar, {passive:true});
  window.addEventListener('resize', updateBar);
  cost.addEventListener('focusin', updateBar);
  cost.addEventListener('focusout', () => requestAnimationFrame(updateBar));
  new ResizeObserver(updateBar).observe(cost);
  updateBar();
}

// Координаты в плоскости площадки. Ось X смотрит вправо, Y вниз.
const wheelbase = 54;
const exercises = {
  snake: {
    lanes: [[0, 49, 800, 49], [0, 307, 800, 307]],
    cones: [[154, 178], [372, 178], [590, 178]],
    x: [45, 699],
    // Въезд и выезд идут вдоль полосы, кривизна на стыках с дугами одинаковая.
    y(x) {
      if (x < 154) return 128.5 + 16.5 * Math.cos(Math.PI * (x - 45) / 109);
      if (x > 590) return 128.5 - 16.5 * Math.cos(Math.PI * (x - 590) / 109);
      return 178 - 66 * Math.cos(Math.PI * (x - 154) / 218);
    },
    tips: [
      [0, 'Смотрите на просвет слева от первого конуса. Немного поверните руль влево.'],
      [.09, 'Плавно крутите руль вправо. Переведите взгляд за второй конус.'],
      [.25, 'Выровняйте руль, затем поверните влево. Смотрите туда, куда хотите выехать.'],
      [.58, 'Снова выровняйте руль и поверните вправо, огибая последний конус.'],
      [.89, 'Верните руль в прямое положение и продолжайте движение.']
    ]
  },
  hill: {
    lanes: [[0, 60, 800, 60], [0, 198, 800, 198]],
    cones: [[175, 77], [175, 181], [433, 77], [433, 181], [655, 77], [655, 181]],
    x: [45, 695], y: () => 129,
    tips: [
      [0, 'Смотрите на вершину подъёма. Держите колёса прямо.'],
      [.25, 'Плавно нажмите на тормоз, чтобы остановиться на подъёме.'],
      [.44, 'Остановитесь и удерживайте машину стояночным тормозом.'],
      [.485, 'Добавьте газ, почувствуйте тягу и отпустите стояночный тормоз, чтобы не откатиться.'],
      [.78, 'На вершине плавно убавьте газ. Посмотрите на дорогу впереди.']
    ]
  },
  stop: {
    lanes: [[0, 83, 800, 83], [0, 273, 800, 273], [646, 83, 646, 273, 12]],
    cones: [[156, 108], [156, 248], [612, 108], [612, 248]],
    x: [45, 551], y: () => 178,
    tips: [
      [0, 'Найдите взглядом стоп-линию. Держитесь посередине полосы.'],
      [.42, 'Снимите ногу с газа и начните плавно тормозить.'],
      [.64, 'Смотрите на стоп-линию и плавно замедляйтесь. Перед самой остановкой чуть отпустите тормоз.'],
      [.96, 'Остановитесь перед линией. Удерживайте педаль тормоза.']
    ]
  },
  park: {
    lanes: [[0, 54, 800, 54], [0, 298, 800, 298], [0, 190, 239, 190],
      [239, 190, 239, 298], [486, 190, 800, 190], [486, 190, 486, 298]],
    cones: [[220, 206], [220, 280], [505, 206], [505, 280]],
    // Середина кармана — 362,5. От задней оси до центра кузова — 27,5.
    x: [672, 335],
    y(x) {
      const t = Math.max(0, Math.min(1, (525 - x) / 180));
      return 122 + 122 * t ** 3 * (10 - 15 * t + 6 * t * t);
    },
    tips: [
      [0, 'Встаньте параллельно бордюру. Проверьте зеркала и посмотрите назад.'],
      [.12, 'Начните сдавать назад на прямых колёсах. Смотрите в заднее окно и в правое зеркало.'],
      [.43, 'Крутите руль вправо. В правом зеркале следите за въездом в карман.'],
      [.66, 'Выровняйте руль, затем крутите его влево. Следите, чтобы передний бампер не задел машину впереди.'],
      [.97, 'Машина параллельна бордюру. Выровняйте колёса и остановитесь.']
    ]
  }
};

// Траектория задаётся для середины задней оси. При движении назад
// меняется ход по X, а продольная ось по-прежнему направлена к капоту.
function pose(track, p) {
  const x = track.x[0] + (track.x[1] - track.x[0]) * p;
  const y = track.y(x), left = track.y(x - .1), right = track.y(x + .1);
  const slope = (right - left) / .2;
  const curvature = (right + left - 2 * y) / (.01 * (1 + slope ** 2) ** 1.5);
  const angle = Math.atan(slope);
  const steer = side => Math.atan(wheelbase * curvature / (1 - side * curvature));
  return {x, y, angle, front: [steer(-19), steer(19)]};
}

const degrees = angle => angle * 180 / Math.PI;
function hillHeight(x) {
  const t = Math.max(0, Math.min(1, (x - 120) / 485));
  return 337 - 52 * (1 - Math.cos(t * Math.PI)) / 2;
}
function axleHeight(x) {
  // Радиус шины 11 и ещё 2 до верхней кромки разметки, по нормали к склону.
  const slope = (hillHeight(x + 1) - hillHeight(x - 1)) / 2;
  return hillHeight(x) - 13 * Math.hypot(1, slope);
}
function sidePose(x) {
  // Увеличенный профиль с базой 64 сохраняет центр машины на виде сверху.
  x -= 5;
  const y = axleHeight(x);
  let angle = 0;
  for (let i = 0; i < 4; i++) {
    const dx = 64 * Math.cos(angle);
    angle = Math.atan2(axleHeight(x + dx) - y, dx);
  }
  return {x, y, angle};
}
function playback(key, time) {
  const ease = t => .5 - .5 * Math.cos(Math.PI * t);
  if (key !== 'hill') return ease(time);
  if (time < .375) return .48 * ease(time / .375);
  if (time < .625) return .48;
  return .48 + .52 * ease((time - .625) / .375);
}
function setupYard() {
  const svg = byId('yard'), progress = byId('progress'), play = byId('play'), car = byId('car');
  const buttons = document.querySelectorAll('[data-key]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const transform = (el, value) => el.setAttribute('transform', value);
  let key, track, p, drag, frame = 0, elapsed = 0, viewWidth = 800;
  const path = points => 'M' + points.map(pair => pair.join(' ')).join('L');
  const place = ({x,y,angle}) => `translate(${x} ${y}) rotate(${degrees(angle)})`;
  const center = state => [state.x + 27 * Math.cos(state.angle), state.y + 27 * Math.sin(state.angle)];
  const clamp = value => Math.min(1, Math.max(0, value));
  function resize() {
    const {width, height} = svg.getBoundingClientRect();
    if (!width || !height) return;
    const next = window.matchMedia('(max-width: 700px)').matches ? 330 * width / height : 800;
    if (next === viewWidth) return;
    viewWidth = next;
    drag = null;
    if (key === 'stop') renderTrack();
    if (track) draw(p);
  }
  function follow(state) {
    if (viewWidth === 800) {
      svg.setAttribute('viewBox', '0 0 800 356');
      return;
    }
    // Оставляем место по ходу движения. В конце парковки показываем весь карман.
    const lead = key === 'park' ? .5 + .26 * (1 - p) : .24;
    const left = Math.max(0, Math.min(800 - viewWidth, center(state)[0] - lead * viewWidth));
    svg.setAttribute('viewBox', [left, key === 'hill' ? 26 : 13, viewWidth, 330].join(' '));
  }
  function draw(value) {
    p = clamp(value);
    const state = pose(track, p);
    follow(state);
    svg.classList.toggle('braking', (key === 'stop' && p >= .42) ||
      (key === 'hill' && p >= .25 && p < .485));
    transform(car, place(state));
    transform(byId('left'), 'rotate(' + degrees(state.front[0]) + ')');
    transform(byId('right'), 'rotate(' + degrees(state.front[1]) + ')');
    if (key === 'hill') transform(byId('side'), place(sidePose(state.x)));
    const tip = track.tips.filter(([at]) => at <= p).pop()[1];
    if (byId('tip').textContent !== tip) byId('tip').textContent = tip;
    progress.value = Math.round(p * 1000);
    progress.setAttribute('aria-valuetext', Math.round(p * 100) + '%');
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = p >= 1 ? 'Ещё раз' : 'Показать';
    play.classList.remove('playing');
  }
  function manual(value) {
    elapsed = 0;
    draw(value);
    pause();
  }
  function selectExercise(button) {
    key = button.dataset.key;
    drag = null;
    const name = key === 'park' ? 'Параллельная парковка' : button.textContent;
    byId('task').textContent = name;
    svg.setAttribute('aria-label', name + '. Вид сверху' + (key === 'hill' ? ' и сбоку' : '') +
      (key === 'park' ? ', движение задним ходом' : ''));
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    renderTrack();
    manual(0);
  }
  function renderTrack() {
    track = exercises[key];
    if (key === 'stop') {
      // На коротком экране начинаем ближе, чтобы линия была видна с первого кадра.
      const start = Math.max(45, 670 - .76 * viewWidth - 27);
      track = {...track, x:[start, track.x[1]],
        cones:track.cones.map(([x,y]) => [x === 156 ? start + 111 : x, y])};
    }
    const markings = track.lanes.map(([x,y,u,v,width=5]) =>
      `<path d="M${x} ${y}L${u} ${v}" stroke="#f5f6ef" stroke-width="${width}"/>`);
    if (key === 'stop') markings.push('<text fill="white" font-size="42" font-weight="700" text-anchor="middle" transform="translate(535 178) rotate(90)">СТОП</text>');
    if (key === 'hill') markings.push('<path d="M315 94h117M315 164h117" stroke="#fff" stroke-width="4" stroke-dasharray="9 6"/><path d="M446 62V196" stroke="#f5f6ef" stroke-width="8"/>');
    if (key === 'park') {
      // Места по сторонам от кармана.
      for (const x of [100,625]) {
        markings.push(`<g transform="translate(${x} 244)">
          <rect x="-48" y="-22" width="96" height="44" rx="12" fill="#95a6b0" stroke="#2b353e" stroke-width="2"/>
          <rect x="-39" y="-17" width="62" height="34" rx="9" fill="#31404b"/>
          <rect x="-26" y="-15" width="34" height="30" rx="5" fill="#afbfc8"/>
          <path stroke="#dbe5ec" stroke-width="3" d="M43-15v8m0 14v8"/>
        </g>`);
      }
    }
    // Линии и конусы берутся из тех же координат, что и при проверке зазоров.
    byId('paint').innerHTML = markings.join('');
    byId('markers').innerHTML = track.cones.map(([x,y]) =>
      `<use href="#cone" transform="translate(${x} ${y}) rotate(12)"/>`).join('');
    byId('profile').setAttribute('visibility', key === 'hill' ? 'visible' : 'hidden');
    const points = Array.from({length:241}, (_, i) => center(pose(track, i / 240)));
    byId('route').setAttribute('d', path(points));
  }
  function run() {
    if (frame) return pause();
    if (p >= 1) manual(0);
    const duration = motion.matches ? 16000 : key === 'hill' ? 12000 : 11000;
    if (!elapsed) {
      // Подхватить ползунок с текущего положения, в том числе после остановки на горке.
      let lo = 0, hi = 1;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (playback(key, mid) < p) lo = mid;
        else hi = mid;
      }
      elapsed = lo;
    }
    let last = performance.now();
    function step(now) {
      elapsed = clamp(elapsed + Math.max(0, now - last) / duration);
      last = now;
      draw(playback(key, elapsed));
      if (elapsed >= 1) pause();
      else frame = requestAnimationFrame(step);
    }
    play.textContent = 'Пауза';
    play.classList.add('playing');
    frame = requestAnimationFrame(step);
  }
  function pointer(event, inverse) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(inverse);
  }
  car.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag || !e.isPrimary) return;
    // Движение камеры не должно суммироваться со смещением пальца.
    const inverse = svg.getScreenCTM().inverse();
    const at = pointer(e, inverse);
    const [x,y] = center(pose(track,p));
    drag = {id:e.pointerId, inverse, from:p, clientX:e.clientX, dx:x-at.x, dy:y-at.y, start:at, pending:e.pointerType === 'touch'};
    if (!drag.pending) pause();
    car.setPointerCapture(e.pointerId);
  });
  car.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const at = pointer(e, drag.inverse);
    if (drag.pending) {
      const dx = Math.abs(at.x - drag.start.x);
      if (dx < 4 || dx <= Math.abs(at.y - drag.start.y)) return;
      drag.pending = false;
    }
    if (viewWidth !== 800) {
      // Камера едет за машиной: один взмах пальцем проходит весь путь.
      const sign = Math.sign(track.x[1] - track.x[0]);
      manual(clamp(drag.from + sign * (e.clientX - drag.clientX) / (.7 * svg.getBoundingClientRect().width)));
      return;
    }
    // Сохраняем точку захвата и проецируем смещение на кривую центра кузова.
    const distance = t => {
      const [x,y] = center(pose(track,t));
      const dy = e.pointerType === 'touch' ? 0 : y-at.y-drag.dy;
      return (x-at.x-drag.dx) ** 2 + dy ** 2;
    };
    let best = 0;
    for (let i = 1; i <= 100; i++) {
      if (distance(i/100) < distance(best)) best = i/100;
    }
    let a = clamp(best - .01), b = clamp(best + .01);
    for (let i = 0; i < 16; i++) {
      const third = (b - a) / 3;
      if (distance(a + third) < distance(b - third)) b -= third;
      else a += third;
    }
    manual(Math.round((a + b) * 500) / 1000);
  });
  car.addEventListener('lostpointercapture', () => { drag = null; });
  buttons.forEach(button => button.addEventListener('click', () => selectExercise(button)));
  progress.addEventListener('input', () => manual(Number(progress.value) / 1000));
  progress.addEventListener('keydown', e => {
    const delta = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if (!delta) return;
    e.preventDefault();
    manual(p + delta * (e.shiftKey ? .1 : .02));
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  play.addEventListener('click', run);
  const ramp = Array.from({length:161}, (_, i) => [i * 5, hillHeight(i * 5)]);
  byId('ramp').setAttribute('d', path(ramp) + 'V360H0Z');
  document.querySelector('.switch').hidden = false;
  byId('lesson').hidden = false;
  resize();
  selectExercise(buttons[0]);
  new ResizeObserver(resize).observe(svg);
}

// Независимые части страницы не мешают друг другу при ошибке инициализации.
for (const setup of [setupMenu, setupCalculator, setupYard]) {
  try { setup(); } catch (error) { console.error(error); }
}
