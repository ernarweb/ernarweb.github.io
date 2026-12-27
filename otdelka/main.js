'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const selected = name => $('input[name="' + name + '"]:checked');
const numbers = text => text.split(' ').map(Number);
const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 });
const qty = n => format.format(n);
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const range = ([low, high]) => 'Примерно от ' + money(low) + ' до ' + money(high) + ' ₸';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Угловой вырез заменяет два отрезка стен отрезками такой же длины.
function roomSize(w, h, cutW = 0, cutH = 0) {
  if (cutW >= w || cutH >= h) return null;
  return {
    w, h, cutW, cutH, left: w - cutW, top: h - cutH,
    area: (w * h - cutW * cutH) / 10000,
    perimeter: 2 * (w + h) / 100
  };
}

function cost(element, amount) {
  return numbers(element.dataset.rate).map(price => Math.round(price * amount + 1e-8));
}

function estimate(room, choice) {
  const { canvas, profile, lights, chandelier, rail, pipes } = choice;
  const rows = [];
  function add(label, rate, amount) {
    if (amount) rows.push({ label, sum: cost(rate, amount) });
  }
  add(canvas.value + ' полотно, ' + qty(room.area) + ' м²', canvas, room.area);
  add('Профиль, ' + qty(room.perimeter) + ' м', profile, room.perimeter);
  add('Светильники, ' + lights + ' шт.', $('.lighting .extra .rate'), lights);
  add('Монтаж люстры', $('#chandelier').closest('label').querySelector('.rate'), Number(chandelier));
  add('Ниша, ' + qty(rail / 100) + ' м', $('#niche').closest('label').querySelector('.rate'), rail / 100);
  add('Обводка труб, ' + pipes + ' шт.', $('#pipes').closest('.extra').querySelector('.rate'), pipes);
  const total = [0, 1].map(i => rows.reduce((sum, row) => sum + row.sum[i], 0));
  return { rows, total };
}

function showQuote(name, sum, message) {
  const link = $('#' + name + '-send');
  const output = $('#' + name + '-sum');
  const value = sum ? range(sum) : 'Проверьте значения в полях';
  if (output.textContent !== value) output.textContent = value;
  if (sum) {
    link.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(message + '\n' + value + '.');
    link.removeAttribute('aria-disabled');
  } else {
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
  }
}

function ceilingMessage(room, choice, positions) {
  const { w, h, cutW, cutH, area, perimeter } = room;
  const { canvas, profile, lights, chandelier, rail, pipes } = choice;
  const lines = [
    'Здравствуйте! Хочу обсудить натяжной потолок.',
    (cutW ? 'Комната буквой Г' : 'Прямоугольная комната') + ', ширина ' + w + ' см, длина ' + h + ' см.',
    cutW && 'Вырез справа внизу: ширина ' + cutW + ' см, длина ' + cutH + ' см.',
    'Площадь ' + qty(area) + ' м², периметр ' + qty(perimeter) + ' м, углов ' + (cutW ? 6 : 4) + '.',
    'Полотно: ' + canvas.value.toLowerCase() + '. Профиль: ' + profile.value.toLowerCase() + '.',
    'Светильники: ' + (lights ? lights + ' шт. без ламп' : 'нет') + '. Люстра: ' + (chandelier ? 'да' : 'нет') + '.',
    'Ниша для штор: ' + (rail ? rail + ' см' : 'нет') + '. Обводка труб: ' + (pipes ? pipes + ' шт.' : 'нет.'),
    positions && 'Точки света от левого верхнего угла, вправо и вниз (см): ' + positions + '.',
    'Могу приложить фото комнаты.'
  ];
  return lines.filter(Boolean).join('\n');
}

function breakdown(rows) {
  const items = $('#items');
  items.replaceChildren();
  for (const { label, sum } of rows) {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = sum[1] ? range(sum) : 'Входит в цену';
    row.append(dt, dd);
    items.append(row);
  }
}

// Координаты храним в сантиметрах, независимо от размера SVG на экране.
function lightGrid(w, h, count, offset = 0) {
  if (!count) return [];
  const columns = clamp(Math.round(Math.sqrt(count * w / h)), 1, count);
  const rows = Math.ceil(count / columns);
  const points = [];
  for (let j = 0; j < rows; j++) {
    const inRow = Math.ceil((count - points.length) / (rows - j));
    for (let i = 0; i < inRow; i++) {
      points.push({ x: (i + .5) * w / inRow, y: offset + (j + .5) * h / rows, step: w / inRow });
    }
  }
  return points;
}

