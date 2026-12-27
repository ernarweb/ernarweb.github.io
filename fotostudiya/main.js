const CENY = {
  whiteWeek: 10000, whiteEnd: 12000, whitePeople: 10, whiteArea: 60,
  loftWeek: 12000, loftEnd: 14000, loftPeople: 15, loftArea: 80,
  colorWeek: 9000, colorEnd: 11000, colorPeople: 8, colorArea: 40,
  minHours: 1, maxHours: 8, step: 1, days: 21, open: 9, close: 22,
  early: 15, finish: 5, deposit: 50, notice: 24,
  included: 5, extra: 1000, makeupHours: 1, makeup: 2000,
  damage: 5000, help: 4000, pet: 2000
};

const cap = s => s[0].toUpperCase() + s.slice(1);
const names = { white: 'Белый', loft: 'Лофт', color: 'Цвет' };
const papers = { yellow: 'Жёлтый', pink: 'Розовый', clay: 'Терракотовый' };
const HOUR = 3600000, DAY = HOUR * 24;
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
const number = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const money = n => number(n) + '\u00a0₸';
const clock = h => h + ':00';
const dayName = (day, short = false) => new Date(day * DAY).toLocaleDateString('ru-RU', {
  timeZone: 'UTC', weekday: short ? 'short' : 'long', day: 'numeric', month: 'long', ...(!short && { year: 'numeric' })
});
function sequence(first, last, step = 1) {
  const list = [];
  for (let i = first; i <= last; i += step) list.push(i);
  return list;
}

// Номер календарного дня и начало часа считаются на одной шкале UTC+5.
function schedule(now, c = CENY) {
  const local = now + 5 * HOUR;
  const today = Math.floor(local / DAY);
  const first = Math.max(c.open, Math.floor((local - today * DAY) / HOUR) + 1);
  const last = c.close - c.minHours;
  const from = first > last ? today + 1 : today;
  return {
    days: sequence(from, from + c.days - 1),
    starts: day => day < from || day >= from + c.days ? [] : sequence(day === today ? first : c.open, last, c.step)
  };
}

function durations(start, c = CENY) {
  return sequence(c.minHours, Math.min(c.maxHours, c.close - start), c.step);
}

const canMakeup = (start, c = CENY) => start >= c.open + c.makeupHours;

function quote({ room, day, start, hours, people, extras }, c = CENY) {
  const weekend = [0, 6].includes(new Date(day * DAY).getUTCDay());
  const rate = c[room + (weekend ? 'End' : 'Week')];
  const over = Math.max(0, people - c.included);
  const lines = [[`Зал «${names[room]}», ${weekend ? 'выходной' : 'будни'} · ${money(rate)} × ${hours} ч`, rate * hours]];
  if (over) lines.push([`Сверх ${c.included} человек · ${over} чел. × ${hours} ч × ${money(c.extra)}`, over * hours * c.extra]);
  if (extras.includes('makeup') && canMakeup(start, c)) lines.push([`Гримёрка до съёмки · ${c.makeupHours} ч`, c.makeup]);
  if (extras.includes('help')) lines.push([`Помощь со светом · ${hours} ч × ${money(c.help)}`, c.help * hours]);
  if (extras.includes('pet')) lines.push(['С животным', c.pet]);
  const sum = lines.reduce((total, [, amount]) => total + amount, 0);
  return { lines, sum, advance: Math.round(sum * c.deposit / 100) };
}

function requestText(choice, bill) {
  const { room, paper, day, start, hours, people } = choice;
  const bg = room === 'color' ? `, ${papers[paper].toLowerCase()} фон` : '';
  return [
    `Добрый день. Хочу арендовать зал «${names[room]}»${bg}.`,
    `${cap(dayName(day))}, с ${clock(start)} до ${clock(start + hours)} (${hours} ч). Всего человек: ${people}.`,
    ...bill.lines.map(([label, value]) => label + ': ' + money(value) + '.'),
    `Примерно ${money(bill.sum)}, предоплата ${money(bill.advance)}.`,
    'Подтвердите, пожалуйста, время и стоимость.'
  ].join('\n');
}

const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];

