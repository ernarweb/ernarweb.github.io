'use strict';

const products = {
  sash:       { name: 'Рулонные на створку',    rate: [5500, 7000],   min: 1,   limits: [30, 160, 30, 200] },
  roll:       { name: 'Рулонные на всё окно',   rate: [7000, 9000],   min: 1,   limits: [40, 300, 30, 350] },
  day:        { name: '«День-ночь»',             rate: [8000, 11000],  min: 1,   limits: [50, 300, 50, 320] },
  horizontal: { name: 'Горизонтальные жалюзи', rate: [6500, 8500],   min: 1,   limits: [25, 250, 30, 300] },
  vertical:   { name: 'Вертикальные жалюзи',   rate: [5000, 7000],   min: 1.5, limits: [20, 600, 40, 500] },
  roman:      { name: 'Римские',                rate: [15000, 20000], min: 1,   limits: [30, 300, 30, 350] },
  drape:      { name: 'Портьеры' }
};
const rates = {
  blackout: [1500, 2000], install: [3500, 5000], fabric: [4000, 7000],
  sew: [1000, 1500], rod: [3000, 5000], tulle: [1500, 3500], hang: [6000, 8000]
};
const maxWindows = 8;
const initial = () => ({
  type: 'sash', width: '150', height: '140', drop: '250', count: 2, mount: 'inside',
  fold: 2, blackout: false, tulle: false, install: true, shade: 36
});
const canBlackout = type => ['sash', 'roll', 'roman'].includes(type);
const attachment = w => w.type === 'sash' ? 'на створку' : w.type === 'drape' ? 'на карниз'
  : w.mount === 'wall' ? 'на стену' : 'в проём';
const decimal = n => String(Math.round(n * 100) / 100).replace('.', ',');
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const range = pair => pair.map(money).join('–') + ' ₸';
const amount = pair => 'от ' + money(pair[0]) + ' до ' + money(pair[1]) + ' ₸';
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function readSize(raw) {
  const s = String(raw).trim();
  return /^\d{1,3}([.,]\d)?$/.test(s) ? Number(s.replace(',', '.')) : NaN;
}

function measure(w, width, height) {
  const sash = w.type === 'sash';
  const wall = w.mount === 'wall';
  const count = sash ? w.count : 1;
  // Миллиметры до деления на створки. Дробную ширину не округляем до расчёта площади.
  const span = Math.round(width * 10) + (sash ? 0 : wall ? 100 : -10);
  const rise = Math.round(height * 10) + (!sash && wall ? 100 : 0);
  const x = span / (10 * count), y = rise / 10;
  const { min, limits: [a, b, c, d] } = products[w.type];
  const area = Math.max(min, Math.round(span * rise / (10000 * count)) / 100);
  const why = [];
  if (x < a || x > b) why.push('Ширина ' + decimal(x) + ' см, нужна ' + a + '–' + b + ' см');
  if (y < c || y > d) why.push('Высота ' + decimal(y) + ' см, нужна ' + c + '–' + d + ' см');
  return { x, y, count, area, error: why.join('. ') };
}

function quote(w) {
  const curtain = w.type === 'drape';
  const width = readSize(w.width), height = readSize(curtain ? w.drop : w.height);
  const badWidth = !(width >= 40 && width <= 300);
  const badHeight = curtain ? !(height >= 200 && height <= 260) : !(height >= 40 && height <= 300);
  if (badWidth || badHeight) {
    const error = badWidth ? 'Укажите ширину от 40 до 300 см.' : !curtain ? 'Укажите высоту от 40 до 300 см.'
      : height > 260 ? 'Ткань шириной 280 см не подходит. Рассчитаем на замере.' : 'От карниза до пола нужно 200–260 см.';
    return { error, badWidth, badHeight };
  }
  if (!Object.prototype.hasOwnProperty.call(products, w.type) || ![1, 2, 3].includes(w.count)
    || !['inside', 'wall'].includes(w.mount) || ![1.5, 2, 2.5].includes(w.fold)) {
    return { error: 'Проверьте параметры окна.' };
  }
  const q = { width, height };
  const raw = [0, 0];
  function add(pair, units) {
    pair.forEach((rate, i) => { raw[i] += rate * units; });
  }
  if (curtain) {
    const rodMM = Math.round(width * 10) + 600;
    q.rod = rodMM / 1000;
    q.length = Math.ceil((rodMM * w.fold + 200) / 100) / 10;
    add(rates.fabric, q.length);
    add(rates.sew, q.length);
    add(rates.rod, q.rod);
    if (w.tulle) {
      add(rates.tulle, q.length);
      add(rates.sew, q.length);
    }
    if (w.install) add(rates.hang, 1);
  } else {
    Object.assign(q, measure(w, width, height));
    if (q.error && w.type === 'sash') {
      // Створка не подошла: те же рулонные, но одним полотном на всё окно.
      const mount = ['inside', 'wall'].find(m => !measure({ ...w, type: 'roll', mount: m }, width, height).error);
      q.alternative = { type: 'roll', mount };
      q.offer = products.roll.name;
      return q;
    }
    if (q.error) {
      const other = w.mount === 'inside' ? 'wall' : 'inside';
      const fits = !measure({ ...w, mount: other }, width, height).error;
      q.alternative = fits ? { mount: other } : { type: 'vertical' };
      q.offer = fits ? (other === 'wall' ? 'На стену' : 'В проём') : 'Вертикальные жалюзи';
      return q;
    }
    add(products[w.type].rate, q.area * q.count);
    if (canBlackout(w.type) && w.blackout) add(rates.blackout, q.area * q.count);
    if (w.install) add(rates.install, q.count);
  }
  // Сначала до сотых тенге, чтобы погрешность двоичной дроби не меняла округление на границе 50 ₸.
  q.raw = raw.map(n => Math.round(n * 100) / 100);
  q.price = q.raw.map(n => Math.round(n / 100) * 100);
  return q;
}