function layout(room, lights, chandelier) {
  const { w, top, left, cutH } = room;
  const upper = Math.round(lights * w * top / (w * top + left * cutH));
  const points = lightGrid(w, top, upper).concat(lightGrid(left, cutH, lights - upper, top));
  if (chandelier) {
    const center = w * top >= left * cutH
      ? { x: w / 2, y: top / 2, pendant: true }
      : { x: left / 2, y: top + cutH / 2, pendant: true };
    for (const point of points) {
      // Сдвигаем не дальше середины шага, чтобы не попасть на соседний светильник.
      if (point.x === center.x && point.y === center.y) point.x -= Math.min(point.step / 2, point.x * .4);
    }
    points.push(center);
  }
  return points;
}

function constrain(point, room) {
  // Светильник не ставят вплотную к стене.
  const gap = Math.min(15, room.left / 4, room.top / 4);
  let x = clamp(point.x, gap, room.w - gap);
  let y = clamp(point.y, gap, room.h - gap);
  const overX = x - room.left + gap, overY = y - room.top + gap;
  if (room.cutW && overX > 0 && overY > 0) {
    if (overX < overY) x = room.left - gap;
    else y = room.top - gap;
  }
  return { x, y };
}

const plan = $('#plan');
let currentRoom, currentChoice, currentEstimate, projection;
let lamps = [];
let arrangement = '';
let dragging = null;

function updateLink() {
  if (!currentEstimate) return;
  const positions = lamps.some(p => p.moved) && lamps.map(p =>
    (p.pendant ? 'люстра ' : '') + Math.round(p.x) + '×' + Math.round(p.y)
  ).join(', ');
  showQuote('ceiling', currentEstimate.total, ceilingMessage(currentRoom, currentChoice, positions));
}

function svg(tag, attrs, parent = plan) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  parent.append(el);
  return el;
}

function positionLamp(node, index) {
  const p = lamps[index];
  const { x, y, scale } = projection;
  node.setAttribute('transform', 'translate(' + (x + p.x * scale) + ' ' + (y + p.y * scale) + ')');
  const name = p.pendant ? 'Люстра' : 'Светильник ' + (index + 1);
  node.setAttribute('aria-label', name + ', слева ' + Math.round(p.x) + ' см, сверху ' + Math.round(p.y) + ' см');
}

