'use strict';

const dimensions = {
  length: [120, 600, 300], side: [120, 500, 180],
  width: [100, 500, 200], height: [180, 300, 240], run: [100, 600, 240]
};
const axes = {
  straight: [['length', 'Длина кухни']],
  corner: [['length', 'Стена А'], ['side', 'Стена Б']],
  wardrobe: [['width', 'Ширина'], ['height', 'Высота']],
  closet: [['run', 'Длина ряда']]
};
const names = { straight: 'Прямая кухня', corner: 'Угловая кухня', wardrobe: 'Шкаф-купе', closet: 'Гардеробная' };
const units = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 });
const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const format = pair => pair.map(n => money.format(n)).join('–') + ' ₸';
const metres = cm => units.format(cm / 100);

function initialSizes() {
  const sizes = {};
  for (const key of Object.keys(dimensions)) sizes[key] = dimensions[key][2];
  return sizes;
}

// Незаконченный ввод не меняет ни размер, ни положение курсора.
function readSize(key, raw, previous, commit) {
  const [min, max] = dimensions[key];
  if (!/^[0-9]+$/.test(raw.trim())) return previous;
  const n = Number(raw);
  if (!commit && (n < min || n > max)) return previous;
  return Math.max(min, Math.min(max, n));
}

function measure(type, sizes) {
  const { length, side, width, height, run } = sizes;
  switch (type) {
    case 'corner':
      return { spans: [length, side], height: 220, cm: length + side - 60,
        short: metres(length) + ' + ' + metres(side) + ' м',
        description: `стена А — ${length} см, стена Б — ${side} см, высота 220 см` };
    case 'wardrobe':
      return { spans: [width], height, cm: width, short: metres(width) + ' × ' + metres(height) + ' м',
        description: `ширина ${width} см, высота ${height} см` };
    case 'closet':
      return { spans: [run], height: 240, cm: run, short: metres(run) + ' м',
        description: `длина ${run} см, высота 240 см` };
    default:
      return { spans: [length], height: 220, cm: length, short: metres(length) + ' м',
        description: `длина ${length} см, высота 220 см` };
  }
}

// Тарифы и названия берём прямо из видимого прайса.
function readPrices(rows) {
  const prices = { kitchen: {}, wardrobe: {}, closet: {}, additional: {} };
  for (const row of rows) {
    prices[row.parentElement.id][row.dataset.finish || row.dataset.extra] = {
      name: row.firstChild.textContent.trim(),
      pair: Array.from(row.querySelectorAll('data'), item => Number(item.value))
    };
  }
  return prices;
}

function quote(prices, type, sizes, finish, options) {
  const size = measure(type, sizes);
  const kitchen = type === 'straight' || type === 'corner';
  const rates = prices[kitchen ? 'kitchen' : type];
  const area = type === 'wardrobe';
  const length = size.cm / 100;
  const amount = area ? size.cm * size.height / 10000 : length;
  const extras = options.filter(key => kitchen || key !== 'counter');
  const extraPrices = {};
  for (const key of Object.keys(prices.additional)) {
    extraPrices[key] = prices.additional[key].pair.map(rate => rate * length);
  }
  const totals = {};
  for (const key of Object.keys(rates)) {
    totals[key] = rates[key].pair.map((rate, i) => {
      const base = area ? rate * size.cm * size.height / 10000 : rate * length;
      return extras.reduce((sum, extra) => sum + extraPrices[extra][i], base);
    });
  }
  const total = totals[finish];
  const range = `от ${money.format(total[0])} до ${money.format(total[1])} ₸`;
  const material = rates[finish].name;
  const title = type === 'closet' ? 'Фасады ящиков' : 'Материал фасадов';
  const chosen = extras.map(key => prices.additional[key].name.replace(/^./, c => c.toLowerCase())).join(', ');
  const selection = (type === 'straight' ? 'Кухня' : names[type]) + ' ' + size.short;
  const summary = [selection, material, chosen].filter(Boolean).join(' · ');
  const basis = (type === 'corner' ? 'За вычетом угла 60 см' : 'В расчёте') +
    ' · ' + units.format(amount) + (area ? ' м²' : ' м');
  const message = [
    'Здравствуйте! Хочу заказать замер.',
    `${names[type]}, ${size.description}.`,
    `${title} — ${material}.`,
    chosen ? 'Дополнения — ' + chosen + '.' : 'Без дополнений.',
    `По калькулятору примерно ${range}.`,
    'Когда можно сделать замер и уточнить цену?'
  ].join('\n');
  return { size, title, basis, totals, total, range, extraPrices, selection, summary, message };
}

