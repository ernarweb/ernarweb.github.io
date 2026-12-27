'use strict';

const $ = selector => document.querySelector(selector);
const header = $('.header');
const menu = $('.menu');

function toggleMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => toggleMenu(!header.classList.contains('open')));
header.addEventListener('click', event => {
  if (event.target.closest('a')) toggleMenu(false);
});
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
menu.hidden = false;
header.classList.add('interactive');

const form = $('#builder');
const fields = form.elements;
const scheme = $('#scheme');
const dimensions = $('#dimensions');
const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const unit = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 });
const defaults = { length: 300, side: 180, width: 200, height: 240, run: 240 };
const sizes = { ...defaults };
const names = { straight: 'Прямая кухня', corner: 'Угловая кухня', wardrobe: 'Шкаф-купе', closet: 'Гардеробная' };
const extras = [...form.querySelectorAll('.extras input')];

// При смене изделия запоминаем введённые размеры каждого варианта.
function model() {
  return fields.product.value === 'kitchen' ? fields.layout.value : fields.product.value;
}

function addDimension(key, title, min, max) {
  const box = document.createElement('div');
  box.className = 'dimension';
  box.innerHTML = `
    <div class="measure">
      <label for="${key}-number">${title}, см</label>
      <div class="stepper">
        <button type="button" aria-label="${title}, уменьшить на 1 см">−</button>
        <input type="number" id="${key}-number" inputmode="numeric" min="${min}" max="${max}"
               step="1" value="${sizes[key]}" aria-describedby="${key}-limits" required>
        <button type="button" aria-label="${title}, увеличить на 1 см">+</button>
      </div>
    </div>
    <input type="range" aria-label="${title}, см" min="${min}" max="${max}" step="1" value="${sizes[key]}">
    <div class="limits" id="${key}-limits"><span>${min} см</span><span>${max} см</span></div>`;

  const [number, slider] = box.querySelectorAll('input');
  const [minus, plus] = box.querySelectorAll('button');
  const sync = value => {
    sizes[key] = Math.max(min, Math.min(max, Math.round(value)));
    number.value = slider.value = sizes[key];
    minus.disabled = sizes[key] === min;
    plus.disabled = sizes[key] === max;
  };
  function change(value) {
    const previous = sizes[key];
    sync(value);
    if (sizes[key] !== previous) update();
  }
  slider.addEventListener('input', () => change(slider.valueAsNumber));
  minus.addEventListener('click', () => change(sizes[key] - 1));
  plus.addEventListener('click', () => change(sizes[key] + 1));
  number.addEventListener('input', () => {
    // Не заменяем первую цифру на минимум, пока посетитель вводит число.
    if (number.validity.valid) change(number.valueAsNumber);
  });
  number.addEventListener('blur', () => change(number.value === '' ? sizes[key] : number.valueAsNumber));
  number.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      number.blur();
    }
  });
  sync(sizes[key]);
  dimensions.append(box);
}

function configure() {
  const type = model();
  const kitchen = fields.product.value === 'kitchen';
  $('#shape').hidden = !kitchen;
  fields.counter.disabled = !kitchen;
  fields.counter.parentElement.hidden = !kitchen;
  $('#finish-title').textContent = type === 'closet' ? 'Фасады ящиков' : 'Материал фасадов';
  dimensions.replaceChildren();
  if (kitchen) {
    addDimension('length', type === 'corner' ? 'Сторона А' : 'Длина', 120, 600);
    if (type === 'corner') {
      addDimension('side', 'Сторона Б', 120, 500);
      dimensions.insertAdjacentHTML('beforeend', '<p class="note">Из суммы сторон вычтем 60 см, чтобы не считать угол дважды.</p>');
    }
  } else if (type === 'wardrobe') {
    addDimension('width', 'Ширина', 100, 500);
    addDimension('height', 'Высота', 180, 300);
  } else {
    addDimension('run', 'Длина', 100, 600);
  }
  update();
}

function measurements() {
  const { length, side, width, height, run } = sizes;
  switch (model()) {
    case 'corner':
      return { spans: [length, side], height: 220, cm: length + side - 60,
        description: `сторона А — ${length} см, сторона Б — ${side} см, высота 220 см` };
    case 'wardrobe':
      return { spans: [width], height, cm: width, description: `ширина ${width} см, высота ${height} см` };
    case 'closet':
      return { spans: [run], height: 240, cm: run, description: `длина ${run} см, высота 240 см` };
    default:
      return { spans: [length], height: 220, cm: length, description: `длина ${length} см, высота 220 см` };
  }
}