function navigation() {
  const mast = document.querySelector('.mast');
  const toggle = mast.querySelector('.toggle');
  function menu(open) {
    $('menu').classList.toggle('show', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => { if (!toggle.contains(e.target)) menu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('menu').classList.contains('show')) {
      menu(false);
      toggle.focus();
    }
  });
  mast.addEventListener('focusout', e => { if (!mast.contains(e.relatedTarget)) menu(false); });
  toggle.hidden = false;
  mast.classList.add('ready');

  for (const gallery of all('.reel,.gallery')) {
    const track = gallery.querySelector('.frames') || gallery;
    const controls = gallery.querySelector('.turn');
    const photos = () => [...track.children].filter(item => item !== controls);
    const narrow = matchMedia('(max-width: 700px)');
    function label() {
      if (gallery !== track) {
        photos().forEach((photo, i) => {
          photo.inert = i > 0 && narrow.matches;
          photo.firstElementChild.sizes = narrow.matches ? '84vw' : i ? '30vw' : '64vw';
        });
        $('current').textContent = track.firstElementChild.textContent.trim();
      } else {
        gallery.setAttribute('aria-label', track.firstElementChild.alt);
      }
    }
    function move(direction) {
      const items = photos();
      if (direction < 0) track.prepend(items.at(-1));
      else items.at(-1).after(items[0]);
      label();
    }
    controls.firstElementChild.onclick = () => move(-1);
    controls.lastElementChild.onclick = () => move(1);
    let x, y;
    gallery.addEventListener('touchstart', e => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    }, { passive: true });
    gallery.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x;
      if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(e.changedTouches[0].clientY - y)) {
        move(dx > 0 ? -1 : 1);
      }
    }, { passive: true });
    narrow.addEventListener('change', label);
    label();
    controls.hidden = false;
  }
}

function fill(select, values, format, preferred) {
  const current = preferred ?? Number(select.value);
  select.replaceChildren(...values.map(n => new Option(format(n), n)));
  if (values.includes(current)) select.value = current;
}