function drawPlan() {
  const width = plan.clientWidth;
  const height = plan.clientHeight;
  if (!width || !height) return;
  dragging = null;
  plan.replaceChildren();
  plan.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  const room = currentRoom;
  if (!room) {
    svg('text', { x: width / 2, y: height / 2 }).textContent = 'Проверьте размеры';
    return;
  }
  const scale = Math.min((width - 84) / room.w, (height - 80) / room.h);
  const w = room.w * scale, h = room.h * scale;
  const x = (width - w) / 2, y = (height - h) / 2;
  projection = { x, y, scale };
  const right = x + w, bottom = y + h;
  const elbowX = x + room.left * scale, elbowY = y + room.top * scale;
  const shape = [[x,y], [right,y], [right,elbowY], [elbowX,elbowY], [elbowX,bottom], [x,bottom]];
  if (room.cutW) {
    svg('path', { d: 'M' + right + ' ' + elbowY + 'V' + bottom + 'H' + elbowX,
      fill: 'none', stroke: '#827e9a', 'stroke-dasharray': '4 4' });
  }
  const border = currentChoice.profile;
  const shadow = border.value === 'Теневой';
  const halo = border.value === 'Парящий с подсветкой';
  if (halo) svg('polygon', { points: shape.join(' '), fill: 'none', stroke: '#c5baff', 'stroke-width': 12 });
  svg('polygon', {
    points: shape.join(' '), fill: '#f1efff', stroke: shadow ? '#302d42' : '#593ade',
    'stroke-width': shadow ? 4 : 2
  });

  function dimension(a, b, axis, value, vertical = false, flip = false) {
    const line = vertical ? 'M' + axis + ' ' + a + 'V' + b : 'M' + a + ' ' + axis + 'H' + b;
    svg('path', { d: line, stroke: '#aba9bf' });
    for (const v of [a, b]) {
      const [tx, ty] = vertical ? [axis, v] : [v, axis];
      svg('path', { d: 'M' + (tx - 3) + ' ' + (ty + 3) + 'l6 -6', stroke: '#625e78' });
    }
    let middle = (a + b) / 2;
    // При узкой комнате разводим подписи двух коротких отрезков.
    if (flip && vertical && h < 96) middle = a === y ? y - 24 : bottom + 24;
    if (flip && !vertical && w < 96) middle = a === x ? x - 24 : right + 24;
    const pos = axis + (flip ? 17 : -17);
    const [cx, cy] = vertical ? [pos, middle] : [middle, pos];
    const t = svg('text', { x: cx, y: cy, dy: '.35em' });
    if (vertical) t.setAttribute('transform', 'rotate(-90 ' + cx + ' ' + cy + ')');
    t.textContent = value;
  }
  dimension(x, right, y - 11, room.w);
  dimension(y, bottom, x - 11, room.h, true);
  if (room.cutW) {
    dimension(x, elbowX, bottom + 11, room.left, false, true);
    dimension(elbowX, right, bottom + 11, room.cutW, false, true);
    dimension(y, elbowY, right + 11, room.top, true, true);
    dimension(elbowY, bottom, right + 11, room.cutH, true, true);
  }

  lamps.forEach((p, index) => {
    const g = svg('g', { class: 'lamp', tabindex: 0, role: 'group', 'data-index': index,
      'aria-describedby': 'move-tip', 'aria-keyshortcuts': 'ArrowLeft ArrowRight ArrowUp ArrowDown' });
    svg('circle', { r: 22, fill: 'transparent' }, g);
    svg('circle', { r: p.pendant ? 18 : 14, class: 'ring', fill: 'none', stroke: '#1361c7', 'stroke-width': 3 }, g);
    svg('circle', { r: p.pendant ? 11 : 6, class: 'bulb', fill: 'white', stroke: '#593ade', 'stroke-width': 2 }, g);
    if (p.pendant) svg('path', { d: 'M-7 0H7M0 -7V7', stroke: '#593ade', 'stroke-width': 2 }, g);
    else svg('circle', { r: 2.5, fill: '#593ade' }, g);
    positionLamp(g, index);
  });
}

function moveLamp(node, point) {
  const i = Number(node.dataset.index);
  Object.assign(lamps[i], constrain(point, currentRoom), { moved: true });
  positionLamp(node, i);
  $('#reset').hidden = false;
  updateLink();
}

plan.addEventListener('pointerdown', event => {
  let node = event.target.closest('.lamp');
  if (!node || dragging || event.button !== 0) return;
  // Зоны касания соседних ламп могут пересекаться на узком экране.
  const bounds = plan.getBoundingClientRect();
  const x = event.clientX - bounds.left - projection.x;
  const y = event.clientY - bounds.top - projection.y;
  const distance = p => Math.hypot(x - p.x * projection.scale, y - p.y * projection.scale);
  const nearest = lamps.reduce((a, b) => distance(a) <= distance(b) ? a : b);
  node = plan.querySelectorAll('.lamp')[lamps.indexOf(nearest)];
  const point = lamps[node.dataset.index];
  dragging = { node, id: event.pointerId, dx: event.clientX, dy: event.clientY, x: point.x, y: point.y };
  node.setPointerCapture(event.pointerId);
  node.focus({ preventScroll: true });
});
plan.addEventListener('pointermove', event => {
  if (!dragging || dragging.id !== event.pointerId) return;
  const { node, dx, dy, x, y } = dragging;
  moveLamp(node, {
    x: x + (event.clientX - dx) / projection.scale,
    y: y + (event.clientY - dy) / projection.scale
  });
});
for (const type of ['lostpointercapture', 'pointerup', 'pointercancel']) {
  plan.addEventListener(type, event => { if (dragging?.id === event.pointerId) dragging = null });
}
plan.addEventListener('keydown', event => {
  const node = event.target.closest('.lamp');
  const delta = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
  if (!node || !delta) return;
  event.preventDefault();
  const p = lamps[node.dataset.index];
  const step = event.shiftKey ? 1 : 5;
  moveLamp(node, { x: p.x + delta[0] * step, y: p.y + delta[1] * step });
});

function read(id, active = true) {
  const input = $('#' + id);
  const value = input.valueAsNumber;
  const valid = !active || (Number.isFinite(value) && input.validity.valid);
  input.setAttribute('aria-invalid', String(!valid));
  if (!active) return 0;
  return valid ? value : null;
}