function line(x1, y1, x2, y2, width = 1, color = '#60564b') {
  return `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${width}" vector-effect="non-scaling-stroke"/>`;
}
function panel(x, y, width, height, fill) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="#63574a" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
}
function handle(x, y, width) {
  return line(x + width * .3, y, x + width * .7, y, 1.8);
}
function light(options, x, y, width) {
  return options.includes('light') ? line(x + 1, y, x + width - 1, y, 3, '#e5a633') : '';
}
function kitchenFront(width, finish, options, tap) {
  const count = Math.round(width / 60);
  const section = width / count;
  let result = panel(2, 210, width - 4, 10, '#a49989');
  for (let i = 0; i < count; i++) {
    const x = i * section;
    result += panel(x, 0, section, 72, finish);
    result += handle(x, 65, section);
    if (i === count - 1 || (count > 3 && i === 0)) {
      for (const y of [134, 154, 182]) {
        result += panel(x, y, section, y === 134 ? 20 : 28, finish);
        result += handle(x, y + 6, section);
      }
    } else {
      result += panel(x, 134, section, 76, finish);
      result += handle(x, 141, section);
    }
  }
  // Фартук и смеситель между двумя рядами шкафов.
  const sink = section * (count > 2 ? 1.5 : .5);
  result += `<rect y="72.5" width="${width}" height="58" fill="#e6ded1"/>
    <path d="M0 73h${width}v9H0z" fill="#47351f" opacity=".09"/>
    ${tap ? `<path d="M${sink - 8} 130v-20a8 8 0 0 1 16 0v4" stroke="#584834" stroke-width="3" fill="none"/>` : ''}
    <rect y="130" width="${width}" height="4" fill="#554838"/>`;
  result += light(options, 0, 74, width);
  if (options.includes('counter')) result += panel(-1, 130, width + 2, 4, '#965634');
  return result;
}
function slidingDoors(width, height, finish, options) {
  const count = Math.max(2, Math.round(width / 85));
  const section = width / count;
  let result = panel(0, 0, width, height, '#b8aea0');
  for (let i = 0; i < count; i++) {
    const x = section * i;
    result += panel(x + 1, 5, section - 2, height - 12, finish);
    result += line(x + 4, 6, x + 4, height - 7, 1.5);
    result += line(x + section - 4, 6, x + section - 4, height - 7, 1.5);
  }
  return result + light(options, 0, 4, width);
}
function closetFront(width, finish, options) {
  const count = Math.max(2, Math.round(width / 75));
  const section = width / count;
  let result = panel(0, 0, width, 240, '#c7b8a6');
  for (let i = 0; i < count; i++) {
    const x = section * i;
    result += panel(x + 2, 2, section - 4, 232, '#eee5d8');
    result += panel(x + 2, 37, section - 4, 3, '#b7a58c');
    result += light(options, x + 2, 42, section - 4);
    if (i % 2 === 0) {
      result += line(x + 3, 52, x + section - 3, 52, 2);
      const cx = x + section / 2;
      result += `<path d="M${cx - 4} 54 a4 4 0 1 1 4 4 v5 l-19 10 h38 l-19 -10" stroke="#756655" fill="none" stroke-width="1.6"/>`;
      result += panel(x + 2, 192, section - 4, 3, '#b7a58c');
    } else {
      for (const y of [74, 108, 142]) result += panel(x + 2, y, section - 4, 3, '#b7a58c');
      for (const y of [150, 178, 206]) result += panel(x, y, section, 28, finish) + handle(x, y + 6, section);
    }
  }
  return result;
}

function person(x, ground, scale) {
  return `<g transform="translate(${x} ${ground - 175 * scale}) scale(${scale})" fill="#a59d90">
    <ellipse cx="26" cy="12" rx="9" ry="12"/>
    <path d="M21 19h10l1 7 12 6q4 2 5 12l3 43-3 12-5-1-1-12-4-31-1 32 4 41-2 40 6 4v3H31l-3-44-2-28-3 30-3 42H5v-3l7-5-2-40 4-40-1-32-4 31-1 12-5 1-3-12 3-43q1-10 5-12l12-6z"/>
  </g>`;
}