// Обе границы ставки берём из видимого прайса. Дополнения всегда идут за погонный метр.
function rates(selector) {
  return [...document.querySelectorAll(selector + ' data')].map(el => Number(el.textContent.replace(/\s/g, '')));
}

function priceRange([low, high]) {
  return `от ${money.format(low)} до ${money.format(high)} ₸`;
}

function update() {
  const product = fields.product.value;
  const finish = fields.finish.value;
  const label = names[model()];
  const size = measurements();
  const metres = size.cm / 100;
  const area = product === 'wardrobe';
  const amount = area ? size.cm * size.height / 10000 : metres;
  const base = rates(`#${product} [data-finish="${finish}"]`);
  const chosen = extras.filter(input => !input.disabled && input.checked);
  const total = base.map(rate => area ? rate * size.cm * size.height / 10000 : rate * metres);
  for (const option of chosen) {
    const extra = rates(`[data-extra="${option.name}"]`);
    total.forEach((sum, i) => { total[i] = sum + extra[i] * metres; });
  }

  $('#model').textContent = label;
  $('#rate').textContent = `${priceRange(base)} за ${area ? 'м² фасада' : 'погонный метр'}. В расчёте ${unit.format(amount)} ${area ? 'м²' : 'м'}.`;
  $('#total').innerHTML = `<span>примерно </span>${priceRange(total)}`;
  const material = form.querySelector('[name="finish"]:checked + span').textContent;
  const message = [
    'Здравствуйте! Интересует мебель на заказ в «Верстаке».',
    `${label}, ${size.description}.`,
    `${$('#finish-title').textContent} — ${material}.`,
    chosen.length ? 'Дополнения — ' + chosen.map(input => input.value[0].toLowerCase() + input.value.slice(1)).join(', ') + '.' : 'Без дополнительных опций.',
    `По калькулятору примерно ${priceRange(total)}.`,
    'Когда можно сделать замер и уточнить цену?',
    'Могу приложить фото стены или план комнаты.'
  ].join('\n');
  $('#send').href = 'https://wa.me/77000000000?text=' + encodeURIComponent(message);
  draw();
}