function dimensions() {
  const corner = selected('shape').value === 'corner';
  $('#cut').hidden = !corner;
  const w = read('width'), h = read('depth');
  const cw = read('cut-width', corner), ch = read('cut-depth', corner);
  const errors = [];
  if (w === null || h === null) errors.push('Укажите ширину и длину целыми числами от 50 до 3 000 см.');
  if (cw === null || ch === null) errors.push('Размеры выреза должны быть целыми числами от 10 до 2 970 см.');
  // Узкая часть комнаты не уже 30 см.
  if (corner && w && cw > w - 30) {
    $('#cut-width').setAttribute('aria-invalid', 'true');
    errors.push('Ширина выреза должна быть не больше ' + (w - 30) + ' см.');
  }
  if (corner && h && ch > h - 30) {
    $('#cut-depth').setAttribute('aria-invalid', 'true');
    errors.push('Длина выреза должна быть не больше ' + (h - 30) + ' см.');
  }
  $('#size-error').textContent = errors.join(' ');
  return errors.length ? null : roomSize(w, h, cw, ch);
}

function updateCeiling() {
  const room = dimensions();
  const previousProfile = currentChoice?.profile;
  const niche = $('#niche').checked;
  $('#niche-size').hidden = !niche;
  const lights = read('lights'), pipes = read('pipes');
  let rail = read('rail', niche);
  const around = room ? Math.round(room.perimeter * 100) : 3000;
  if (rail > around) {
    rail = null;
    $('#rail').setAttribute('aria-invalid', 'true');
  }
  const chandelier = $('#chandelier').checked;
  $('#light-error').textContent = lights === null ? 'Введите целое число светильников от 0 до 50.' : '';
  $('#pipe-error').textContent = pipes === null ? 'Введите целое число труб от 0 до 100.' : '';
  $('#rail-error').textContent = rail === null ? 'Введите длину ниши в целых сантиметрах от 10 до ' + money(Math.min(3000, around)) + '.' : '';
  currentRoom = room;
  currentChoice = { lights, pipes, rail, chandelier, canvas: selected('canvas'), profile: selected('profile') };
  // Дополнительные настройки спрятаны, поэтому на кнопке видно, что сейчас учтено в цене.
  const options = [currentChoice.canvas.value.toLowerCase() + ' полотно', currentChoice.profile.value.toLowerCase() + ' профиль'];
  if (chandelier) options.push('люстра');
  if (niche) options.push('ниша для штор');
  if (pipes) options.push('обводка труб');
  $('#more-now').textContent = 'Сейчас ' + options.slice(0, -1).join(', ') + ' и ' + options.at(-1);
  if (rail === null || pipes === null) $('#more').open = true;
  $('#area').textContent = room ? qty(room.area) + ' м²' : '—';
  $('#perimeter').textContent = room ? qty(room.perimeter) + ' м' : '—';
  $('#corners').textContent = room ? (room.cutW ? 6 : 4) : '—';
  const key = JSON.stringify([room, lights, chandelier]);
  if (key !== arrangement) {
    arrangement = key;
    lamps = room ? layout(room, lights || 0, chandelier) : [];
    $('#reset').hidden = true;
    drawPlan();
  } else if (previousProfile !== currentChoice.profile) drawPlan();
  if (!room || [lights, rail, pipes].includes(null)) {
    currentEstimate = null;
    breakdown([]);
    showQuote('ceiling', null);
    if (rail === null || pipes === null) {
      const summary = $('#ceiling-sum');
      summary.textContent = 'Проверьте ';
      for (const [id, label] of [['rail', 'длину ниши'], ['pipes', 'количество труб']]) {
        const input = $('#' + id);
        if (input.getAttribute('aria-invalid') !== 'true') continue;
        const link = document.createElement('a');
        link.href = '#' + id;
        link.textContent = label;
        link.addEventListener('click', event => {
          event.preventDefault();
          $('#more').open = true;
          input.focus({ preventScroll: true });
          input.scrollIntoView({ block: 'center' });
        });
        if (summary.childElementCount) summary.append(' и ');
        summary.append(link);
      }
    }
    return;
  }
  currentEstimate = estimate(room, currentChoice);
  breakdown(currentEstimate.rows);
  updateLink();
}