function diagram(type, size, finish, options, active, width, height) {
  const { spans, height: h } = size;
  const corner = type === 'corner';
  const gap = corner ? 24 : 0;
  const sum = spans.reduce((a, b) => a + b);
  const scale = Math.min((width - 64 - gap) / (sum + 52), (height - 49) / h);
  const base = (height + h * scale + 29) / 2;
  const top = base - h * scale;
  let x = (width - (sum + 52) * scale - gap) / 2 + 7;
  const pigment = { board: 'url(#oak)', film: '#99aa99', paint: '#b77b62' }[finish];
  const ink = '#8c4527';
  const muted = '#514737';
  const textSize = width > 520 ? 17 : 14;
  const tick = (x, y) => line(x - 3, y + 4, x + 3, y - 4, 1.2);
  const label = (x, y, content, selected, rotate = 0) =>
    `<text transform="translate(${x} ${y}) rotate(${rotate})" text-anchor="middle"
      font-size="${textSize}" font-weight="${selected ? 800 : 600}" fill="${selected ? ink : muted}">${content}</text>`;
  let svg = `<defs>
    <pattern id="oak" patternUnits="userSpaceOnUse" width="24" height="80">
      <rect width="24" height="80" fill="#dfb889"/>
      <path d="M2 0v80M9 0q-4 40 0 80M12 0v80M17 0q3 34 0 80M22 0v80" stroke="#986136" opacity=".32" fill="none" stroke-width=".8"/>
    </pattern>
    <pattern id="overlap" patternUnits="userSpaceOnUse" width="7" height="7">
      <path d="M0 7L7 0" stroke="#73523a" opacity=".55"/>
    </pattern>
  </defs>`;
  svg += line(x - 26, base, width - x + 34, base, 1, '#968875');
  svg += line(x - 11, top, x - 11, base) + tick(x - 11, top) + tick(x - 11, base);
  svg += label(x - 18, (top + base) / 2, h + ' см', active === 'height', -90);

  spans.forEach((span, index) => {
    const w = span * scale;
    const y = top - 10;
    const selected = active === axes[type][index][0];
    const title = (corner ? (index ? 'Б ' : 'А ') : '') + span + ' см';
    const center = Math.max(42, Math.min(width - 42, x + w / 2));
    svg += line(x, y, x + w, y, 1, selected ? ink : muted) + tick(x, y) + tick(x + w, y);
    svg += label(center, y - 7, title, selected);
    const front = type === 'wardrobe' ? slidingDoors(span, h, pigment, options)
      : type === 'closet' ? closetFront(span, pigment, options) : kitchenFront(span, pigment, options, index === 0);
    svg += `<g transform="translate(${x} ${top}) scale(${scale})">${front}</g>`;
    if (index === 1) {
      svg += `<rect x="${x}" y="${top}" width="${60 * scale}" height="${h * scale}" fill="url(#overlap)"/>`;
    }
    x += w + gap;
  });
  svg += person(x - gap + 12, base, scale);
  return svg;
}

