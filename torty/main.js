const CENY = Object.freeze({
  milk: 6500, honey: 6000, velvet: 6500, nut: 7000, cherry: 6500,
  adult: 200, child: 150, min: 1.5, step: 0.5, single: 6, double: 4,
  bentoWeight: 400, bentoFrom: 1, bentoTo: 2, bento: 4500, cupMin: 6, cup: 600,
  drip: 1500, berries: 3500, drawing: 4000, letters:30, bentoLetters:16,
  maxKg: 12, maxGuests: 60, maxCup: 60, ahead: 180,
  days: 2, complex: 4, delivery: 1500, deposit: 50, storage: 48, serve: 20,
  open: 9, close: 20, slot: 1
});

const C = CENY;
const decimal = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 3});
const number = value => decimal.format(value);
const money = value => number(value) + ' ₸';
const shadeNames = ['Сливочный', 'Розовый', 'Голубой', 'Фисташковый', 'Сиреневый'];
const shades = ['#fff6e6','#f5c6c2','#bed9f1','#c9dfbf','#dbcceb'];
const kinds = {cake:'Торт', bento:'Бенто-торт', cup:'Капкейки'};

function recommended(adults, kids) {
  const grams = adults * C.adult + kids * C.child;
  return Math.max(C.min, Math.ceil(grams / (C.step * 1000)) * C.step);
}

function calculate(s) {
  const cake = s.kind === 'cake';
  const tiers = cake && (s.kg > C.single || (s.kg >= C.double && s.tier)) ? 2 : 1;
  const lines = [];
  if (cake) {
    lines.push([number(s.kg) + ' кг × ' + money(C[s.taste]), Math.round(s.kg * C[s.taste])]);
    if (s.drip) lines.push(['Шоколадные подтёки', C.drip]);
    if (s.berries) lines.push(['Ягоды', C.berries]);
    if (s.drawing) lines.push(['Рисунок по фото', C.drawing]);
  } else if (s.kind === 'cup') {
    lines.push([number(s.count) + ' шт. × ' + money(C.cup), s.count * C.cup]);
  } else {
    lines.push([kinds.bento, C.bento]);
  }
  lines.push(s.delivery ? ['Доставка по городу', C.delivery] : ['Самовывоз', 0]);
  const sum = lines.reduce((a, line) => a + line[1], 0);
  const days = tiers === 2 || (cake && s.drawing) ? C.complex : C.days;
  return {tiers, lines, sum, advance:Math.round(sum * C.deposit / 100), days};
}