// Ссылка из справки ведёт к полотну внутри закрытого блока.
$('.guide a[href="#canvas-choice"]').addEventListener('click', () => { $('#more').open = true });

$('#reset').addEventListener('click', () => {
  arrangement = '';
  updateCeiling();
  plan.querySelector('.lamp')?.focus({ preventScroll: true });
});

function updateRepair() {
  const area = read('flat');
  const level = selected('level');
  const index = all('input[name="level"]').indexOf(level);
  all('.scope p').forEach((p, i) => { p.hidden = i !== index });
  all('.repair-images figure').forEach((figure, i) => { figure.hidden = i !== index });
  $('#flat-error').textContent = area === null ? 'Введите площадь от 10 до 999 м², до одной цифры после запятой.' : '';
  if (area === null) {
    $('#duration').textContent = '';
    showQuote('repair', null);
    return;
  }
  // В разметке указаны ориентиры сроков для квартиры площадью 50 м².
  const tenths = Math.max(200, Math.round(area * 10));
  const days = numbers(level.dataset.days).map(d => Math.ceil(d * tenths / 500));
  const unit = days[1] % 10 === 1 && days[1] % 100 !== 11 ? 'дня' : 'дней';
  const duration = 'Примерный срок — от ' + days[0] + ' до ' + days[1] + ' ' + unit + '.';
  $('#duration').textContent = duration;
  showQuote('repair', cost(level, area), [
    'Здравствуйте! Хочу обсудить ремонт квартиры площадью ' + qty(area) + ' м².',
    'Объём работ: ' + level.value + '.',
    duration,
    'Расчёт только за работу, без материалов и потолков. Могу приложить фото комнат и план квартиры.'
  ].join('\n'));
}

// Сбой в одной части страницы не должен останавливать остальные.
function start(init, onError) {
  try { init() } catch (error) {
    console.error(error);
    onError?.();
  }
}

start(() => {
  updateCeiling();
  $('#ceiling-calc').addEventListener('input', updateCeiling);
  if ('ResizeObserver' in window) new ResizeObserver(drawPlan).observe(plan);
  else window.addEventListener('resize', drawPlan);
}, () => { $('#drawing').hidden = true });

start(() => {
  updateRepair();
  $('#repair-calc').addEventListener('input', updateRepair);
});

start(() => {
  for (const box of all('.stepper')) {
    const input = box.querySelector('input');
    box.querySelectorAll('button').forEach((button, i) => {
      button.addEventListener('click', () => {
        const delta = Number(input.dataset.delta || 1);
        const number = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : Number(input.defaultValue);
        const next = Math.round((number + (i ? delta : -delta)) / Number(input.step)) * Number(input.step);
        input.value = Number(clamp(next, Number(input.min), Number(input.max)).toFixed(1));
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }
});

start(() => {
  // При обходе с клавиатуры поле должно оставаться над закреплённым итогом.
  for (const calc of [$('#ceiling-calc'), $('#repair-calc')]) {
    calc.addEventListener('focusin', event => {
      if (event.target.closest('.quote, .lamp')) return;
      const quote = calc.querySelector('.quote');
      if (getComputedStyle(quote).position !== 'sticky') return;
      requestAnimationFrame(() => {
        const overlap = event.target.getBoundingClientRect().bottom + 10 - quote.getBoundingClientRect().top;
        if (overlap > 0) window.scrollBy(0, overlap);
      });
    });
  }
});

start(() => {
  // Навигация остаётся открытой, если JavaScript отключён.
  const menu = $('.menu');
  const setMenu = open => menu.setAttribute('aria-expanded', String(open));
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $('#nav').addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.mast')) setMenu(false);
  });
  menu.hidden = false;
});

start(() => {
  const scenes = all('.scene');
  let slide = 0;
  all('.gallery-controls button').forEach((button, i) => {
    button.addEventListener('click', () => {
      scenes[slide].hidden = true;
      slide = (slide + (i ? 1 : -1) + scenes.length) % scenes.length;
      scenes[slide].hidden = false;
      $('#slide-status').textContent = scenes[slide].querySelector('figcaption').textContent;
    });
  });
  $('.gallery-controls').hidden = false;
});

start(() => {
  all('.note details').forEach(note => {
    note.addEventListener('toggle', () => {
      if (note.open) all('.note details').forEach(other => { if (note !== other) other.open = false });
    });
  });
});