function booking() {
  const room = $('room'), day = $('day'), start = $('start'), hours = $('hours'), people = $('people');
  const send = $('send'), makeup = $('makeup'), makeupNote = $('makeup-note');
  makeupNote.textContent = `До ${clock(CENY.open)} студия закрыта. Взять гримёрку на час раньше нельзя.`;
  let expired = false, lastHour;

  function render(reason) {
    const now = Date.now();
    const hour = Math.floor(now / HOUR);
    if (reason === 'tick' && lastHour === hour) return;
    lastHour = hour;
    const calendar = schedule(now);
    const oldDay = Number(day.value), oldTime = Number(start.value);
    const oldHours = Number(hours.value), oldPeople = Number(people.value);
    const selected = room.value;
    const maxPeople = CENY[selected + 'People'];
    const valid = calendar.starts(oldDay).includes(oldTime);
    if (oldDay && !valid && reason !== 'day' && reason !== 'start') expired = true;
    if (reason === 'day' || reason === 'start') expired = false;
    fill(day, calendar.days, d => dayName(d, true));
    const starts = calendar.starts(Number(day.value));
    fill(start, starts, clock);
    if (expired) {
      start.prepend(new Option('Выберите время', ''));
      start.value = '';
    }
    const allowed = durations(Number(start.value || starts[0]));
    fill(hours, allowed, n => n, Math.min(oldHours, allowed.at(-1)));
    fill(people, sequence(1, maxPeople), n => n, Math.min(oldPeople || 1, maxPeople));
    $('background').hidden = selected !== 'color';
    makeup.disabled = !canMakeup(Number(start.value));
    if (makeup.disabled) makeup.checked = false;
    makeupNote.hidden = !start.value || !makeup.disabled;
    const choice = {
      room: selected, paper: $('paper').value, day: Number(day.value),
      start: Number(start.value), hours: Number(hours.value), people: Number(people.value),
      extras: all('#extras input:checked').map(el => el.value)
    };
    const notices = [`В зале «${names[selected]}» помещается до ${maxPeople} человек.`];
    if (oldPeople > maxPeople) notices.push('Число людей уменьшено до лимита зала.');
    if (oldHours > choice.hours) notices.push(`До закрытия осталось ${choice.hours} ч. Время аренды сокращено.`);
    if (reason === 'day' && oldTime && choice.start !== oldTime) notices.push('Прежнее время уже прошло. Проверьте новое начало.');
    const limit = notices.join(' ');
    if (reason !== 'tick' && $('limit').textContent !== limit) $('limit').textContent = limit;

    const bill = quote(choice);
    $('when').textContent = cap(dayName(choice.day)) + (expired ? '' : ` · ${clock(choice.start)}\u2060–\u2060${clock(choice.start + choice.hours)}`);
    $('items').replaceChildren(...bill.lines.map(([label, value]) => {
      const row = document.createElement('div');
      const key = document.createElement('dt'), cost = document.createElement('dd');
      key.textContent = label;
      cost.textContent = money(value);
      row.append(key, cost);
      return row;
    }));
    const totals = `<p>Примерно <strong>${money(bill.sum)}</strong></p><p>Предоплата ${CENY.deposit}% <strong>${money(bill.advance)}</strong></p>`;
    if ($('total').innerHTML !== totals) $('total').innerHTML = totals;
    if (expired) {
      $('message').textContent = 'Выбранное время уже прошло. Выберите новое начало съёмки.';
      send.removeAttribute('href');
      send.setAttribute('aria-disabled', 'true');
    } else {
      const message = requestText(choice, bill);
      $('message').textContent = message;
      send.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(message);
      send.removeAttribute('aria-disabled');
    }
  }
  document.querySelector('.choices').addEventListener('change', e => render(e.target.id));
  for (const link of all('[data-book]')) {
    link.onclick = () => {
      room.value = link.dataset.book;
      room.dispatchEvent(new Event('change', { bubbles: true }));
    };
  }
  const refresh = () => render('tick');
  send.addEventListener('click', e => {
    if (!schedule(Date.now()).starts(Number(day.value)).includes(Number(start.value))) {
      e.preventDefault();
      refresh();
      start.focus();
    }
  });
  render('init');
  $('calendar').hidden = false;
  document.querySelector('.receipt').hidden = false;
  setInterval(refresh, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
}

// Координаты холста 900 × 600. Пол уходит в глубину, стык со стеной на y = 393.
function studio(canvas) {
  const ctx = canvas.getContext('2d');
  const palettes = {
    white: ['#b2afac', '#eeeae5', '#c1bdb8', '#e3dfda'],
    loft: ['#797474', '#b2a99f', '#817870', '#a89e95'],
    yellow: ['#a75f0a', '#edab26', '#bf7508', '#e99b18'],
    pink: ['#902142', '#eb648a', '#ac3656', '#e75480'],
    clay: ['#743123', '#be6345', '#8a3926', '#ba593d']
  };
  const { PI, sin, cos } = Math;
  const texture = document.createElement('canvas');
  texture.width = texture.height = 180;
  const tc = texture.getContext('2d');
  const pixels = tc.createImageData(180, 180);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(Math.random() < .5 ? 0 : 255, i, i + 3);
    pixels.data[i + 3] = Math.random() * 14;
  }
  tc.putImageData(pixels, 0, 0);
  const grain = ctx.createPattern(texture, 'repeat');
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  function path(d, color, width = 0) {
    const shape = new Path2D(d);
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(shape);
    } else {
      ctx.fillStyle = color;
      ctx.fill(shape);
    }
  }
  function gradient(x, y, xx, yy, ...colors) {
    const g = ctx.createLinearGradient(x, y, xx, yy);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  const vertical = (y, end, ...colors) => gradient(0, y, 0, end, ...colors);
  function pool(x, y, w, h, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    ctx.globalAlpha *= alpha;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    rect(-1, -1, 2, 2, g);
    ctx.restore();
  }
  function cylinder(x, y, w, colors) {
    rect(x, y, w, 18, vertical(y, y + 18, ...colors));
    for (const edge of [x, x + w]) {
      ctx.beginPath();
      ctx.ellipse(edge, y + 9, 4, 9, 0, 0, 2 * PI);
      ctx.fillStyle = '#3c3027';
      ctx.fill();
    }
  }
  function roomBase(loft) {
    const colors = palettes[loft ? 'loft' : 'white'];
    rect(0, 0, 900, 600, vertical(0, 410, colors[0], colors[1], colors[1], colors[2]));
    rect(0, 393, 900, 210, vertical(393, 600, colors[2], colors[3], colors[0]));
    if (loft) {
      for (let x = 50; x < 900; x += 200) {
        rect(x, 0, 2, 393, '#28201944');
        rect(x + 2, 0, 1, 393, '#fff9ed55');
        for (const y of [50, 170, 229, 352]) {
          for (const side of [-18, 18]) pool(x + side, y, 4, 4, '#372e26', .72);
        }
        path(`M${x} 393 L${x + (x - 450) * .55} 600`, '#211f1e40', 1.5);
      }
      rect(0, 198, 900, 2, '#231e1838');
      rect(0, 393, 900, 3, '#383430');
      rect(0, 486, 900, 1, '#413a354f');
      rect(0, 0, 900, 600, grain);
      // Солнечная полоса от высокого окна.
      path('M0 64L500 0H715L0 181Z M0 199L780 0H900V37L0 345Z', '#fff7df26');
      path('M0 394H249L3 548H0ZM276 394H418L223 600H34Z', '#fff7df24');
    } else {
      rect(0, 310, 900, 155, vertical(310, 465, '#ebe5dc00', '#e0dcd6', '#dfdbd600'));
      path('M0 0H68V390L0 476Z', '#24201b15');
      path('M900 0H832V390L900 476Z', '#24201b20');
      pool(377, 265, 455, 306, '#fffef9', .45);
    }
  }

  function backdrop(s, roll) {
    roomBase(s.room === 'loft');
    if (s.room !== 'color') return;
    const [dark, mid, fold, floor] = palettes[s.paper];
    for (const x of [130, 770]) {
      rect(x - 4, 0, 8, 78, '#302d2c');
      rect(x - 10, 40, 20, 36, '#231f1e');
    }
    rect(130, 50, 640, 7, '#302a26');
    cylinder(161, 11, 578, ['#605856','#fffaf2','#aeaaa5','#79726b']);
    cylinder(161, 29, 578, ['#313131','#5a5656','#302e2b','#18191b']);
    const edge = 52 + roll * 498;
    const extension = Math.max(0, edge - 395) * .55;
    const sheet = new Path2D('M160 52H740V348Q740 392 768 445L826 560H74L132 445Q160 392 160 348Z');
    pool(450, 550, 430, 25, '#392014', .38 * roll);
    ctx.save();
    ctx.clip(sheet);
    ctx.beginPath();
    ctx.rect(0, 52, 900, edge - 52);
    ctx.clip();
    rect(50, 52, 800, 512, vertical(52, 558, dark, mid, mid, mid, fold, floor, mid));
    pool(423, 302, 405, 265, mid, .55);
    rect(60, 52, 790, 20, vertical(52, 72, '#381c0e77', '#381c0e00'));
    ctx.restore();
    cylinder(160, 46, 580, [dark, mid, mid, fold, dark]);
    if (roll < 1) cylinder(160 - extension, edge - 6, 580 + extension * 2, [mid, floor, dark]);
    else rect(79, 548, 742, 3, '#43220544');
  }

  // Ножки заданы в пространстве (x, высота, глубина), положительная глубина ближе к зрителю.
  const legs = [
    [[409, 95, -35], [389, 0, -42]],
    [[492, 95, -35], [507, 0, -40]],
    [[404, 100, 33], [378, 0, 51]],
    [[495, 100, 33], [524, 0, 51]]
  ];
  const project = ([x, h, z]) => [x, 475 - h + z * .43];
  function cast(s, strength) {
    // Продлеваем каждый луч до первого пересечения с полом или задней стеной.
    const lx = 450 + (s.x - 450) * .91, lh = 610 - s.y, lz = 248;
    const shadow = ([x, h, z]) => {
      const t = Math.min((190 + z) / (lz - z), lh > h ? h / (lh - h) : Infinity);
      return project([x + t * (x - lx), h + t * (h - lh), z + t * (z - lz)]);
    };
    function polygon(points) {
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...shadow(p));
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.fillStyle = '#261a22';
    ctx.globalAlpha = .12 + strength * .31;
    ctx.filter = 'blur(10px)';
    const back = [], seat = [];
    for (let i = 0; i < 64; i++) {
      const a = i * PI / 32;
      const rounded = x => Math.sign(x) * Math.pow(Math.abs(x), .55);
      back.push([450 + 82 * rounded(cos(a)), 161 + 61 * rounded(sin(a)), -34]);
      seat.push([450 + 90 * cos(a), 103, 47 * sin(a)]);
    }
    polygon(back);
    polygon(seat);
    ctx.filter = 'blur(4px)';
    for (const [top, base] of legs) {
      const edge = ([x,h,z], offset) => [x + offset, h, z];
      polygon([edge(base,-4), edge(base,4), edge(top,9), edge(top,-9)]);
    }
    ctx.restore();
    pool(450, 478, 146, 43, '#2d1818', .32);
    for (const [,base] of legs) pool(...project(base), 22, 5, '#201918', .7);
  }

  function chair(s, light, power) {
    const dx = (s.x - 450) / 350;
    const high = (390 - s.y) / 300;
    const side = dx < 0 ? 1 : -1;
    for (const [top, base] of legs) {
      const [x,y] = project(top), [u,v] = project(base);
      // Точёные деревянные ножки с металлическими наконечниками.
      const g = gradient(x-9,y,x+9,y-(u-x)*18/(v-y), '#392319','#8d5a36','#bf8551','#683a20','#362319');
      path(`M${x-10} ${y}h20L${u+4} ${v}h-8Z`, g);
      rect(u-4,v-7,8,7,gradient(u-4,v,u+4,v,'#524435','#dfbf7c','#3e342a'));
    }
    path('M371 365Q450 405 529 365L499 392Q450 402 401 392Z','#453025');
    const shell = 'M450 233C377 233 353 256 355 313L359 357Q359 385 392 389Q450 398 508 389Q541 385 541 357L545 313C547 256 523 233 450 233Z';
    const cushion = 'M365 353C371 334 401 330 450 330S529 334 535 353Q540 372 531 379C516 396 384 396 369 379Q361 372 365 353Z';
    const shade = s.tone === 'warm' ? '#ac8b6b' : '#777d90';
    ctx.save();
    ctx.clip(new Path2D(shell));
    rect(350,225,200,180, gradient(350,250,550,265,'#645449','#c9bfb3','#e4dcd1','#c7bdb1','#69564b'));
    pool(450,321,103,99,'#5d4e49',.97);
    pool(450,346,99,37,'#302222',.86);
    pool(450+dx*71,270+54*(1-high),103,115,light,power*.88);
    path('M356 343C360 299 360 237 450 237S540 299 544 343', '#fff9ee9c', 4);
    path('M364 348C375 296 355 244 450 244C545 244 525 296 536 348', '#63473940', 1.5);
    for (const x of [385,515]) pool(x,334,24,53,shade,.55);
    pool(450+dx*80,247+high*8,45,22,light,.74*power);
    path('M357 344Q364 322 380 315M543 344Q536 322 520 315','#fff8e55c',2.5);
    ctx.restore();
    path(cushion, vertical(330,393,'#8b7967','#ede2ce','#efe6d8','#bfb19f','#867363'));
    ctx.save();
    ctx.clip(new Path2D(cushion));
    pool(450+dx*69,352+(1-high)*9,108,38,light,power*.96);
    pool(450+dx*64,364,65,9,light,power*.84);
    pool(450+side*85,378,68,55,'#4b3834',Math.abs(dx)*.48);
    path('M362 356C364 375 536 375 538 356','#7764548a',1.5);
    path('M362 355C364 373 536 373 538 355','#fffeeaa3',1.5);
    ctx.restore();
    ctx.save();
    ctx.clip(new Path2D(shell));
    rect(350,225,200,180,grain);
    ctx.restore();
  }

  function softbox(s, light, power) {
    const { x, y } = s;
    const facing = (450 - x) / 350;
    const base = 506 + 12 * Math.abs(facing);
    const axis = x - 39 * facing;
    pool(axis,base,100,17,'#23181b',.39);
    ctx.save();
    ctx.translate(axis,base);
    for (const dir of [-1,1]) {
      path(`M0 -54L${dir*64} 1h${dir*7}`,'#211f20',7);
      path(`M0 -15L${dir*44} -17`,'#363538',4);
      path(`M0 -57L${dir*64} -2`,'#898589',1);
    }
    path('M0 -52L-14 27v4','#211e20',8);
    const pole = gradient(-5,0,5,0,'#171615','#545052','#201f20','#131214');
    rect(-4,y-base,8,base-y-16,pole);
    rect(-6,-130,12,104,pole);
    for (const height of [-130, -52]) {
      rect(-10,height,20,17,'#201d1e');
      rect(-17,height+6,34,5,'#141415');
      rect(-10,height,20,2,'#575658');
    }
    ctx.restore();
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(.32 * facing * (1.15 - y / 500));
    ctx.scale(facing >= 0 ? 1 : -1, 1);
    const angle = Math.abs(facing);
    const width = 84 - 36*angle;
    const back = -46 - 41*angle;
    const coords = [];
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * PI / 4;
      coords.push([width*cos(a), 86*sin(a)]);
    }
    rect(back-11,-23,53,46,vertical(-23,23,'#393636','#1b1819','#0f0f10'));
    rect(back-7,-17,4,34,'#d59a43');
    for (let i = 2; i < 6; i++) {
      const p = coords[i], q = coords[i+1];
      path(`M${p} L${q} L${back} 0Z`,['#131314','#242326','#353337','#4d4848'][i-2]);
      path(`M${p}L${back} 0`,'#625d5e',1.4);
    }
    const face = 'M' + coords.join(' L') + 'Z';
    path(face, '#151415', 12);
    path(face, gradient(-width,-65,width,64,'#b8b5b2','#faf8f4','#b4b1ad'));
    ctx.globalAlpha = power;
    path(face, light);
    ctx.restore();
    pool(x,y,145,142,light,.32*power);
    pool(x,y,82,86,'#ffffff',power);
  }

  return function draw(s, roll = 1, clean = false) {
    ctx.save();
    ctx.scale(canvas.width / 900, canvas.height / 600);
    ctx.lineJoin = ctx.lineCap = 'round';
    const p = s.power / 100;
    const light = s.tone === 'warm' ? '#ffecbe' : '#cfebff';
    const dx = (s.x - 450) / 350;
    const level = (s.y - 95) / 280;
    backdrop(s, roll);
    rect(0,0,900,600,'#29253738');
    // Пятно на стене, отражение на полу и мягкий свет за краем софтбокса.
    ctx.globalCompositeOperation = 'screen';
    pool(450 - dx*147, 300-level*107, 359, 315, light, p*.76);
    pool(450 + dx*105, 425+level*63, 343, 108, light, p*.7);
    pool(s.x, s.y, 300, 307, light, p*.27);
    ctx.globalCompositeOperation = 'source-over';
    rect(0,0,900,600,gradient(0,0,900,0,'#190d193b','#26162100','#26162100','#26162100','#190d193b'));
    cast(s,p);
    chair(s,light,p);
    rect(0,0,900,600,grain);
    ctx.globalAlpha = .36*(1-p);
    rect(0,0,900,600,'#151526');
    ctx.globalAlpha = 1;
    if (!clean) softbox(s,light,p);
    ctx.restore();
  };
}