const hour = 3600000;
const iso = ms => new Date(ms).toISOString().slice(0,10);
const dateWords = date => new Date(date + 'T00:00:00Z').toLocaleDateString('ru-RU',
  {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const interval = h => h + ':00–' + (h + C.slot) + ':00';

// Время города на шкале UTC, чтобы часовой пояс устройства не влиял на дату.
function schedule(now, days, chosen = '', selected = '') {
  const ready = now + (5 + days * 24) * hour;
  const midnight = Math.floor(ready / (24 * hour)) * 24 * hour;
  const hours = [];
  for (let h = C.open; h + C.slot <= C.close; h += C.slot) hours.push(h);
  const today = hours.filter(h => midnight + h * hour >= ready);
  const min = iso(midnight + (today.length ? 0 : 24 * hour));
  const max = iso(midnight + C.ahead * 24 * hour);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(chosen) && chosen >= min && chosen <= max ? chosen : min;
  const first = today.length ? today : hours;
  const slots = (date === min ? first : hours).map(interval);
  return {min, max, earliest:interval(first[0]), date, slots, time:slots.includes(selected) ? selected : slots[0]};
}

function describe(s, bill, when, name) {
  const cake = s.kind === 'cake';
  const from = cake && s.drawing ? 'от ' : '';
  const portions = cake ? 'Гостей: ' + (s.adults + s.kids) + ' (взрослых: ' + s.adults + ', детей: ' + s.kids + '). ' +
    number(s.kg) + ' кг, ' + (bill.tiers === 2 ? 'два яруса' : 'один ярус') + '.' :
    s.kind === 'cup' ? number(s.count) + ' шт.' :
      'Примерно ' + C.bentoWeight + ' г, на ' + C.bentoFrom + '–' + C.bentoTo + ' человека.';
  const text = ['Здравствуйте. Хочу заказать ' + kinds[s.kind].toLowerCase() + '.', portions];
  if (s.kind !== 'cup') {
    text.push('Начинка: ' + name + '.', 'Гладкий крем, цвет: ' + shadeNames[s.colour].toLowerCase() + '.');
    if (cake) {
      const extras = bill.lines.slice(1,-1).map(([key]) => key.toLowerCase());
      text.push(extras.length ? 'Декор: ' + extras.join(', ') + '.' : 'Без дополнительного декора.');
    }
    text.push(s.writing ? 'Надпись кремом: «' + s.writing + '».' : 'Без надписи.');
    if (cake && s.drawing) text.push('Фото пришлю следующим сообщением.');
  }
  const costs = bill.lines.slice(0,-1).map(([title,value]) =>
    title + ': ' + (title === 'Рисунок по фото' ? 'от ' : '') + money(value) + '.');
  text.push(...costs);
  text.push((s.delivery ? 'Доставка по Петропавловску за ' + money(C.delivery) : 'Самовывоз, ул. Луговая, 7') +
    ', ' + dateWords(when.date) + ', ' + when.time + '.',
    'Сумма ' + from + money(bill.sum) +
    ', предоплата ' + from + money(bill.advance) + '.', 'Подтвердите, пожалуйста, дату, время и стоимость.');
  return {portions, text:text.join('\n')};
}

function init() {
  const $ = query => document.querySelector(query);
  const all = query => [...document.querySelectorAll(query)];
  const tastes = all('[data-taste]').map(el => ({
    key:el.dataset.taste, name:el.querySelector('h3').textContent, details:el.querySelector('p').textContent
  }));
  const display = createPreview($('canvas'));
  const s = {kind:'cake', adults:8, kids:0, kg:recommended(8,0), count:C.cupMin, tier:false,
    taste:'milk', colour:0, berries:false, drip:false, drawing:false, writing:'', delivery:false, cut:false};
  const date = $('#date'), time = $('#time'), taste = $('#taste'), send = $('#send');
  const stepper = id => $('#' + id);
  let manual = false, lastSchedule, announce;
  const switches = all('#kind button');
  const colours = shades.map((colour, index) => {
    const button = document.createElement('button');
    button.style.backgroundColor = colour;
    button.setAttribute('aria-label', shadeNames[index]);
    button.onclick = () => { s.colour = index; render(); };
    $('#colours').append(button);
    return button;
  });
  const counters = ['adults','kids','count'];
  const limit = id => id === 'count' ? C.maxCup : C.maxGuests - s[id === 'kids' ? 'adults' : 'kids'];
  function setCount(id, value) {
    const min = id === 'count' ? C.cupMin : Number(!s[id === 'kids' ? 'adults' : 'kids']);
    s[id] = Math.min(limit(id), Math.max(min, Math.trunc(value) || 0));
    if (id !== 'count') {
      manual = false;
      s.kg = recommended(s.adults, s.kids);
    }
  }
  for (const id of counters) {
    const input = stepper(id);
    input.oninput = () => {
      // Первую цифру двузначного числа не исправляем, пока человек печатает.
      if (input.value === '' || Number(input.value) < Number(input.min)) return;
      setCount(id, Number(input.value));
      render();
    };
    input.onblur = () => {
      if (input.value === '' || Number(input.value) !== s[id]) setCount(id, Number(input.value));
      input.value = s[id];
      render();
    };
  }
  all('[data-change]').forEach(button => button.onclick = () => {
    const id = button.parentNode.querySelector('input').id;
    const dir = Number(button.dataset.change);
    if (id === 'weight') {
      s.kg = Math.min(C.maxKg, Math.max(C.min, +(s.kg + dir * C.step).toFixed(3)));
      manual = true;
    } else setCount(id, s[id] + dir);
    render();
  });
  $('#restore').onclick = () => { manual = false; s.kg = recommended(s.adults,s.kids); render(); };
  for (const id of ['drip','berries','tier','drawing']) {
    $('#' + id).onchange = e => { s[id] = e.target.checked; render(); };
  }
  all('[name=method]').forEach(el => el.onchange = () => { s.delivery = $('#delivery').checked; render(); });
  $('#writing').oninput = e => {
    s.writing = Array.from(e.target.value).slice(0,s.kind === 'bento' ? C.bentoLetters : C.letters).join('');
    if (e.target.value !== s.writing) e.target.value = s.writing;
    render();
  };
  taste.onchange = () => { s.taste = taste.value; render(); };
  function changeKind(kind) {
    s.kind = kind;
    if (kind === 'bento') {
      if (s.taste === 'nut') s.taste = 'milk';
      s.writing = $('#writing').value = Array.from(s.writing).slice(0,C.bentoLetters).join('').trim();
    }
    taste.replaceChildren();
    for (const {key,name} of tastes) {
      if (kind === 'bento' && key === 'nut') continue;
      taste.add(new Option(name, key));
    }
    s.cut = false;
    render();
  }
  switches.forEach(button => button.onclick = () => changeKind(button.value));
  function showBuilder() {
    (s.kind === 'cup' ? $('#count') : $('#cut')).focus({preventScroll:true});
    $('#builder').scrollIntoView();
  }
  all('[data-kind]').forEach(button => {
    button.onclick = () => { changeKind(button.dataset.kind); showBuilder(); };
  });
  all('[data-taste]').forEach(el => {
    el.querySelector('button').onclick = () => {
      s.taste = el.dataset.taste;
      changeKind('cake');
      s.cut = true;
      render();
      showBuilder();
    };
  });
  $('#cut').onclick = () => { s.cut = !s.cut; render(); };
  $('canvas').onclick = () => { if (s.kind !== 'cup') $('#cut').click(); };
  function refreshTime() {
    const bill = calculate(s);
    const now = Date.now();
    // Пока дата не выбрана вручную, показываем первый подходящий интервал.
    const automatic = !lastSchedule || (date.value === lastSchedule.min && time.value === lastSchedule.earliest);
    const when = schedule(now, bill.days, automatic ? '' : date.value, automatic ? '' : time.value);
    if (lastSchedule && (date.value !== when.date || time.value !== when.time)) {
      $('#dateNote').textContent = 'С учётом срока приготовления выбрано ' + dateWords(when.date) + ', ' + when.time + '.';
    } else if (lastSchedule && (lastSchedule.date !== date.value || lastSchedule.time !== time.value)) {
      $('#dateNote').textContent = '';
    }
    date.min = when.min;
    date.max = when.max;
    if (date.value !== when.date) date.value = when.date;
    if (!lastSchedule || lastSchedule.slots.join() !== when.slots.join()) {
      time.replaceChildren(...when.slots.map(label => new Option(label,label)));
    }
    time.value = when.time;
    lastSchedule = when;
    $('#earliest').textContent = 'Самая ранняя дата: ' + dateWords(when.min) + ', ' + when.earliest + '.';
    const name = tastes.find(t => t.key === s.taste).name;
    const info = describe(s, bill, when, name);
    $('#portions').textContent = info.portions;
    if ($('#message').textContent !== info.text) $('#message').textContent = info.text;
    send.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(info.text);
  }
  date.onchange = time.onchange = refreshTime;
  send.onclick = e => {
    const previous = send.href;
    refreshTime();
    if (send.href !== previous) {
      e.preventDefault();
      $('#dateNote').scrollIntoView({block:'center'});
    }
  };

  function render() {
    if (s.kg < C.double) s.tier = false;
    const bill = calculate(s);
    const isCake = s.kind === 'cake';
    for (const el of all('[data-for]')) el.hidden = !el.dataset.for.split(' ').includes(s.kind);
    switches.forEach(el => el.setAttribute('aria-pressed',el.value === s.kind));
    colours.forEach((el,i) => el.setAttribute('aria-pressed',i === s.colour));
    $('#colourName').textContent = shadeNames[s.colour];
    for (const id of counters) {
      const input = stepper(id);
      const min = id === 'count' ? C.cupMin : Number(!s[id === 'kids' ? 'adults' : 'kids']);
      input.min = min;
      input.max = limit(id);
      if (document.activeElement !== input || (input.value && Number(input.value) !== s[id])) input.value = s[id];
      input.previousElementSibling.disabled = s[id] <= min;
      input.nextElementSibling.disabled = s[id] >= limit(id);
    }
    $('#weight').value = number(s.kg);
    $('#weight').previousElementSibling.disabled = s.kg <= C.min;
    $('#weight').nextElementSibling.disabled = s.kg >= C.maxKg;
    $('#tier').checked = bill.tiers === 2;
    $('#tier').disabled = s.kg < C.double || s.kg > C.single;
    $('#tierHint').textContent = s.kg > C.single ? 'Свыше ' + number(C.single) + ' кг делаем два яруса.' :
      'Один ярус до ' + number(C.single) + ' кг включительно.';
    const normal = recommended(s.adults,s.kids);
    $('#restore').hidden = !manual || normal === s.kg;
    $('#advice').textContent = 'По числу гостей рекомендуем ' + number(normal) + ' кг.';
    taste.value = s.taste;
    const flavour = tastes.find(t => t.key === s.taste);
    $('#inside').textContent = flavour.name + '. ' + flavour.details +
      (isCake ? ' ' + money(C[s.taste]) + '/кг.' : '');
    $('#length').textContent = 'Введено: ' + Array.from(s.writing).length + '.';
    const prefix = isCake && s.drawing ? 'от ' : '';
    const size = isCake ? number(s.kg) + ' кг' : s.kind === 'cup' ? number(s.count) + ' шт.' : C.bentoWeight + ' г';
    $('#brief').textContent = size + ' · ' + prefix + money(bill.sum);
    $('#cut').hidden = s.kind === 'cup';
    $('#cut').setAttribute('aria-pressed',s.cut);
    $('#cut span').textContent = s.cut ? 'Целиком' : 'Разрезать';
    $('canvas').setAttribute('aria-label',s.kind === 'cup' ? 'Капкейк с кремом' :
      [kinds[s.kind],size,flavour.name,shadeNames[s.colour] + ' крем',s.cut ? 'в разрезе' : 'целиком',s.writing.trim()].filter(Boolean).join(', '));
    display({...s, tiers:bill.tiers, drip:isCake && s.drip, berries:isCake && s.berries, drawing:isCake && s.drawing});
    $('#items').replaceChildren(...bill.lines.map(([name,value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = name;
      dd.textContent = value ? (name === 'Рисунок по фото' ? 'от ' : '') + money(value) : 'бесплатно';
      row.append(dt,dd);
      return row;
    }));
    const summary = '<p>Итого <strong>' + prefix + money(bill.sum) + '</strong></p><p>Предоплата <strong>' +
      prefix + money(bill.advance) + '</strong></p>';
    clearTimeout(announce);
    const update = () => { if ($('#total').innerHTML !== summary) $('#total').innerHTML = summary; };
    if (!lastSchedule) update();
    else announce = setTimeout(update,220);
    refreshTime();
  }

  changeKind('cake');
  $('.studio').hidden = $('#order').hidden = false;
  $('#fallback').hidden = true;
  all('[data-kind], [data-taste] button').forEach(el => el.hidden = false);
  setInterval(refreshTime, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshTime(); });
  window.addEventListener('pageshow', refreshTime);
  window.addEventListener('focus', refreshTime);
}

function navigation() {
  const menu = document.querySelector('#menu');
  menu.hidden = false;
  menu.onclick = () => {
    const opening = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded',opening);
    if (opening) document.querySelector('#nav a').focus({preventScroll:true});
  };
  document.addEventListener('click',e => {
    if (!menu.contains(e.target)) menu.setAttribute('aria-expanded','false');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      menu.setAttribute('aria-expanded','false');
      menu.focus();
    }
  });
  const photos = document.querySelector('.photos');
  for (const item of photos.children) item.setAttribute('aria-hidden',item !== photos.firstElementChild);
  const flip = document.querySelector('.flip');
  flip.hidden = false;
  const showSlide = dir => {
    if (dir === 1) photos.append(photos.firstElementChild);
    else photos.prepend(photos.lastElementChild);
    for (const item of photos.children) item.setAttribute('aria-hidden',item !== photos.firstElementChild);
    document.querySelector('#slide-alt').textContent = photos.firstElementChild.alt;
  };
  flip.firstElementChild.onclick = () => showSlide(-1);
  flip.lastElementChild.onclick = () => showSlide(1);
}

// Контуры букв в сетке 10 × 14. Надпись рисуем как тонкий жгут крема.
// Казахские буквы остаются рукописными даже при работе без сети.
const script = {
  а:'M8 6C5 1 -2 11 2 12Q5 13 8 5Q6 15 10 11',
  б:'M9 0C8 3 3 0 2 6C-1 15 8 14 8 8C8 4 3 5 2 9',
  в:'M2 10C11 6 10 -3 5 1C2 4 0 11 3 12C7 14 12 5 5 7',
  г:'M1 6C5 1 11 4 5 8S5 14 10 10',
  д:'M2 2C11 -4 11 12 4 12C-3 12 2 2 7 6Q9 7 8 10',
  е:'M1 9C7 9 11 3 6 4C1 4 -2 17 10 10',
  ё:'M1 9C7 9 11 3 6 4C1 4 -2 17 10 10M4 1v.3M8 1v.3',
  ж:'M0 5Q4 8 5 8L1 12M6 4L4 12M10 4L5 8Q7 13 10 11',
  з:'M1 6C7 0 12 6 5 8C13 7 4 21 1 15Q0 12 6 10',
  и:'M2 5C-2 15 4 14 8 5Q6 14 10 11',
  й:'M2 5C-2 15 4 14 8 5Q6 14 10 11M4 1Q6 4 9 1',
  к:'M3 4L1 12M10 5Q9 3 7 6L2 8C7 7 5 14 10 11',
  л:'M0 11Q3 13 6 4Q7 15 10 11',
  м:'M0 12L4 4L5 12L10 4Q7 14 11 11',
  н:'M3 4L1 12M2 9L8 7M9 4Q6 14 10 11',
  о:'M8 6C7 2 1 5 1 10C1 16 10 11 8 6Q8 8 10 7',
  п:'M2 5L1 12Q5 2 8 5C10 7 5 14 10 11',
  р:'M3 5L0 17M2 10C5 0 11 4 8 9Q5 14 2 11',
  с:'M8 6C8 2 2 5 1 10Q2 15 10 10',
  т:'M1 5L0 12Q5 -2 4 12Q10 -2 8 10Q8 13 11 11',
  у:'M2 5Q-1 18 9 4C8 12 4 20 1 16Q0 14 8 10',
  ф:'M6 0L4 17M5 6C0 1 -2 14 5 11C12 16 12 1 5 6',
  х:'M1 6C5 2 5 15 10 11M1 12L9 4',
  ц:'M2 5C-2 15 4 14 8 5Q6 13 10 11L9 15',
  ч:'M2 5Q-1 13 8 7M9 4L7 12',
  ш:'M2 5Q-1 19 5 5Q3 18 10 4Q8 14 11 11',
  щ:'M2 5Q-1 19 5 5Q3 18 10 4Q8 13 11 11L10 15',
  ъ:'M0 6L4 4L2 12C10 14 12 5 3 8',
  ы:'M2 4L0 12C6 13 8 5 1 8M9 5Q7 14 11 11',
  ь:'M4 4L2 12C10 14 11 5 3 8',
  э:'M1 6C9 -1 12 14 1 11M4 8H8',
  ю:'M2 4L0 12M1 9L4 8C8 -2 13 9 7 12Q3 13 4 8',
  я:'M9 5C4 2 -2 9 8 8Q4 8 1 12M9 5Q6 14 10 11',
  ә:'M2 5Q10 2 9 9C7 15 0 12 1 8H9',
  ғ:'M1 12L3 5H10M0 9L6 8', қ:'M3 4L1 12M10 4L2 8Q7 8 8 12H10L9 15',
  ң:'M3 4L1 12M2 9L8 7M9 4L7 12H10L9 15',
  ө:'M7 5C1 2 -2 14 5 12Q11 9 7 5M1 8H8',
  ұ:'M1 4L5 11L10 4M4 10L3 16M1 12H8',
  ү:'M1 4L5 11L10 4M5 10L3 16', һ:'M4 0L1 12Q9 -1 8 10Q8 13 10 11',
  і:'M5 5Q1 16 8 10M6 1v.4',
  Т:'M0 3Q3 0 11 1M6 1L3 12', С:'M10 4C11 -5 0 2 1 10Q2 15 10 10',
  Д:'M0 15L1 12H10L9 15M1 12Q5 8 6 1H10L8 12',
  А:'M0 12L8 0L9 12M2 9L10 7', М:'M0 12L3 1L5 10L11 0L9 12',
  Қ:'M3 0L1 12M11 0L2 7Q7 6 8 12H10L9 15',
  К:'M3 0L1 12M11 0L2 7Q7 6 8 12H10',
  Б:'M11 1Q7 0 3 1L1 12C11 14 12 3 2 6',
  В:'M3 1L1 12C11 14 12 5 3 6C12 6 13 -2 1 2',
  Г:'M1 12L3 1Q7 0 11 1',
  Е:'M11 1Q7 0 3 1L1 12Q5 11 9 12M2 7L8 6',
  Ё:'M11 1Q7 0 3 1L1 12Q5 11 9 12M2 7L8 6M5 -2v.3M9 -2v.3',
  Ж:'M0 1Q2 5 5 6Q2 7 0 12M7 0L4 12M11 0Q9 5 5 6Q8 6 10 12',
  З:'M1 3C6 -3 15 2 5 6C14 6 6 16 0 11',
  И:'M3 0L1 12Q7 6 10 0L8 12',
  Й:'M3 0L1 12Q7 6 10 0L8 12M5 -3Q7 0 10 -3',
  Л:'M0 12Q3 13 5 1L10 0L8 12',
  Н:'M3 0L1 12M2 7L9 5M10 0L8 12',
  О:'M7 1C2 -1 -2 12 4 12C10 13 13 0 7 1Z',
  П:'M1 12L3 1Q7 0 10 1L8 12',
  Р:'M3 1L1 12M1 2C13 -4 13 8 2 7',
  У:'M2 1Q3 9 7 7M11 0Q4 16 0 11',
  Ф:'M7 0L4 12M6 2C0 1 -2 10 5 10C12 10 13 1 6 2Z',
  Х:'M1 1C5 0 5 13 10 12M0 12L11 0',
  Ц:'M3 0L1 12H10L9 15M10 0L8 12',
  Ч:'M3 0Q-2 10 9 6M10 0L8 12',
  Ш:'M2 0L0 12Q4 11 9 12L11 0M7 0L5 11',
  Щ:'M2 0L0 12Q4 11 11 12L10 15M7 0L5 11M11 0L9 12',
  Ъ:'M0 2Q2 0 5 1L3 12C12 13 13 4 4 6',
  Ы:'M2 0L0 12C7 13 9 5 1 6M11 0L9 12',
  Ь:'M4 0L2 12C11 14 13 4 3 6',
  Э:'M2 2C13 -5 12 16 0 11M4 6H9',
  Ю:'M2 0L0 12M1 7L4 6C6 -5 14 1 10 9C7 15 2 12 4 6',
  Я:'M10 1C2 -2 -2 8 9 7Q4 7 0 12M10 1L8 12',
  Ә:'M2 2C12 -5 12 13 4 12Q0 12 1 6H9',
  Ғ:'M1 12L3 1Q7 0 11 1M0 7L7 6',
  Ң:'M3 0L1 12M2 7L9 5M10 0L8 12H11L10 15',
  Ө:'M7 1C2 -1 -2 12 4 12C10 13 13 0 7 1ZM1 6H10',
  Ұ:'M1 0L5 7L11 0M5 7L4 12M1 8H9',
  Ү:'M1 0L5 7L11 0M5 7L4 12',
  Һ:'M3 0L1 12M2 6Q11 1 9 8L8 12',
  І:'M3 1Q6 0 10 1M7 1L4 12M1 12H8'
};

function createPreview(canvas) {
  const g = canvas.getContext('2d');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const PI = Math.PI, tau = PI * 2, tilt = .41;
  const clamp = v => Math.max(0, Math.min(1,v));
  let seed;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function colour(hex, add) {
    const rgb = [1,3,5].map(i => Math.min(255,Math.max(0,parseInt(hex.slice(i,i+2),16)+add)));
    return 'rgb(' + rgb.join(',') + ')';
  }
  function stops(gradient, list) {
    list.forEach((c,i) => gradient.addColorStop(i/(list.length-1),c));
    return gradient;
  }
  const linear = (x,y,X,Y,...list) => stops(g.createLinearGradient(x,y,X,Y), list);
  const radial = (x,y,r,...list) => stops(g.createRadialGradient(x,y,0,x,y,r),list);
  function ellipse(x,y,w,h,fill) {
    g.beginPath(); g.ellipse(x,y,w,h,0,0,tau);
    g.fillStyle = fill; g.fill();
  }
  function paint(d,fill,stroke,width = 1) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) { g.fillStyle = fill; g.fill(path); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(path); }
  }
  function shadow(x,y,rx,ry,alpha) {
    g.save(); g.translate(x,y); g.scale(rx,ry);
    ellipse(0,0,1,1,radial(0,0,1,'rgba(46,30,48,' + alpha + ')','rgba(48,41,63,0)'));
    g.restore();
  }
  function plate(cx,base,r) {
    shadow(cx+22,base+48,r+54,r*.43,.37);
    ellipse(cx,base+17,r,r*.385,linear(cx-r,0,cx+r,0,'#9ba8b9','#fffefa','#e5e9f2','#9da7bc'));
    ellipse(cx,base+6,r,r*.39,linear(0,base-r*.4,0,base+r*.4,'#d9e4ee','#ffffff','#f4f8ff'));
    ellipse(cx,base+7,r*.91,r*.35,linear(0,base-r*.3,0,base+r*.38,'#afbdcb','#ffffff'));
    shadow(cx+15,base+20,r*.98,r*.36,.38);
  }

  // Внутренние слои заданы сверху вниз. Доли задают разную толщину крема и коржей.
  const sponge = '#dfa05b', cream = '#fff2dc', cocoa = '#65321f';
  const recipes = {
    milk:[[cream,3],[sponge,2],[cream,3],['#bd2042',1],[sponge,2]],
    honey:[['#bc6327',2],['#ffedcc',2]],
    velvet:[['#9f0e31',8],['#fff5e9',3]],
    nut:[[cocoa,6],[cream,3],['#bb5b18',2]],
    cherry:[['#4b1d1b',6],['#98543c',3],['#990d34',2]]
  };
  function layers(x,y,w,slope,h,taste,dark) {
    const recipe = recipes[taste];
    const repeat = taste === 'honey' ? 7 : 3;
    const unit = (h-10) / (repeat * recipe.reduce((n,part) => n + part[1],0));
    g.save();
    g.transform(w, slope, 0, 1, x, y);
    g.fillStyle = cream; g.fillRect(0,0,1,h);
    let top = 6;
    for (let cycle=0; cycle<repeat; cycle++) for (const [tone,amount] of recipe) {
      const thickness = amount * unit;
      g.fillStyle = tone;
      g.beginPath(); g.moveTo(0,top-1); g.lineTo(1,top-1);
      for (let k=30;k>=0;k--) g.lineTo(k/30,top+thickness+random()*2);
      g.closePath(); g.fill();
      const crumbs = tone.startsWith('#ff') ? 18 : 140;
      for (let k=0;k<crumbs;k++) {
        const dx = random(), dy = top+random()*thickness;
        const peanut = tone === '#bb5b18' && k<12;
        g.fillStyle = peanut ? '#ffda95' : random()>.48 ? '#ffedc750' : '#350c173d';
        g.fillRect(dx*.97,dy,peanut ? .034 : .006+random()*.01,peanut ? 3.5 : 1+random()*1.6);
      }
      top += thickness;
    }
    g.fillStyle = linear(0,0,1,0,...(dark ? ['#2d101c99','#4220213d','#55221422'] : ['#5b272928','#fff7d809','#44111b22']));
    g.fillRect(0,0,1,h);
    g.restore();
  }
  function berry(x,y,r,blue) {
    shadow(x+3,y+r*.85,r*1.35,r*.48,.42);
    if (blue) {
      ellipse(x,y,r,r*.94,radial(x-r*.32,y-r*.48,r*1.4,'#a4b5cf','#495778','#17172c','#2d2c46'));
      g.save(); g.translate(x+r*.15,y-r*.49); g.scale(r*.06,r*.044);
      paint('M-6 -3L-2 -3L1 -6L3 -2L6 0L2 2L0 5L-3 2L-6 3L-4 0Z','#1b1a31','#8493b2',1.4);
      g.restore();
      return;
    }
    ellipse(x,y,r,r*1.07,'#800b2d');
    for (let j=0;j<5;j++) {
      const count = [4,5,5,4,3][j];
      for(let k=0;k<count;k++) {
        const xx = x+(k-(count-1)*.5)*r*.425, yy = y+(.76-j*.41)*r+random()*2;
        const rr = r*.29;
        ellipse(xx,yy,rr,rr,radial(xx-rr*.35,yy-rr*.38,rr*1.35,'#ff95a3','#dc123d',k>2?'#840927':'#aa072c'));
      }
    }
  }
  function berries(r,y,t) {
    const fruit = [[3.1,17],[3.34,26],[3.65,22],[3.89,16],[4.08,23],[4.39,16],[4.62,21],[3.44,14],[2.87,22],[3.71,17],[4.87,14],[2.58,15]];
    for (let i=0;i<fruit.length;i++) {
      const [angle,size] = fruit[i];
      const p = clamp(t*1.6-i*.05);
      if (!p) continue;
      const rr = size*r/212, d = r*(i===7 || i===9 ? .72 : .86);
      const x = Math.cos(angle)*d, yy = y+Math.sin(angle)*d*tilt-rr*.64;
      g.save(); g.globalAlpha = clamp(p*6);
      g.translate(x,yy - 114*(1-p)**3 + Math.sin(p*PI)*5);
      if (i===2 || i===6 || i===8) {
        g.save(); g.scale(r/230,r/230); g.rotate(angle-2.8);
        paint('M0 0Q-4 -32 -42 -26Q-24 5 0 0','#446638');
        paint('M-36 -23L0 0',null,'#8da565',2); g.restore();
      }
      berry(0,0,rr,i%3===0 || i===7 || i===11);
      g.restore();
    }
  }

  function inscription(text,r,y,chocolate,berries) {
    if (!text.trim()) return;
    // Длинное слово делим пополам, остальные переносим целиком.
    const words = text.trim().split(/\s+/).flatMap(word => {
      const chars = Array.from(word), parts = [];
      while (chars.length>16) parts.push(chars.splice(0,Math.ceil(chars.length/2)));
      return [...parts,chars];
    });
    const x = berries ? .12 : .04, dy = berries ? .06 : .035;
    const angle = -.09, advance = 13, leading = 24;
    // В координатах круга оставляем запас на смещение, наклон и толщину крема.
    const room = .98 - Math.hypot(x,dy/tilt);
    const size = rows => {
      let fit = .024;
      rows.forEach((row,j) => {
        const w = row.length*advance/2 + 3;
        const h = (Math.abs(j-(rows.length-1)/2)*leading + 15)*.9;
        const radius = Math.hypot(w + Math.abs(angle)*h, (h + Math.abs(angle)*w)/tilt);
        fit = Math.min(fit,room/radius);
      });
      return r*fit;
    };
    let rows, scale = 0;
    const lay = (from,done) => {
      if (from===words.length) {
        const now = size(done);
        if (now>scale) { scale = now; rows = done; }
        return;
      }
      if (done.length===3) return;
      for (let to=from+1; to<=words.length; to++) {
        const row = words.slice(from,to).reduce((line,word) => line.length ? [...line,' ',...word] : word,[]);
        lay(to,[...done,row]);
      }
    };
    lay(0,[]);
    g.save(); g.translate(r*x,y+r*dy); g.rotate(angle); g.scale(scale,scale*.9);
    rows.forEach((row,j) => {
      row.forEach((c,i) => {
        if (c===' ') return;
        const path = script[c];
        g.save(); g.translate((i-(row.length-1)/2)*advance-5, (j-(rows.length-1)/2)*leading-7);
        for (const [offset,weight,ink] of [[1,2.4,'#47132055'],[0,2,chocolate?'#fff3dc':'#941139'],[-.45,.53,chocolate?'white':'#e07082']]) {
          g.save(); g.translate(0,offset);
          if (path) paint(path,null,ink,weight);
          else {
            g.font = 'italic bold 14px Georgia,serif'; g.fillStyle = ink;
            g.fillText(c,0,12,10);
          }
          g.restore();
        }
        g.restore();
      });
    });
    g.restore();
  }
  function shell(r,top,h,from,to,base,drip) {
    const ry = r*tilt, bottom = top+h;
    const side = new Path2D();
    side.ellipse(0,top,r,ry,0,from,to);
    side.ellipse(0,bottom,r,ry,0,to,from,true); side.closePath();
    paint(side,linear(-r,0,r,0,...[-23,-3,8,0,-11,-23,-45,-27].map(v => colour(base,v))));
    g.save(); g.clip(side);
    for (let i=0;i<75;i++) {
      const level = top + random()*h;
      g.beginPath();
      g.ellipse(0,level,r,ry,0,0,PI);
      g.strokeStyle = i%3 ? '#fffbed1e' : '#9377730c'; g.lineWidth = random()*2.4; g.stroke();
    }
    for (let i=0;i<1000;i++) {
      const x = random()*2-1;
      g.fillStyle = i%2 ? '#fffefa55' : '#53262014';
      g.fillRect(x*r,top+Math.sqrt(1-x*x)*ry+random()*h,random()*2,1);
    }
    g.restore();
    if (drip>0) {
      g.save(); g.clip(side);
      const glaze = linear(-r,0,r,0,'#351418','#824332','#552019','#331316','#5e2d24');
      for (let k=0;k<16;k++) {
        const a = (k+.46)*PI/16, x = r*Math.cos(a), y = top+ry*Math.sin(a);
        const d = h*(.13+(.5+.5*Math.sin(9.4*k+k*k))*.52)*clamp(drip*(1.1+k%4*.22));
        const w = (4+6*Math.sin(a)) * r/224;
        g.save(); g.translate(x,y-2);
        paint('M'+(-2*w)+' -4 Q'+(-w*.6)+' 6 '+(-w*.7)+' '+d+
          ' C'+(-w)+' '+(d+13)+' '+w+' '+(d+13)+' '+(w*.7)+' '+d+
          ' Q'+(w*.6)+' 5 '+(2*w)+' -4Z',glaze);
        paint('M'+(-w*.42)+' 5L'+(-w*.47)+' '+(d+1),null,'#ffccad66',1.8);
        g.restore();
      }
      g.beginPath(); g.ellipse(0,top,r,ry,0,0,PI);
      g.lineWidth = 19; g.strokeStyle = glaze; g.stroke();
      g.restore();
    }
    // Маленькие мазки крема вдоль нижней кромки.
    for (let n=0;n<44;n++) {
      const a = (n+.5)*PI/44;
      if (a<from || a>to) continue;
      const x = Math.cos(a)*r, y = bottom+Math.sin(a)*ry-2;
      const w = r*.05*(.32+.75*Math.sin(a));
      ellipse(x,y,w,r*.032,linear(x,y-6,x,y+7,colour(base,12),base,colour(base,-52)));
    }
  }
  const start = .1, end = 1.17, swivel = -.54;
  function lid(r,y,from,to,s,topTier,rotation) {
    const cap = new Path2D();
    cap.moveTo(0,y); cap.ellipse(0,y,r,r*tilt,0,from,to); cap.closePath();
    const ice = shades[s.colour], glaze = s.drip;
    paint(cap,radial(-r*.4,y-r*.34,r*1.65,colour(ice,18),colour(ice,9),ice,colour(ice,-18)));
    if (glaze) {
      g.save(); g.clip(cap);
      ellipse(0,y,r,r*tilt,linear(-r,y-r*.25,r,y+r*.25,'#4b241e','#874d3b','#51201d','#35141a'));
      g.restore();
    }
    g.save(); g.clip(cap);
    g.strokeStyle = glaze ? '#ffdbc05c' : '#ffffff9c'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(0,y,r-3,r*tilt-2,0,0,tau); g.stroke();
    // Рельеф от лопатки на верхнем слое крема.
    if (!glaze) {
      for (let j=0;j<9;j++) {
        const d = r*(.94-.045*j);
        g.beginPath();
        g.ellipse(0,y,d,d*tilt,0,PI*.13,PI*1.33);
        g.strokeStyle = j%2 ? '#fffcf855' : '#9863410a';
        g.lineWidth = j%2 ? 3 : 2;
        g.stroke();
      }
    }
    if (topTier) {
      if (rotation) {
        g.translate(0,y); g.scale(1,tilt); g.rotate(rotation); g.scale(1,1/tilt); g.translate(0,-y);
      }
      if (s.drawing) {
        g.save(); g.translate(r*.44,y-r*.19); g.scale(r*.0016,r*.0011);
        paint('M0 58C-138 -25 -38 -94 0 -37C38 -94 138 -25 0 58Z','#ba143f','#ffdfcf',6);
        g.restore();
      }
      inscription(s.writing,r,y,glaze,s.berries);
    }
    g.restore();
  }
  function draw(s,p) {
    seed = 7919;
    g.setTransform(2,0,0,2,0,0); g.clearRect(0,0,840,580);
    g.lineJoin = g.lineCap = 'round';
    if (s.kind === 'cup') {
      plate(420,420,262);
      paint('M264 266L304 454Q420 505 536 454L576 266Z',linear(264,0,576,0,'#a8374e','#ffa49d','#c33757','#781b38'));
      for (let x=-12;x<=12;x++) {
        paint('M'+(420+x*12.4)+' 266L'+(420+x*9.4)+' '+(473-x*x*.15),null,'#ffe2bf70',5);
      }
      ellipse(420,264,158,54,'#c37539');
      for (let j=0;j<6;j++) {
        const y = 250-j*27;
        ellipse(420+7*Math.sin(j),y,159-j*23,58,linear(0,y-50,0,y+52,'#fff','#fff5e6','#dbc1a2'));
      }
      for (let i=0;i<40;i++) {
        const y = 109+random()*164, x = 420+(random()-.5)*(y-38)*1.1;
        paint('M'+x+' '+y+'l'+(random()*18-9)+' 8',null,['#c52151','#518ec5','#f1aa47'][i%3],5);
      }
      return;
    }
    const two = s.tiers === 2, cut = p.cut;
    const ratio = clamp((s.kg-C.min)/Math.max(C.step,C.single-C.min));
    const r = s.kind === 'bento' ? 160 : two ? 248+25*clamp((s.kg-C.double)/6) : 201+68*ratio;
    const cx = 420-cut*87, base = (two?425:394)-cut*34;
    const lowerH = two ? 129 : s.kind === 'bento' ? 145 : 173+ratio*23;
    const topH = two ? 130 : lowerH;
    const top = base-lowerH-(two ? topH : 0), rt = two ? r*.68 : r;
    const ice = shades[s.colour];
    plate(420,base+cut*39,Math.max(250,r+68)+cut*44);
    g.save(); g.translate(cx,0);
    shadow(11,base+8,r*1.18,r*.51,.52);
    if (two) {
      shell(r,base-lowerH,lowerH,0,PI,ice,p.drip);
      lid(r,base-lowerH,0,tau,s,false,false);
      shadow(9,base-lowerH+10,rt*1.3,rt*.56,.5);
    }
    if (cut>0) {
      layers(0,top,rt*Math.cos(start),rt*tilt*Math.sin(start),topH,s.taste,true);
      shell(rt,top,topH,end,PI,ice,p.drip);
      shell(rt,top,topH,0,start,ice,p.drip);
      lid(rt,top,end,tau+start,s,true,false);
    } else {
      shell(rt,top,topH,0,PI,ice,p.drip);
      lid(rt,top,0,tau,s,true,false);
    }
    if (p.berries) berries(rt,top,p.berries);
    if (cut>0) {
      const angle = end+swivel*cut, dx = (two ? 205 : 148)*cut, dy = (two ? 218 : 113)*cut;
      g.translate(dx,dy);
      shadow(rt*.53,top+topH+rt*.18,rt*.77,rt*.3,.44*cut);
      shell(rt,top,topH,Math.max(0,start+swivel*cut),angle,ice,p.drip);
      layers(0,top,rt*Math.cos(angle),rt*tilt*Math.sin(angle),topH,s.taste,false);
      lid(rt,top,start+swivel*cut,angle,s,true,swivel*cut);
    }
    g.restore();
  }
  let frame = 0, model;
  const current = {cut:0,drip:0,berries:0};
  const tracks = {};
  function tick(now) {
    let moving = false;
    for (const [key,t] of Object.entries(tracks)) {
      const u = motion.matches || t.from === t.to ? 1 : clamp((now-t.start)/t.duration);
      const f = key === 'berries' ? u : 1-(1-u)**3;
      current[key] = t.from + (t.to-t.from)*f;
      if (u<1) moving = true;
    }
    draw(model,current);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  return next => {
    model = next;
    const now = performance.now();
    for (const key of Object.keys(current)) {
      const to = Number(next[key]);
      if (tracks[key]?.to !== to) {
        tracks[key] = {start:now, from:current[key], to, duration:to ? {cut:520,drip:730,berries:620}[key] : 300};
      }
    }
    if (!frame) tick(now);
  };
}

if (typeof document !== 'undefined') {
  navigation();
  init();
}