// Размеры внутри групп чертежа заданы в сантиметрах, надписи — в экранных пикселях.
function line(x1, y1, x2, y2, width = 1, color = '#60564b') {
  return `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${width}" vector-effect="non-scaling-stroke"/>`;
}
function panel(x, y, width, height, fill) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="#63574a" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
}
function handle(x, y, width) {
  return line(x + width * .3, y, x + width * .7, y, 1.8);
}
function light(x, y, width) {
  return fields.light.checked ? line(x + 1, y, x + width - 1, y, 3, '#e5a633') : '';
}
function kitchenFront(width, finish) {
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
  result += light(0, 74, width);
  if (fields.counter.checked) result += panel(-1, 130, width + 2, 4, '#82715d');
  return result;
}
function slidingDoors(width, height, finish) {
  const count = Math.max(2, Math.round(width / 85));
  const section = width / count;
  let result = panel(0, 0, width, height, '#b8aea0');
  for (let i = 0; i < count; i++) {
    const x = section * i;
    result += panel(x + 1, 5, section - 2, height - 12, finish);
    result += line(x + 4, 6, x + 4, height - 7, 1.5);
    result += line(x + section - 4, 6, x + section - 4, height - 7, 1.5);
  }
  return result + light(0, 4, width);
}
function closetFront(width, finish) {
  const count = Math.max(2, Math.round(width / 75));
  const section = width / count;
  let result = panel(0, 0, width, 240, '#c7b8a6');
  for (let i = 0; i < count; i++) {
    const x = section * i;
    result += panel(x + 2, 2, section - 4, 232, '#eee5d8');
    result += panel(x + 2, 37, section - 4, 3, '#b7a58c');
    result += light(x + 2, 42, section - 4);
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
  return `<g transform="translate(${x} ${ground - 175 * scale}) scale(${scale})" fill="#a9a69d">
    <ellipse cx="26" cy="12" rx="9" ry="12"/>
    <path d="M21 19h10l1 7 12 6q4 2 5 12l3 43-3 12-5-1-1-12-4-31-1 32 4 41-2 40 6 4v3H31l-3-44-2-28-3 30-3 42H5v-3l7-5-2-40 4-40-1-32-4 31-1 12-5 1-3-12 3-43q1-10 5-12l12-6z"/>
  </g>`;
}
function dimension(x, y, length, text, vertical = false, offset = 0) {
  const stroke = '#807a70';
  return `<g transform="translate(${x} ${y}) rotate(${vertical ? -90 : 0})">
    ${line(0, 0, length, 0, 1, stroke)}
    ${line(0, -5, 0, 6, 1, stroke)}${line(length, -5, length, 6, 1, stroke)}
    ${line(-3, 3, 3, -3, 1, stroke)}${line(length - 3, 3, length + 3, -3, 1, stroke)}
    <text x="${length / 2 + offset}" y="-8" text-anchor="middle">${text}</text>
  </g>`;
}

function draw() {
  const width = scheme.clientWidth;
  const height = scheme.clientHeight;
  if (!width || !height) return;
  const { spans, height: h, description } = measurements();
  const corner = spans.length === 2;
  const gap = corner ? 14 : 0;
  const length = spans.reduce((a, b) => a + b, 0);
  const scale = Math.min((width - 60 - gap) / (length + 52), (height - 45) / h);
  const base = (height + h * scale + 28) / 2;
  const top = base - h * scale;
  let x = (width - (length + 52) * scale - gap + 18) / 2;
  const finish = { board: 'url(#oak)', film: '#c2c6b3', paint: '#fffdf7' }[fields.finish.value];
  const front = fields.product.value === 'kitchen' ? kitchenFront : fields.product.value === 'closet' ? closetFront : (w, f) => slidingDoors(w, h, f);

  let svg = `<defs><pattern id="oak" patternUnits="userSpaceOnUse" width="20" height="50">
    <rect width="20" height="50" fill="#ddc4a4"/>
    <path d="M2 0v50M9 0q-2 25 0 50M12 0v50M17 0v50" stroke="#b18b5d" opacity=".33" fill="none" stroke-width=".7"/>
  </pattern></defs>`;
  svg += line(x - 9, base, width - x + 36, base, 1, '#999184');
  svg += dimension(x - 12, base, h * scale, h + ' см', true);
  spans.forEach((span, i) => {
    const label = corner ? (i ? 'Б ' : 'А ') + span : span + ' см';
    const center = x + span * scale / 2;
    // Выноски коротких сторон остаются читаемыми и при сильно разных длинах.
    const offset = corner ? Math.max(0, 28 - span * scale / 2) : 0;
    const shift = i ? offset : -offset;
    const start = Math.max(30 - center, Math.min(width - 30 - center, shift));
    svg += dimension(x, top - 12, span * scale, label, false, start);
    svg += `<g transform="translate(${x} ${top}) scale(${scale})">${front(span, finish)}</g>`;
    x += span * scale + gap;
  });
  svg += person(x + 18 - gap, base, scale);
  scheme.setAttribute('viewBox', `0 0 ${width} ${height}`);
  scheme.setAttribute('aria-label', `${names[model()]}, вид спереди, ${description}. Для масштаба рядом человек ростом 175 см.`);
  scheme.innerHTML = svg;
}

form.addEventListener('submit', event => event.preventDefault());
// Когда Tab переводит фокус за закреплённую схему или итог, возвращаем поле в видимую часть.
form.addEventListener('focusin', event => {
  const field = event.target;
  if (!matchMedia('(max-width: 899px)').matches || !field.matches('input,button')) return;
  requestAnimationFrame(() => {
    if (document.activeElement !== field || !field.matches(':focus-visible')) return;
    const rect = field.getBoundingClientRect();
    const drawing = $('.drawing').getBoundingClientRect();
    const top = drawing.top <= 0 && field.closest('.settings') ? drawing.bottom : 0;
    const bottom = $('.estimate').getBoundingClientRect().top;
    if (rect.top < top || rect.bottom > bottom) {
      field.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  });
});
form.addEventListener('change', event => {
  const name = event.target.name;
  if (name === 'product' || name === 'layout') configure();
  else if (name) update();
});
document.querySelectorAll('[data-preset]').forEach(link => {
  link.addEventListener('click', () => {
    form.reset();
    Object.assign(sizes, defaults);
    fields.product.value = link.dataset.preset;
    fields.finish.value = link.dataset.material;
    configure();
  });
});

configure();
form.hidden = false;
draw();
$('#fallback').hidden = true;
if ('ResizeObserver' in window) new ResizeObserver(draw).observe(scheme);
else window.addEventListener('resize', draw);
