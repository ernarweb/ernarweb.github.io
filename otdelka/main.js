'use strict';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 });
const qty = n => fmt.format(n);
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const range = pair => pair.map(money).join('–') + ' ₸';
const amount = ([a, b]) => 'от ' + money(a) + ' до ' + money(b) + ' ₸';
const pair = text => text.split(' ').map(Number);
const cost = (rate, units) => pair(rate).map(n => Math.round(n * units + 1e-8));

function numeric(text, step) {
  const raw = String(text).trim();
  if (!(step === 1 ? /^\d+$/ : /^\d+([.,]\d)?$/).test(raw)) return null;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function readValue(text, limits, commit = false) {
  const n = numeric(text, limits.step);
  if (n === null) return null;
  if (commit) return clamp(n, limits.min, limits.max);
  return n >= limits.min && n <= limits.max ? n : null;
}

function maxSize(id, values, max) {
  if (id === 'cut-width') return Math.min(max, values.width - 30);
  if (id === 'cut-depth') return Math.min(max, values.depth - 30);
  if (id === 'rail') return Math.min(max, 2 * (values.width + values.depth));
  return max;
}

function roomSize(w, h, cutW = 0, cutH = 0) {
  if (w - cutW < 30 || h - cutH < 30 || Boolean(cutW) !== Boolean(cutH)) return null;
  return {
    w, h, cutW, cutH, left: w - cutW, top: h - cutH,
    area: (w * h - cutW * cutH) / 10000, perimeter: 2 * (w + h) / 100,
    corners: cutW ? 6 : 4
  };
}

function ceiling(room, choice, rates) {
  const { canvas, profile, lights, chandelier, rail, pipes } = choice;
  const rows = [];
  function add(label, rate, units) {
    if (units) rows.push({ label, sum: cost(rate, units) });
  }
  add(canvas.value + ' полотно, ' + qty(room.area) + ' м²', canvas.rate, room.area);
  add('Профиль «' + profile.value + '», ' + qty(room.perimeter) + ' м', profile.rate, room.perimeter);
  add('Светильники, ' + lights + ' шт.', rates.light, lights);
  add('Монтаж люстры', rates.pendant, Number(chandelier));
  add('Ниша, ' + qty(rail / 100) + ' м', rates.niche, rail / 100);
  add('Обводка труб, ' + pipes + ' шт.', rates.pipe, pipes);
  const total = [0, 1].map(i => rows.reduce((sum, row) => sum + row.sum[i], 0));
  const notes = [];
  if (room.area < 5) notes.push('Комнаты меньше 5 м² считаются отдельно.');
  if (room.corners > 4) notes.push('Углы сверх четырёх считаются отдельно.');
  const options = [room.cutW && 'вырез ' + room.cutW + ' × ' + room.cutH + ' см',
    rail && 'ниша ' + rail + ' см', pipes && 'трубы — ' + pipes + ' шт.'].filter(Boolean);
  const geometry = qty(room.area) + ' м² · ' + qty(room.perimeter) + ' м по периметру · ' + (room.corners === 6 ? '6 углов' : '4 угла');
  const service = 'Потолок ' + qty(room.area) + ' м²';
  const chosen = [service, canvas.value.toLowerCase() + ' полотно',
    'профиль «' + profile.value + '»', 'светильники — ' + lights + ' шт.', chandelier && 'люстра', ...options].filter(Boolean).join(' · ');
  return { rows, total, service, chosen, geometry, options, notes, room, choice };
}

function repair(area, level) {
  // Ориентиры сроков даны для 50 м². Для маленьких квартир берём минимум 20 м².
  const tenths = Math.max(200, Math.round(area * 10));
  const days = pair(level.days).map(n => Math.ceil(n * tenths / 500));
  const unit = days[1] % 10 === 1 && days[1] % 100 !== 11 ? 'дня' : 'дней';
  const duration = 'От ' + days[0] + ' до ' + days[1] + ' ' + unit;
  const total = cost(level.rate, area);
  const service = 'Ремонт ' + qty(area) + ' м²';
  const rows = [{ label: qty(area) + ' м² × ' + range(pair(level.rate)) + '/м²', sum: total }];
  return { rows, total, service, duration, area, level, chosen: service + ' · ' + level.value };
}

function message(quote, lamps = []) {
  if (quote.level) return [
    'Здравствуйте! Хочу обсудить ремонт квартиры площадью ' + qty(quote.area) + ' м².',
    'Вид работ — ' + quote.level.value.toLowerCase() + '.',
    'Примерно ' + amount(quote.total) + ' за работу, без материалов и потолков.',
    'Примерный срок — ' + quote.duration.toLowerCase() + '.'
  ].join('\n');
  const { w, h, cutW, cutH } = quote.room;
  const { canvas, profile, lights, chandelier, rail, pipes } = quote.choice;
  const positions = lamps.some(p => p.moved) && lamps.map(p =>
    (p.pendant ? 'люстра ' : '') + Math.round(p.x) + '×' + Math.round(p.y)
  ).join(', ');
  return [
    'Здравствуйте! Хочу обсудить натяжной потолок.',
    (cutW ? 'Комната буквой Г' : 'Прямоугольная комната') + ', ' + w + ' × ' + h + ' см.',
    cutW && 'Вырез справа внизу ' + cutW + ' × ' + cutH + ' см.',
    quote.geometry + '.',
    canvas.value + ' полотно, профиль «' + profile.value + '».',
    'Светильники — ' + (lights ? lights + ' шт. без ламп' : 'нет') + '. Люстра — ' + (chandelier ? 'да' : 'нет') + '.',
    'Ниша для штор — ' + (rail ? rail + ' см' : 'нет') + '. Обводка труб — ' + (pipes ? pipes + ' шт.' : 'нет') + '.',
    positions && 'Точки света от левого верхнего угла, вправо и вниз (см) — ' + positions + '.',
    'Примерно ' + amount(quote.total) + '.', ...quote.notes
  ].filter(Boolean).join('\n');
}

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

if (typeof module !== 'undefined') module.exports = {
  readValue, maxSize, roomSize, ceiling, repair, message, layout, constrain, range, amount
};
if (typeof document !== 'undefined') init();

function init() {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const calculator = $('#calculator');
  const fields = all('.stepper input');
  const rates = {};
  all('[data-item]').forEach(item => { rates[item.dataset.item] = item.dataset.rate });
  const values = {};
  const active = id => {
    if (renovating) return id === 'flat';
    if (id === 'rail') return $('#niche').checked;
    if (id.startsWith('cut-')) return $('#corner').checked;
    return id !== 'flat';
  };
  const selected = name => {
    const input = $('input[name="' + name + '"]:checked');
    return { value: input.value, rate: input.dataset.rate, days: input.dataset.days, scope: input.dataset.scope };
  };
  function limits(input) {
    const source = input.type === 'text' ? input.dataset : input;
    return { min: +source.min, max: maxSize(input.id, values, +source.max), step: +source.step };
  }
  fields.forEach(input => { values[input.id] = Number(input.defaultValue) });
  let renovating = false, quote, price, arrangement = '', lamps = [], drag;
  const plan = $('#plan');
  const dots = $('#lamps');
  const reset = $('#reset');

  function updateMessage() {
    const text = message(quote, lamps);
    $('#message').textContent = text;
    $('#send').href = 'https://wa.me/77000000000?text=' + encodeURIComponent(text);
  }

  function fitPlan() {
    if (renovating || !quote) return;
    const { w, h } = quote.room;
    const frame = plan.parentElement;
    const scale = Math.min(frame.clientWidth / w, frame.clientHeight / h);
    plan.style.width = w * scale + 'px';
    plan.style.height = h * scale + 'px';
  }
  function position(node, point) {
    const { w, h } = quote.room;
    node.style.left = point.x / w * 100 + '%';
    node.style.top = point.y / h * 100 + '%';
    node.setAttribute('aria-label', (point.pendant ? 'Люстра' : 'Светильник ' + (+node.dataset.index + 1)) +
      ', от левой стены ' + Math.round(point.x) + ' см, сверху ' + Math.round(point.y) + ' см');
  }
  function draw() {
    const { room, choice } = quote;
    const key = [room.w, room.h, room.cutW, room.cutH, choice.lights, choice.chandelier].join('/');
    $('#outline').setAttribute('class', { 'Теневой': 'shadow', 'Парящий с подсветкой': 'glow' }[choice.profile.value] || '');
    fitPlan();
    if (arrangement === key) return;
    const x = room.left / room.w * 100, y = room.top / room.h * 100;
    $('#outline').setAttribute('d', 'M0 0H100V' + y + 'H' + x + 'V100H0Z');
    const next = layout(room, choice.lights, choice.chandelier);
    // При добавлении света сохраняем точки, которые уже передвинули вручную.
    if (arrangement.split('/').slice(0, 4).join('/') === key.split('/').slice(0, 4).join('/')) {
      next.forEach((p, i) => {
        const old = p.pendant ? lamps.find(lamp => lamp.pendant) : lamps[i];
        if (old && old.moved && old.pendant === p.pendant) next[i] = old;
      });
    }
    lamps = next;
    arrangement = key;
    drag = null;
    dots.textContent = '';
    lamps.forEach((p, i) => {
      const node = document.createElement('button');
      node.type = 'button';
      node.className = p.pendant ? 'lamp pendant' : 'lamp';
      node.dataset.index = i;
      node.setAttribute('aria-describedby', 'move-tip');
      node.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown');
      position(node, p);
      dots.appendChild(node);
    });
    reset.hidden = !lamps.some(p => p.moved);
  }

  function move(node, target) {
    const point = lamps[node.dataset.index];
    Object.assign(point, constrain(target, quote.room), { moved: true });
    position(node, point);
    reset.hidden = false;
  }
  dots.addEventListener('pointerdown', event => {
    if (!quote || renovating || drag || event.button !== 0 || !event.target.matches('.lamp')) return;
    const node = event.target, point = lamps[node.dataset.index];
    const rect = plan.getBoundingClientRect();
    drag = { node, id: event.pointerId, x: point.x, y: point.y, startX: event.clientX, startY: event.clientY,
      sx: quote.room.w / rect.width, sy: quote.room.h / rect.height };
    try { node.setPointerCapture(event.pointerId); } catch (e) { /* жест уже забрала система */ }
  });
  dots.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    move(drag.node, { x: drag.x + (event.clientX - drag.startX) * drag.sx,
      y: drag.y + (event.clientY - drag.startY) * drag.sy });
  });
  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    drag = null;
    if (quote) updateMessage();
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => dots.addEventListener(type, finish));
  dots.addEventListener('keydown', event => {
    const delta = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
    if (!quote || renovating || !delta || !event.target.matches('.lamp')) return;
    event.preventDefault();
    const point = lamps[event.target.dataset.index], step = event.shiftKey ? 1 : 5;
    move(event.target, { x: point.x + delta[0] * step, y: point.y + delta[1] * step });
    updateMessage();
    $('#status').textContent = event.target.getAttribute('aria-label');
  });
  reset.addEventListener('click', () => {
    if (!quote) return;
    arrangement = '';
    draw();
    updateMessage();
    dots.firstElementChild.focus({ preventScroll: true });
  });

  function sticky() {
    $('.bar').hidden = !quote || price.getBoundingClientRect().bottom > 0;
  }

  function showQuote() {
    const { service, total, rows, chosen } = quote;
    price.firstElementChild.lastChild.nodeValue = ' ' + amount(total);
    $('#chosen').textContent = chosen;
    $('#service').textContent = service;
    $('#total').textContent = range(total);
    $('#status').textContent = service + ', примерно ' + amount(total) + (quote.duration ? ', ' + quote.duration : '');
    $('#bill').textContent = '';
    rows.forEach(row => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = row.label;
      dd.textContent = row.sum[1] ? range(row.sum) : 'Входит в цену';
      $('#bill').append(dt, dd);
    });
    $('#notice').hidden = renovating;
    if (renovating) {
      $('#scope').textContent = quote.level.scope;
      $('#duration').textContent = quote.duration;
    } else {
      $('#geometry').textContent = quote.geometry;
      $('#extras').textContent = quote.options.join(' · ');
      $('#notice').textContent = quote.notes.concat('Точную цену назовём после замера.').join(' ');
      draw();
    }
    updateMessage();
    sticky();
  }

  function update(commit) {
    $('#cut').hidden = !$('#corner').checked;
    $('#niche-size').hidden = !$('#niche').checked;
    let error = '';
    for (const input of fields) {
      if (!active(input.id)) continue;
      const bounds = limits(input);
      let n = readValue(input.value, bounds, commit);
      if (commit) {
        if (n === null) n = clamp(values[input.id], bounds.min, bounds.max);
        input.value = String(n).replace('.', ',');
      }
      input.setAttribute('aria-invalid', String(n === null));
      if (n === null) {
        error = input.getAttribute('aria-label') + ' — от ' + bounds.min + ' до ' + bounds.max +
          (bounds.step === 1 ? ', целое число' : ', до одной цифры после запятой');
      } else {
        values[input.id] = n;
      }
    }
    $('#feedback').textContent = error;
    // Место под ценой не меняется, пока человек дописывает число.
    price.style.minHeight = error ? (price.style.minHeight || price.offsetHeight + 'px') : '';
    price.classList.toggle('bad', Boolean(error));
    $('#send').setAttribute('aria-disabled', String(Boolean(error)));
    if (error) {
      quote = null;
      drag = null;
      price.firstElementChild.lastChild.nodeValue = ' ' + error;
      $('#status').textContent = error;
      $('#send').removeAttribute('href');
      $('#bill').textContent = $('#chosen').textContent = $('#message').textContent = '';
      $(renovating ? '#duration' : '#geometry').textContent = '';
      sticky();
      return;
    }
    if (renovating) {
      quote = repair(values.flat, selected('level'));
    } else {
      const corner = $('#corner').checked;
      const room = roomSize(values.width, values.depth, corner ? values['cut-width'] : 0, corner ? values['cut-depth'] : 0);
      quote = ceiling(room, {
        canvas: selected('canvas'), profile: selected('profile'), lights: values.lights,
        chandelier: $('#chandelier').checked, rail: $('#niche').checked ? values.rail : 0, pipes: values.pipes
      }, rates);
    }
    showQuote();
  }

  calculator.addEventListener('input', event => {
    if (event.target.matches('.stepper input')) update(false);
  });
  calculator.addEventListener('change', event => {
    if (event.target.matches('[type=radio], [type=checkbox]')) update(true);
  });
  calculator.addEventListener('focusout', event => {
    if (event.target.matches('.stepper input')) update(true);
  });
  calculator.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.matches('.stepper input')) event.target.blur();
  });
  all('.stepper').forEach(box => {
    const input = box.querySelector('input');
    const adjust = direction => {
      const bounds = limits(input);
      const current = readValue(input.value, bounds, true);
      const n = (current === null ? values[input.id] : current) + direction * Number(input.dataset.delta || 1);
      input.value = Number(clamp(n, bounds.min, bounds.max).toFixed(1));
      update(true);
    };
    box.firstElementChild.addEventListener('click', () => adjust(-1));
    box.lastElementChild.addEventListener('click', () => adjust(1));
  });

  function switchMode() {
    const hash = location.hash;
    if (hash !== '#ceiling' && hash !== '#renovation' && hash && price) return;
    drag = null;
    renovating = hash === '#renovation';
    $('#room').hidden = $('#installation').hidden = renovating;
    $('#repair').hidden = $('#payment').hidden = !renovating;
    $('#ceiling').setAttribute('aria-current', String(!renovating));
    $('#renovation').setAttribute('aria-current', String(renovating));
    price = $(renovating ? '#repair .price' : '#room .price');
    update(true);
  }
  calculator.hidden = false;
  switchMode();
  // Вкладка меняется на месте: обычный якорь прокрутил бы страницу к началу.
  [$('#ceiling'), $('#renovation')].forEach(tab => {
    tab.addEventListener('mousedown', event => event.preventDefault()); // фокус тоже прокручивает
    tab.addEventListener('click', event => {
      event.preventDefault();
      history.replaceState(null, '', tab.hash);
      switchMode();
    });
  });
  window.addEventListener('hashchange', switchMode);
  window.addEventListener('scroll', sticky, { passive: true });
  window.addEventListener('resize', () => { fitPlan(); sticky() });
  if ('ResizeObserver' in window) new ResizeObserver(fitPlan).observe(plan.parentElement);
}