function lighting() {
  const scene = $('scene'), lamp = $('lamp'), stage = scene.parentElement;
  const draw = studio(scene);
  const room = $('room'), paper = $('paper');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const s = { x: 184, y: 168, power: 75, tone: 'warm', paper: paper.value, room: room.value };
  const shots = $('shots');
  let frame, roll = 1, begun;
  function paint(now) {
    if (roll < 1) roll = reduced.matches ? 1 : 1 - Math.pow(1 - clamp((now - begun) / 540, 0, 1), 3);
    draw(s,roll);
    frame = roll < 1 ? requestAnimationFrame(paint) : null;
  }
  function update() {
    lamp.style.left = s.x / 9 + '%';
    lamp.style.top = s.y / 6 + '%';
    $('power-number').textContent = s.power + '%';
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function describe() {
    const position = `Софтбокс: ${Math.round(s.x / 9)}% слева, ${Math.round(s.y / 6)}% сверху.`;
    $('position').textContent = position;
    scene.setAttribute('aria-label', `Стул в зале «${names[s.room]}». ${position} Яркость ${s.power}%, ${s.tone === 'warm' ? 'тёплый' : 'холодный'} свет.`);
  }
  function sync() {
    if (room.value === 'color' && (s.paper !== paper.value || s.room !== room.value) && !reduced.matches) {
      roll = 0;
      begun = performance.now();
    } else if (room.value !== 'color') roll = 1;
    s.room = room.value;
    s.paper = paper.value;
    document.documentElement.dataset.paper = s.room === 'color' ? s.paper : 'yellow';
    $('paper-name').textContent = s.room === 'color' ? papers[s.paper] : 'Без фона';
    for (const b of all('.lights button[data-paper],.lights button[data-room],.lights button[data-tone]')) {
      const key = Object.keys(b.dataset)[0];
      const pressed = b.dataset[key] === s[key] && (key !== 'paper' || s.room === 'color');
      b.setAttribute('aria-pressed', String(pressed));
    }
    $('power').value = s.power;
    update();
    describe();
  }
  function choose(hall, color) {
    room.value = hall;
    paper.value = color;
    room.dispatchEvent(new Event('change', { bubbles: true }));
  }
  room.addEventListener('change', sync);
  paper.addEventListener('change', sync);
  for (const b of all('#room-picker button')) b.onclick = () => choose(b.dataset.room,s.paper);
  for (const b of all('.swatches button')) b.onclick = () => choose('color',b.dataset.paper);
  for (const b of all('#tone button')) b.onclick = () => { s.tone = b.dataset.tone; sync(); };
  $('power').oninput = e => { s.power = Number(e.target.value); update(); };
  $('power').onchange = describe;

  function move(x,y) {
    s.x = clamp(x,100,800);
    s.y = clamp(y,95,375);
    update();
  }
  let drag, moved = false;
  const touch = matchMedia('(max-width: 700px), (hover: none) and (pointer: coarse)');
  function lampHint() {
    $('lamp-keys').hidden = touch.matches;
    lamp.setAttribute('aria-label', touch.matches ? 'Нажмите, чтобы сменить сторону софтбокса' :
      'Переместить софтбокс стрелками или нажать для смены стороны');
  }
  touch.addEventListener('change', lampHint);
  lampHint();
  lamp.onclick = e => {
    if (e.detail && moved) return;
    move(s.x === 450 ? 184 : 900 - s.x, s.y);
    describe();
  };
  lamp.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    lamp.focus({ preventScroll: true });
    moved = false;
    lamp.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: s.x, top: s.y, box: scene.getBoundingClientRect() };
  };
  lamp.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 3) moved = true;
    if (!moved) return;
    move(drag.left + (e.clientX - drag.x) * 900 / drag.box.width, drag.top + (e.clientY - drag.y) * 600 / drag.box.height);
  };
  lamp.onlostpointercapture = () => { drag = null; describe(); };
  lamp.onkeydown = e => {
    const offsets = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
    const offset = offsets[e.key];
    if (!offset) return;
    e.preventDefault();
    const step = e.shiftKey ? 45 : 15;
    move(s.x + offset[0]*step, s.y + offset[1]*step);
    describe();
  };

  let lastFlash = -Infinity;
  $('snap').onclick = () => {
    const saved = { ...s };
    const print = document.createElement('button');
    const image = document.createElement('canvas');
    image.width = 504;
    image.height = 560;
    roll = 1;
    draw(saved, 1, true);
    image.getContext('2d').drawImage(scene, 330, 158, 540, 600, 0, 0, image.width, image.height);
    draw(s);
    const timestamp = performance.now();
    if (!reduced.matches && timestamp - lastFlash > 1300) {
      lastFlash = timestamp;
      stage.classList.add('flash');
      setTimeout(() => stage.classList.remove('flash'), 380);
    }
    const bg = s.room === 'color' ? ', ' + papers[s.paper].toLowerCase() + ' фон' : '';
    const desc = `«${names[s.room]}»${bg}, ${s.tone === 'warm' ? 'тёплый' : 'холодный'} свет, ${s.power}%`;
    print.setAttribute('aria-label', 'Вернуть настройки кадра ' + desc);
    print.append(image);
    print.onclick = () => {
      Object.assign(s, { x: saved.x, y: saved.y, power: saved.power, tone: saved.tone });
      choose(saved.room, saved.paper);
      $('shot-note').textContent = 'Настройки восстановлены. ' + desc + '.';
    };
    shots.prepend(print);
    if (shots.children.length > 3) shots.lastElementChild.remove();
    $('shot-note').textContent = 'Кадр добавлен. Нажмите на снимок, чтобы вернуть настройки света и зала.';
  };
  draw(s);
  sync();
  for (const el of all('.lab, .lights, #lamp, .prints')) el.hidden = false;
}

if (typeof document !== 'undefined') {
  for (const element of all('[data-cena]')) {
    const key = element.dataset.cena;
    element.textContent = ['open','close'].includes(key) ? clock(CENY[key]) : number(CENY[key]);
  }
  for (const init of [navigation, booking, lighting]) {
    try { init(); }
    catch (error) { console.error(error); }
  }
}