function description(w, q) {
  if (w.type === 'drape') return 'Проём ' + decimal(q.width) + ' см в ширину, от карниза до пола ' +
    decimal(q.height) + ' см, на карниз ' + decimal(q.rod) + ' м, сборка ' + decimal(w.fold) +
    ', ткань ' + decimal(q.length) + ' м, ' + (w.tulle ? 'с тюлем' : 'без тюля') +
    (w.install ? ', с установкой карниза' : ', без установки карниза');
  const extra = canBlackout(w.type) ? (w.blackout ? ', блэкаут' : ', без блэкаута') : '';
  return 'Проём ' + decimal(q.width) + ' × ' + decimal(q.height) + ' см, ' + (w.type === 'sash' ? 'створок ' + w.count + ', ' : '') + attachment(w) + ', ' + q.count + ' шт. по ' + decimal(q.x) + ' × ' + decimal(q.y) + ' см' +
    extra + (w.install ? ', с установкой' : ', без установки');
}

function order(windows) {
  if (!windows.length || windows.length > maxWindows) throw new RangeError('Нужно от 1 до 8 окон');
  const items = windows.map(quote);
  if (items.some(q => q.error)) return { items, message: '' };
  const total = [0, 1].map(i => items.reduce((sum, q) => sum + q.price[i], 0));
  const rows = items.map((q, i) => 'Окно ' + (i + 1) + '. ' + products[windows[i].type].name +
    '. ' + description(windows[i], q) + '. Примерно ' + range(q.price) + '.');
  const message = ['Здравствуйте. Хочу уточнить стоимость по моим размерам.', ...rows,
    'Всего примерно ' + range(total) + '.', 'Подскажите, когда можно договориться о замере? Могу приложить фото окна.'].join('\n\n');
  return { items, total, message, href: 'https://wa.me/77000000000?text=' + encodeURIComponent(message) };
}