function start() {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const prices = readPrices(all('#prices dd'));
  const calc = $('#calc');
  const scheme = $('#scheme');
  const number = $('#number');
  const slider = $('#slider');
  const axis = all('[name="axis"]');
  const finishes = all('[name="finish"]');
  const extras = all('.extras input');
  const bar = $('.bar');
  const sizes = initialSizes();
  let type, key, finish, options, result, announcement;

  function draw() {
    const { clientWidth: width, clientHeight: height } = scheme;
    if (!width || !height) return;
    scheme.setAttribute('viewBox', `0 0 ${width} ${height}`);
    scheme.innerHTML = diagram(type, result.size, finish, options, key, width, height);
    scheme.setAttribute('aria-label', `${names[type]}, ${result.size.description}. ` +
      (type === 'corner' ? 'Обе стены спереди. Штриховка обозначает общий угол 60 см. ' : '') +
      'Рост человека рядом — 175 см.');
  }

  function announce() {
    clearTimeout(announcement);
    announcement = setTimeout(() => {
      $('#spoken').textContent = result.summary + ', примерно ' + result.range;
    }, 550);
  }

  function updateBar() {
    bar.hidden = $('.estimate').getBoundingClientRect().bottom > 0 && !bar.contains(document.activeElement);
  }

  function render(typing = false) {
    const value = sizes[key];
    if (!typing) number.value = value;
    slider.value = value;
    slider.setAttribute('aria-valuetext', value + ' см');
    slider.style.setProperty('--fill', 100 * (value - slider.min) / (slider.max - slider.min) + '%');
    $('#minus').setAttribute('aria-disabled', String(value === Number(slider.min)));
    $('#plus').setAttribute('aria-disabled', String(value === Number(slider.max)));
    finish = $('[name="finish"]:checked').value;
    options = extras.filter(input => input.checked && !input.disabled).map(input => input.name);
    result = quote(prices, type, sizes, finish, options);
    $('#basis').textContent = result.basis;
    $('#total').textContent = 'примерно ' + result.range;
    $('#total').classList.toggle('wide', result.total[1] >= 1000000);
    $('#finish-title').textContent = result.title;
    for (const input of finishes) {
      input.parentElement.querySelector('strong').textContent = format(result.totals[input.value]);
    }
    for (const input of extras) {
      input.parentElement.querySelector('strong').textContent = '+' + format(result.extraPrices[input.name]);
    }
    $('#selection').textContent = result.selection;
    $('#sum').textContent = format(result.total);
    $('#chosen').textContent = result.summary;
    $('#message').textContent = result.message;
    $('#send').href = 'https://wa.me/77000000000?text=' + encodeURIComponent(result.message);
    draw();
  }

  function configure(resetAxis) {
    const product = $('[name="product"]:checked').value;
    const kitchen = product === 'kitchen';
    type = kitchen ? $('[name="layout"]:checked').value : product;
    $('#shape').hidden = !kitchen;
    $('#construction').hidden = kitchen;
    $('#construction').textContent = type === 'closet' ? 'Открытые полки' : 'Раздвижные двери';
    $('#view').textContent = type === 'corner' ? 'Две стены · вид спереди' : 'Вид спереди';
    const counter = $('[name="counter"]');
    counter.disabled = counter.parentElement.hidden = !kitchen;
    const list = axes[type];
    $('#axis').hidden = list.length === 1;
    $('#single').hidden = list.length !== 1;
    $('#single').textContent = list[0][1];
    if (resetAxis) axis[0].checked = true;
    list.forEach((item, i) => { axis[i].nextElementSibling.textContent = item[1]; });
    const selected = list[axis[1].checked ? 1 : 0];
    key = selected[0];
    const title = selected[1];
    const [min, max] = dimensions[key];
    slider.min = min;
    slider.max = max;
    $('#limits').textContent = `От ${min} до ${max} см, шаг 1 см`;
    for (const input of [slider, number]) input.setAttribute('aria-label', title + ', см');
    $('#minus').setAttribute('aria-label', title + ', уменьшить на 1 см');
    $('#plus').setAttribute('aria-label', title + ', увеличить на 1 см');
    render();
    updateBar();
  }

  function change(raw, typing = false) {
    const next = readSize(key, raw, sizes[key], !typing);
    if (next !== sizes[key]) {
      sizes[key] = next;
      render(typing);
    } else if (!typing) number.value = next;
  }

  calc.addEventListener('change', event => {
    const input = event.target;
    if (input === number) return;
    if (input.name === 'product' || input.name === 'layout') configure(true);
    else if (input.name === 'axis') configure(false);
    else if (input !== slider) render();
    announce();
  });
  slider.addEventListener('input', () => {
    clearTimeout(announcement);
    change(slider.value);
  });
  number.addEventListener('input', () => change(number.value, true));
  number.addEventListener('blur', () => {
    change(number.value);
    announce();
  });
  number.addEventListener('keydown', event => {
    if (event.key === 'Enter') number.blur();
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      change(String(sizes[key] + (event.key === 'ArrowUp' ? 1 : -1)));
      announce();
    }
  });
  for (const [id, step] of [['#minus', -1], ['#plus', 1]]) {
    $(id).addEventListener('click', () => {
      change(String(sizes[key] + step));
      announce();
    });
  }

  for (const link of all('[data-preset]')) {
    link.href = '#calc';
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      Object.assign(sizes, initialSizes());
      $(`[name="product"][value="${link.dataset.preset}"]`).checked = true;
      $('[value="straight"]').checked = true;
      $('[value="film"]').checked = true;
      for (const input of extras) input.checked = false;
      configure(true);
      announce();
    });
  }
  calc.hidden = $('#request').hidden = $('#preset-hint').hidden = false;
  configure(true);
  window.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('resize', updateBar);
  bar.addEventListener('focusout', () => requestAnimationFrame(updateBar));
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(scheme);
  else window.addEventListener('resize', draw);
}

if (typeof document !== 'undefined') start();
if (typeof module !== 'undefined') {
  module.exports = { dimensions, initialSizes, readSize, measure, readPrices, quote, diagram, format, start };
}