// Координаты рисунка заданы в единой системе 520 × 406.
const rect = (x, y, w, h, fill, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d, fill, attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const line = (d, color, size = 2, attrs = '') =>
  path(d, 'none', `stroke="${color}" stroke-width="${size}" ${attrs}`);
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const ink = '#102439', cream = '#fffbe6';
const pattern = `<defs>
  <pattern id="weave" width="32" height="28" patternUnits="userSpaceOnUse">
    <rect width="32" height="28" fill="#0057bc"/>
    <path fill="#1677d9" d="M0 0Q14 1 16 14Q2 13 0 0M32 0Q18 1 16 14Q30 13 32 0M0 28Q2 15 16 14Q14 27 0 28M32 28Q30 15 16 14Q18 27 32 28"/>
  </pattern>
  <pattern id="cord" width="4" height="5" patternUnits="userSpaceOnUse">
    <circle cx="2" cy="2" r="1.65" fill="#193449"/>
  </pattern>
  <pattern id="sheer" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="white" opacity=".2"/></pattern>
  <pattern id="voile" width="11" height="8" patternUnits="userSpaceOnUse">
    <rect width="11" height="8" fill="#fffde5" opacity=".58"/>
    <rect width="3" height="8" fill="white" opacity=".62"/>
  </pattern>
</defs>`;

function street(x, y, width, height) {
  return `<g transform="translate(${x} ${y}) scale(${width / 300} ${height / 260})">
    <rect width="300" height="260" fill="#69cefa"/>
    <path fill="#a1e8ff" d="M0 158Q130 131 300 145V260H0Z"/>
    <circle cx="231" cy="123" r="29" fill="#fff595"/>
    <path fill="#fffef0" d="M0 120h118q-7-12-24-10a24 24 0 0 0-40-6q-31-41-54-7Zm170 41h130v-39q-26-2-34 21-22-10-33 7-16-6-29 5z"/>
    <path d="M105 146q7-3 12 3 3-9 11-9m-48 17q5-3 9 1 2-6 7-7m26-21q5-1 8 3 3-6 7-6" stroke="#135483" fill="none" stroke-width="2" stroke-linecap="round"/>
    <path fill="#63abc7" d="M0 208v-41h32v18h10v-8h17v18h44v-9h19v-24h21v31h27v-21h18v-7h5v22h32v-14h14v12h19v-22h35v-8h7v105H0Z"/>
    <path fill="#156790" d="M0 205q15-33 38-11 15-24 37 0 22-22 34 9 20-4 23 12 23-35 47-15 22-27 46 2 39-31 75-11v69H0z"/>
    <path fill="#fff5cd" d="M168 260v-51l29-23h40v74Z"/>
    <path fill="#ef6960" d="m161 211 31-27h46l23 27h-43l-23-20-22 20zM224 190v-14h8v14z"/>
    <path fill="#f0b995" d="M218 211h38v49h-38z"/>
    <path fill="#256095" d="M188 213h11v13h-11zm40 5h7v12h-7zm14 0h7v12h-7z"/>
    <path fill="#00888a" d="M0 223q11-36 38-17 26-22 47 11 11-12 24 2 23-26 48 1 25-9 29 17 16-18 39 0 1-26 32-20 5-41 43-30v73H0z"/>
    <path fill="#005574" d="M0 230q23-17 43 4 28-8 45 14 21-21 52-4 21-14 39 9 32-23 58-4 23-35 63-19v30H0z"/>
  </g>`;
}

const plant = `<g>
  <ellipse cx="57" cy="372" rx="58" ry="7" fill="#152633" opacity=".22"/>
  <path d="M67 324Q47 252 61 196M62 320Q55 272 17 248M64 313Q68 260 99 228M62 296Q42 233 24 219M68 329Q79 299 96 288" fill="none" stroke="#103349" stroke-width="4"/>
  <path fill="#003b59" d="M60 227Q34 198 72 161Q94 204 60 227M55 260Q8 253 10 201Q54 210 55 260M66 305Q5 305 1 251Q46 251 66 305M72 321Q76 278 126 278Q118 324 72 321"/>
  <path fill="#007978" d="M60 227Q51 197 72 161Q94 204 60 227M10 201Q54 210 55 260ZM66 305Q5 305 1 251ZM72 321Q76 278 126 278ZM68 269Q66 212 119 208Q115 256 68 269"/>
  <path fill="#003b59" d="M68 269 119 208Q115 256 68 269"/>
  <path fill="#ef4954" d="M29 317h77l-9 51q-26 10-58 0z"/>
  <path fill="#ff8181" d="M76 317h30l-9 51q-9 3-21 4z"/>
  <path d="M41 330h61m-58 10h56m-53 10h51" stroke="#b82043" opacity=".64" stroke-width="3"/>
  <rect x="25" y="310" width="85" height="13" rx="4" fill="#fa5c59"/>
</g>`;

function geometry(w) {
  const width = clamp(readSize(w.width) || 150, 40, 300);
  const curtain = w.type === 'drape';
  const height = clamp(readSize(curtain ? w.drop : w.height) || (curtain ? 250 : 140), curtain ? 200 : 40, curtain ? 260 : 300);
  const scale = Math.min(332 / width, (curtain ? 305 : 242) / height);
  const span = width * scale, rise = height * scale;
  const x = 260 - span / 2, y = curtain ? 354 - rise : 175 - rise / 2;
  return { width, height, x, y, span, rise, curtain };
}

function sunlight(w, g, closed) {
  const { x, span } = g;
  const vertical = w.type === 'vertical', horizontal = w.type === 'horizontal';
  const gap = 1 - closed;
  // Проекция света на стену и пол с разрывами от рамы и ламелей.
  const edge = 345 + gap * 93;
  const shift = (y) => (y - 345) * 1.33;
  const ray = (a, b, top, bottom) => path(`M${a-shift(top)} ${top}H${b-shift(top)}L${b-shift(bottom)} ${bottom}H${a-shift(bottom)}Z`, '#fff8b4');
  let light = '';
  if (horizontal || w.type === 'day') {
    const n = horizontal ? 9 : 6;
    light = repeat(n, i => ray(x, x + span, 345 + i * 72/n, 345 + (i + gap) * 72/n));
  } else if (vertical) {
    light = repeat(14, i => ray(x + span * i/14, x + span * (i + gap)/14, 345, 425));
  } else if (g.curtain) {
    light = ray(x + span * closed/2, x + span * (1 - closed/2), 345, 425);
  } else {
    light = repeat(w.count, i => ray(x + i * span/w.count + 2, x + (i + 1) * span/w.count - 2, 345, edge));
  }
  return `<g opacity="${Math.min(1, gap * 5)}">${light}</g>`;
}

function covering(w, g, t) {
  const { x, y, span, rise } = g;
  const blue = w.blackout && canBlackout(w.type) ? '#07377a' : 'url(#weave)';
  const top = y - 4, length = 9 + (rise - 6) * t, bottom = top + length;
  const wall = w.type !== 'sash' && w.mount === 'wall';
  const left = x - (wall ? 10 : 0), full = span + (wall ? 20 : 0);
  const head = rect(left - 3, top - 4, full + 6, 11, '#07316d', 3) + rect(left, top - 3, full, 4, '#679be3', 2);
  const cord = cx => rect(cx, top + 5, 4, rise * .7, 'url(#cord)') + rect(cx - 1, top + rise*.7, 6, 13, ink, 3);
  let cloth = '', handleX = 260, handleY = bottom, direction = 'y';
  if (g.curtain) {
    const extra = Math.min(40, span * 30/g.width);
    const side = x - extra, reach = extra + span * t/2;
    cloth = rect(side - 6, y - 5, span + 2 * extra + 12, 6, ink, 3);
    if (w.tulle) cloth += rect(side, y + 1, span + 2 * extra, rise, 'url(#voile)');
    const folds = w.fold * 4;
    const panel = repeat(folds, i => {
      const l = i * reach/folds, r = (i+1) * reach/folds, h = rise - 4;
      return path(`M${l} 0H${r}V${h}q${(l-r)/2} 7 ${l-r} 0Z`, '#0056b6') +
        path(`M${l} 0Q${r} ${h/3} ${l + (r-l)*.38} ${h+2}L${l} ${h}Z`, '#043579') +
        line(`M${r-1} 0v${h}`, '#2983e0', 2);
    });
    cloth += `<g transform="translate(${side} ${y})">${panel}</g><g transform="translate(${520-side} ${y}) scale(-1 1)">${panel}</g>`;
    handleX = side + reach;
    handleY = y + rise * .52;
    direction = 'x';
  } else if (w.type === 'horizontal' || w.type === 'vertical') {
    const vertical = w.type === 'vertical';
    const across = vertical ? full : rise;
    const n = Math.max(3, Math.round(across / (vertical ? 21 : 13)));
    const pitch = across/n, thickness = pitch * (.09 + .92 * Math.sin(t * Math.PI/2));
    cloth = repeat(n, i => {
      const a = i * pitch;
      return vertical
        ? rect(left + a, y, thickness, rise, '#0063c4') + rect(left + a, y, thickness * .26, rise, '#073f8c')
        : rect(left, y + a, full, thickness, '#0863bb') + rect(left, y + a, full, Math.min(2, thickness), '#69aff2');
    });
    if (!vertical) cloth += line(`M${left+full*.16} ${y}v${rise}M${left+full*.84} ${y}v${rise}`, '#163765', 1.5);
    cloth += head;
    if (vertical) {
      direction = 'x';
      handleX = left + t * full;
      handleY = y + rise * .56;
    }
  } else if (w.type === 'day') {
    const striped = offset => repeat(Math.ceil(rise/32)+1, i => rect(left, y + i*32 - offset, full, 16, blue));
    cloth = `<clipPath id="bands">${rect(left, y, full, rise, 'white')}</clipPath><g clip-path="url(#bands)">` +
      rect(left, y, full, rise, 'url(#sheer)') + striped(16*t) + striped(0) + '</g>' + head + cord(left + full - 9);
  } else if (w.type === 'roman') {
    // Сверху полотно ровное, поднятая часть лежит стопкой складок у нижнего края.
    const n = 6, layers = 1 + Math.ceil((1-t) * (n-1)), fold = 7;
    const flat = Math.max(0, length - layers * fold);
    cloth = rect(left, top, full, length, blue) +
      repeat(n, i => (i+1) * rise/n < flat - 4 ? line(`M${left} ${top + (i+1) * rise/n}h${full}`, '#0a4494', 2.5) : '') +
      repeat(layers, i => {
        const base = top + flat + i * Math.min(fold, length/layers);
        return path(`M${left} ${base}h${full}v6q${-full/2} 3 ${-full} 0z`, w.blackout ? (i % 2 ? '#062f69' : '#083d87') : i % 2 ? '#0a55b4' : '#0b61c8') +
          line(`M${left} ${base+6}q${full/2} 3 ${full} 0`, '#07316d', 2);
      }) + head + cord(left + full - 9);
  } else {
    const n = w.type === 'sash' ? w.count : 1;
    cloth = repeat(n, i => {
      const a = left + i * full/n, b = full/n;
      return rect(a + 2, top, b - 4, length, blue) +
        rect(a + 1, bottom - 3, b - 2, 7, '#063977', 2) +
        rect(a + 1, bottom - 3, b - 2, 2, '#80b8ff') +
        rect(a + 1, top - 5, b - 2, 12, '#073c88', 4) +
        rect(a + 3, top - 4, b - 6, 4, '#3587ed', 2) +
        // Цепочка со стороны петель, чтобы не мешала ручке.
        cord(n > 1 && i === 0 ? a + 5 : a + b - 9);
    });
  }
  return cloth + `<g transform="translate(${handleX} ${handleY}) rotate(${direction === 'x' ? 90 : 0})">
    <circle r="22" fill="${ink}" stroke="${cream}" stroke-width="3"/>
    <path d="m-7-4 7-7 7 7M-7 4l7 7 7-7" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

const gloom = w => Math.pow(w.shade / 100, 2) * (w.blackout && canBlackout(w.type) ? .5 : .29);

function dimensions(g, w, guide) {
  const { x, y, span, rise, width, height } = g;
  const right = x + span;
  // В тёмной комнате под цифрами проступает светлая плашка, а стрелки светлеют.
  const plate = clamp(gloom(w) * 8 - .4, 0, 1), arrow = gloom(w) > .3 ? cream : ink;
  const axis = (cx, cy, length, n, rotate) => {
    const d = length / 2, label = decimal(n) + ' см';
    const space = label.length * 5.8;
    return `<g transform="translate(${cx} ${cy}) rotate(${rotate})" fill="${ink}">
      ${line(`M${-d} -6v12M${d} -6v12`, arrow)}
      ${d > space+6 ? line(`M${-d} 0H${-space}M${space} 0H${d}`, arrow, 1.7) : ''}
      <rect x="${2-space}" y="${d > space+6 ? -11 : -27}" width="${2*space-4}" height="23" rx="5" fill="${cream}" opacity="${plate}"/>
      <text x="0" y="${d > space+6 ? 7 : -9}" text-anchor="middle" font-size="19" font-weight="700">${label}</text>
    </g>`;
  };
  const dy = span > 125 ? y - 30 : y - 18;
  let drawing = axis(260, dy, span, width, 0) +
    axis(right + (g.curtain ? 64 : 40), y + rise/2, rise, height, rise > 125 ? -90 : 90);
  if (guide) {
    const gauge = d => line(d, cream, 7) + line(d, '#b50035', 3);
    const across = (x1, x2, yy) => gauge(`M${x1} ${yy-6}v12m0-6H${x2}m0-6v12`);
    if (g.curtain) drawing += gauge(`M250 ${y}h20m-10 0v${rise}m-10 0h20`) + across(x, right, y+rise*.6);
    else if (w.type === 'sash') {
      const unit = span / w.count;
      drawing += repeat(w.count, i => across(x+i*unit+5, x+(i+1)*unit-5, y+rise*.8));
      drawing += gauge(`M${x+unit*.3-6} ${y}h12m-6 0v${rise}m-6 0h12`);
    } else {
      drawing += (w.mount === 'inside' ? [.14, .5, .86] : [.5]).map(f => across(x, right, y+rise*f)).join('');
      drawing += gauge(`M${x+span*.72-6} ${y}h12m-6 0v${rise}m-6 0h12`);
    }
  }
  return drawing;
}

function diagram(w, guide = false) {
  const g = geometry(w);
  const { x, span } = g;
  const y = g.curtain ? g.y + 24 : g.y;
  const rise = g.curtain ? g.rise * .66 : g.rise;
  const bottom = y + rise, t = w.shade / 100;
  const panes = g.curtain ? 2 : w.count;
  const unit = span / panes;
  const sashHandle = hx => rect(hx, y+rise*.61, 5, 18, ink, 2) + rect(hx+1, y+rise*.61, 3, 13, '#f5efcf', 1);
  const frame = repeat(panes, i => {
    const l = x + i * unit, border = Math.min(unit/5, 6);
    return line(`M${l} ${bottom}V${y}h${unit}v${rise}Z`, cream, border*2) +
      line(`M${l+border} ${bottom-border}V${y+border}h${unit-2*border}`, '#94b0c1', 2) +
      line(`M${l} ${y}v${rise}`, '#b9c4c0', 1.5) +
      // Ручка у середины окна, средняя из трёх створок глухая.
      (unit > 38 && !(panes === 3 && i === 1) ? sashHandle(panes > 1 && i === 0 ? l+unit-10 : l+5) : '');
  });
  return pattern +
    rect(0, 345, 520, 61, '#e4b42d') + rect(0, 336, 520, 9, '#f7cf39') +
    path('M0 356H520V345H0ZM0 405H520V402H0Z', '#ae791b', 'opacity=".18"') +
    path(`M${x-12} ${y-9}h${span+24}v${rise+29}l-30 24H${x-42}V${y+18}Z`, ink, 'opacity=".14"') +
    rect(x-11, y-11, span+22, rise+25, '#aabec8', 2) +
    rect(x-9, y-9, span+18, rise+19, cream) + street(x, y, span, rise) + frame +
    rect(x-21, bottom+7, span+42, 10, '#c1cfcd', 2) +
    rect(x-21, bottom+6, span+42, 5, cream, 1) +
    (g.curtain ? '' : path(`M${x} ${bottom+17}h${span}l-26 ${332-bottom}H${x-26}Z`, '#fff59a', `opacity="${.42*(1-t)}"`)) +
    sunlight(w, g, t) + covering(w, g, t) +
    `<g transform="translate(0 371) scale(${Math.min(1, (x-12)/125)}) translate(0 -371)">${plant}</g>` +
    `<rect width="520" height="406" fill="#081936" opacity="${gloom(w)}"/>` +
    dimensions(g, w, guide) +
    (w.shade === 36 && !guide ? '<text x="501" y="388" text-anchor="end" font-size="18" font-weight="700" fill="#102439">Потяните за круг</text>' : '');
}

function start() {
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const windows = [initial()];
  let active = 0, guide = false, drag = null;
  const current = () => windows[active];
  const room = $('room'), handle = $('handle'), shade = $('shade'), types = $('types');
  const fields = [$('width'), $('height')];
  const heightKey = () => current().type === 'drape' ? 'drop' : 'height';

  function illustrate() {
    const w = current(), g = geometry(w);
    room.innerHTML = diagram(w, guide);
    // Только рама и захват блокируют прокрутку пальцем.
    const pad = g.curtain ? Math.min(40, g.span * 30/g.width) + 30 : 30;
    handle.style.left = (g.x - pad) / 520 * 100 + '%';
    handle.style.top = (g.y - 30) / 406 * 100 + '%';
    handle.style.width = (g.span + 2*pad) / 520 * 100 + '%';
    handle.style.height = (g.rise + 60) / 406 * 100 + '%';
    room.setAttribute('aria-label', products[w.type].name + ', ширина ' + decimal(g.width) + ' см, ' +
      (g.curtain ? 'от карниза до пола ' : 'высота ') + decimal(g.height) + ' см, закрыто на ' + w.shade + '%');
    shade.value = w.shade;
    shade.setAttribute('aria-valuetext', 'Закрыто на ' + w.shade + '%');
    const dark = Math.pow(w.shade / 100, 2) * (w.blackout && canBlackout(w.type) ? 1 : .86);
    const color = [255-103*dark, 228-72*dark, 34+82*dark].map(Math.round);
    document.querySelector('.sun').style.setProperty('--wall', 'rgb(' + color.join(',') + ')');
  }

  function showOptions(w, q) {
    const curtain = w.type === 'drape', sash = w.type === 'sash';
    $('sashes').hidden = !sash;
    $('mount').hidden = curtain || sash;
    $('folds').hidden = !curtain;
    $('heightLabel').textContent = curtain ? 'До пола, см' : 'Высота, см';
    $('bounds').textContent = curtain ? 'Ширина 40–300 см, до пола 200–260 см.' : 'Ширина и высота от 40 до 300 см.';
    $('tip').textContent = curtain ? 'Измерьте ширину проёма и расстояние от карниза до пола.' :
      sash ? 'Для расчёта хватит ширины и высоты всего окна, ширину разделим на число створок. Для заказа нужна каждая створка: ширина по внешним краям штапиков (это планки вокруг стекла), высота от верхнего края створки до нижнего.' :
      w.mount === 'inside' ? 'Измерьте ширину проёма сверху, посередине и снизу. Введите меньшую. Высоту измерьте до подоконника.' :
      'Измерьте проём от края до края. К ширине и высоте добавим по 10 см.';
    $('sizeInfo').textContent = q.error ? '' : curtain ? 'Карниз ' + decimal(q.rod) + ' м, ткань ' + decimal(q.length) + ' м с подгибами.' :
      (sash ? 'На створку' : w.mount === 'inside' ? 'В проём' : 'На стену') + ' · ' + q.count + ' шт. по ' + decimal(q.x) + ' × ' + decimal(q.y) + ' см';
    const row = (name, pair, unit) => '<p><span>' + name + '</span><b>' + range(pair) + unit + '</b></p>';
    $('material').innerHTML = curtain ? row('Ткань', rates.fabric, '/м') + row('Пошив', rates.sew, '/м') + row('Карниз', rates.rod, '/м') :
      row(products[w.type].name, products[w.type].rate, '/м²') +
      '<small>Минимум ' + decimal(products[w.type].min) + ' м² за изделие' +
      (q.price ? '. В расчёте ' + decimal(q.area) + ' м² × ' + q.count : '') + '.</small>';
    function option(id, visible, pair, unit) {
      const input = $(id);
      input.checked = w[id];
      input.parentElement.hidden = !visible;
      input.parentElement.querySelector('b').textContent = '+' + range(pair) + unit;
    }
    option('blackout', canBlackout(w.type), rates.blackout, '/м²');
    option('tulle', curtain, rates.tulle.map((rate, i) => rate + rates.sew[i]), '/м');
    $('installLabel').textContent = curtain ? 'Установка карниза' : 'Установка';
    option('install', true, curtain ? rates.hang : rates.install, curtain ? '' : '/шт.');
    $('days').textContent = 'Срок изготовления ' + (curtain || w.type === 'roman' ? '7–14' : '3–5') + ' рабочих дней.';
  }

  function toggleLink(id, href) {
    const a = $(id);
    if (href) {
      a.href = href;
      a.removeAttribute('aria-disabled');
      a.removeAttribute('tabindex');
    } else {
      a.removeAttribute('href');
      a.setAttribute('aria-disabled', 'true');
      a.tabIndex = -1;
    }
  }

  function render() {
    const w = current(), result = order(windows), q = result.items[active];
    const multiple = windows.length > 1;
    for (const key of ['type', 'mount', 'count', 'fold']) {
      all('[data-' + key + ']').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key] === String(w[key]))));
    }
    $('width').setAttribute('aria-invalid', String(!!q.badWidth));
    $('height').setAttribute('aria-invalid', String(!!q.badHeight));
    $('estimate').classList.toggle('error', !!q.error);
    $('estimate').classList.toggle('wide', !!q.price && q.price[0] >= 100000);
    $('caption').textContent = q.error ? '' : (multiple ? 'Окно ' + (active+1) + ' · примерно' : 'Примерно');
    $('price').textContent = q.error || amount(q.price);
    $('alternative').hidden = !q.alternative;
    $('alternative').textContent = q.offer || '';
    illustrate();
    showOptions(w, q);
    $('windows').innerHTML = result.items.map((item, i) =>
      '<li' + (i === active ? ' class="selected"' : '') + '><strong>Окно ' + (i+1) + '. ' + products[windows[i].type].name + '</strong>' +
      (item.error ? '<p>' + item.error + '</p>' : '<p>' + description(windows[i], item) + '</p><b>' + range(item.price) + '</b>') +
      '<div><button data-edit="' + i + '" aria-label="Изменить окно ' + (i+1) + '">Изменить</button>' +
      (multiple ? '<button data-remove="' + i + '" aria-label="Убрать окно ' + (i+1) + '">Убрать</button>' : '') + '</div></li>'
    ).join('');
    $('add').disabled = windows.length >= maxWindows || !result.total;
    $('add').textContent = windows.length >= maxWindows ? 'В расчёте 8 окон' : '+ Добавить ещё окно';
    const warning = 'Проверьте окно ' + (result.items.findIndex(item => item.error) + 1);
    $('total').textContent = result.total ? 'Всего ' + range(result.total) : warning;
    $('sum').textContent = result.total ? range(result.total) : warning;
    $('message').textContent = result.message || warning;
    toggleLink('send', result.href);
    toggleLink('go', result.total && '#request');
    updateBar();
  }

  function updateBar() {
    $('bar').hidden = $('estimate').getBoundingClientRect().bottom > 0 ||
      $('request').getBoundingClientRect().top < window.innerHeight - 76;
  }

  function syncFields() {
    $('width').value = current().width;
    $('height').value = current()[heightKey()];
  }
  function select(values) {
    Object.assign(current(), values);
    syncFields();
    render();
    const b = types.querySelector('[aria-pressed="true"]');
    const box = types.getBoundingClientRect(), target = b.getBoundingClientRect();
    if (target.right > box.right) types.scrollLeft += target.right - box.right + 6;
    if (target.left < box.left) types.scrollLeft -= box.left - target.left + 6;
  }
  for (const key of ['type', 'mount', 'count', 'fold']) {
    all('[data-' + key + ']').forEach(b => b.addEventListener('click', () =>
      select({ [key]: ['count', 'fold'].includes(key) ? Number(b.dataset[key]) : b.dataset[key] })));
  }
  $('more').addEventListener('click', () => {
    types.scrollLeft = types.scrollLeft + types.clientWidth >= types.scrollWidth - 2 ? 0 :
      types.scrollLeft + types.clientWidth * .77;
  });
  types.addEventListener('scroll', () => {
    const end = types.scrollLeft + types.clientWidth >= types.scrollWidth - 2;
    $('more').classList.toggle('back', end);
    $('more').setAttribute('aria-label', end ? 'К началу списка изделий' : 'Показать следующие изделия');
  });
  $('alternative').addEventListener('click', () => {
    select(quote(current()).alternative);
    $('estimate').focus({ preventScroll: true });
  });
  fields.forEach((field, i) => {
    const key = () => i ? heightKey() : 'width';
    field.addEventListener('input', () => {
      current()[key()] = field.value;
      render();
    });
    field.parentElement.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const k = key(), value = readSize(field.value);
      const [min, max] = k === 'drop' ? [200, 260] : [40, 300];
      const n = Number.isFinite(value) ? value + Number(b.dataset.step) : Number(initial()[k]);
      current()[k] = decimal(clamp(n, min, max));
      field.value = current()[k];
      render();
    }));
  });
  for (const id of ['blackout', 'install', 'tulle']) {
    $(id).addEventListener('change', () => {
      current()[id] = $(id).checked;
      render();
    });
  }
  $('guide').addEventListener('click', () => {
    guide = !guide;
    $('guide').setAttribute('aria-expanded', String(guide));
    $('advice').hidden = !guide;
    illustrate();
  });

  function setShade(n) {
    current().shade = clamp(Math.round(n), 0, 100);
    illustrate();
  }
  shade.addEventListener('input', () => setShade(Number(shade.value)));
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return;
    const g = geometry(current()), type = current().type;
    const sideways = type === 'vertical' || g.curtain;
    const scale = room.getBoundingClientRect().width / 520;
    const rightSide = g.curtain && e.clientX > room.getBoundingClientRect().left + 260 * scale;
    const travel = g.curtain ? g.span/2 : sideways ? g.span + (current().mount === 'wall' ? 20 : 0) : g.rise - 6;
    const axis = sideways ? 'clientX' : 'clientY';
    drag = { id: e.pointerId, axis, origin: e[axis], shade: current().shade, distance: scale * travel * (rightSide ? -1 : 1) };
    try { handle.setPointerCapture(e.pointerId); } catch (error) { /* Обработчики на window продолжат перетаскивание. */ }
  });
  window.addEventListener('pointermove', e => {
    if (drag && drag.id === e.pointerId) setShade(drag.shade + (e[drag.axis] - drag.origin) * 100 / drag.distance);
  });
  function release(e) { if (drag && e.pointerId === drag.id) drag = null; }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  handle.addEventListener('lostpointercapture', release);

  function edit(i) {
    active = i;
    select({});
    $('calculator').scrollIntoView({ block: 'start' });
    types.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  $('add').addEventListener('click', () => {
    if (windows.length >= maxWindows || !order(windows).total) return;
    // Окна в квартире похожи: новое начинается с настроек предыдущего.
    windows.push({ ...current(), shade: initial().shade });
    edit(windows.length-1);
  });
  $('windows').addEventListener('click', e => {
    const { edit: index, remove } = e.target.dataset;
    if (index !== undefined) edit(Number(index));
    if (remove !== undefined && windows.length > 1) {
      windows.splice(Number(remove), 1);
      if (active > Number(remove) || active === windows.length) active--;
      select({});
      $('windows').querySelector('[data-edit="' + active + '"]').focus({ preventScroll: true });
    }
  });
  window.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('resize', updateBar);
  ['calculator', 'options', 'order', 'request'].forEach(id => { $(id).hidden = false; });
  syncFields();
  render();
}

if (typeof module !== 'undefined') module.exports = { initial, quote, order, diagram, rates, products, readSize };
if (typeof document !== 'undefined') start();
