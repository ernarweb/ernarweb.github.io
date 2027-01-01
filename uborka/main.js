'use strict';

const items = {
  window:   { name: 'Окно', x: 145, y: 131, rate: 1500 },
  bed:      { name: 'Матрас', x: 115, y: 285, rate: 8000 },
  oven:     { name: 'Духовка', x: 464, y: 218, rate: 3000 },
  fridge:   { name: 'Холодильник', x: 610, y: 140, rate: 3000 },
  chairs:   { name: 'Стулья', x: 340, y: 320, rate: 1500 },
  sofa:     { name: 'Диван', x: 171, y: 420, rate: 10000 },
  armchair: { name: 'Кресло', x: 581, y: 404, rate: 3500 },
  rug:      { name: 'Ковёр', x: 302, y: 549, rate: 1100 },
  floor:    { name: 'Уборка квартиры', x: 600, y: 549 }
};
const cleaning = [
  ['Поддерживающая', 500, 2, 3], ['Генеральная', 900, 5, 6], ['После ремонта', 1200, 7, 9]
];
const initial = { type: 0, area: 50, panes: 1, sides: 1, count: 1, corner: 0, length: 3, width: 2 };
const money = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
const decimal = value => String(value).replace('.', ',');

function plural(n, one, few, many) {
  if (n % 100 >= 11 && n % 100 <= 14) return many;
  if (n % 10 === 1) return one;
  return n % 10 >= 2 && n % 10 <= 4 ? few : many;
}

function durationFor(type, area) {
  const [, , min, max] = cleaning[type];
  const hours = n => Math.max(1, Math.round(n * area / 50));
  const a = hours(min), b = hours(max);
  return 'Уборка' + (type ? ' вдвоём' : '') + ' займёт примерно ' +
    (a === b ? b : a + '\u2060–\u2060' + b) + '\u00a0' + plural(b, 'час', 'часа', 'часов') + '.';
}

function quote(selected, v) {
  const rows = [], notes = [];
  let home = 0, rugUnits = 0;
  for (const id of selected) {
    if (id === 'rug') continue;
    let { name: label, rate: price } = items[id];
    switch (id) {
      case 'floor':
        label += ', ' + cleaning[v.type][0].toLowerCase() + ', ' + decimal(v.area) + '\u00a0м²';
        // Сначала сдвигаем десятичную точку, чтобы не потерять полтенге из-за погрешности умножения.
        price = Math.round(Number(v.area + 'e2') * (cleaning[v.type][1] / 100));
        notes.push(durationFor(v.type, v.area));
        break;
      case 'window':
        label = 'Окна, ' + v.panes + ' ' + plural(v.panes, 'створка', 'створки', 'створок');
        price *= v.panes;
        break;
      case 'fridge':
      case 'oven':
        label += ' внутри';
        break;
      case 'bed':
        label = 'Двуспальный матрас, ' + (v.sides === 1 ? 'одна сторона' : 'обе стороны');
        price *= v.sides;
        break;
      case 'chairs':
        label = v.count + ' ' + plural(v.count, 'стул', 'стула', 'стульев');
        price *= v.count;
        break;
      case 'sofa':
        label = v.corner ? 'Угловой диван' : 'Прямой диван';
        if (v.corner) price = 15000;
        break;
    }
    home += price;
    rows.push({ id, label, price });
  }
  if (home && home < 12000) {
    rows.push({ label: 'До минимального выезда ' + money(12000), price: 12000 - home });
  }
  if (['bed', 'sofa', 'chairs', 'armchair'].some(id => selected.has(id))) {
    notes.push('Мебель будет сохнуть примерно 6\u2060–\u206010\u00a0часов.');
  }
  if (selected.has('rug')) {
    // В одном квадратном метре 400 квадратов со стороной 5 см.
    for (const { length, width } of v.rugs || [v]) {
      const units = Math.round(length * 20) * Math.round(width * 20);
      rugUnits += units;
      rows.push({
        id: 'rug', label: 'Ковёр ' + decimal(length) + ' × ' + decimal(width) + ' м',
        price: Math.round(units * items.rug.rate / 400)
      });
    }
    rows.push({ label: 'Вывоз и доставка ковров', price: rugUnits >= 4000 ? 0 : 1500 });
  }
  return { rows, rugArea: rugUnits / 400, total: rows.reduce((sum, row) => sum + row.price, 0), duration: notes.join(' '),
    minimum: home > 0 && home < 12000 };
}

const minute = 60000;
const dayMs = 1440 * minute;
const months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const week = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
function dateText(day) {
  const d = new Date(day);
  return d.getUTCDate() + ' ' + months[d.getUTCMonth()];
}

const periods = [
  { hour: 9, end: 14, title: 'До обеда' },
  { hour: 14, end: 19, title: 'После обеда' }
];
function schedule(now, chosenDay, chosenPeriod) {
  // Календарные даты храним как UTC-полночь после сдвига в UTC+5.
  const local = now + 300 * minute;
  const today = Math.floor(local / dayMs) * dayMs;
  const nextHour = Math.ceil((local - today) / (60 * minute));
  const available = periods.filter(p => nextHour <= p.end - 3);
  const first = available.length ? today : today + dayMs;
  const days = Array.from({ length: 10 }, (_, i) => first + i * dayMs);
  const day = days.includes(chosenDay) ? chosenDay : first;
  const options = (day === today ? available : periods).map(p => {
    const start = day === today ? Math.max(p.hour, nextHour) : p.hour;
    return { ...p, start, label: p.title + ', ' + start + ':00–' + p.end + ':00' };
  });
  const period = options.find(p => p.hour === chosenPeriod) || options[0];
  return { days, day, periods: options, period };
}

function returnDates(day) {
  const from = day + 3 * dayMs, to = from + dayMs;
  const first = new Date(from).getUTCMonth() === new Date(to).getUTCMonth() ? new Date(from).getUTCDate() : dateText(from);
  return 'Если заберём ' + dateText(day) + ', обычно вернём ' + first + ' или ' + dateText(to) + '.';
}

function messageFor(bill, slot) {
  if (!bill.rows.length) return '';
  return [
    'Здравствуйте! Хочу записаться.',
    ...bill.rows.map(r => r.label + ': ' + (r.price ? money(r.price) : 'бесплатно')),
    'Итого примерно ' + money(bill.total) + '.',
    'Когда удобно: ' + dateText(slot.day) + ', ' + slot.period.label.toLowerCase() + '.',
    'Подтвердите, пожалуйста, время и цену. Фото пришлю следующим сообщением.'
  ].join('\n');
}

function dimension(raw, area) {
  const text = raw.trim().replace(',', '.');
  if (!/^(?:\d+|\d*\.\d+)$/.test(text)) return null;
  const n = Number(text);
  if (area) return n >= 15 && n <= 400 && n === Math.round(n * 100) / 100 ? n : null;
  if (n < 0.05 || n > 10 || !/^(?:\d+|\d*\.\d[05]?0*)$/.test(text)) return null;
  return n;
}

function selectionName(selected) {
  const names = Array.from(selected, id => id === 'floor' ? 'Уборка' : items[id].name);
  if (!names.length) return 'Нажмите на плюс';
  if (names.length === 1) return names[0];
  if (names.length === 2) return names[0] + ' и ' + names[1].toLowerCase();
  return 'Выбрано ' + names.length + ' ' + plural(names.length, 'услуга', 'услуги', 'услуг');
}

function startCalculator() {
  const byId = id => document.getElementById(id);
  const pins = byId('pins');
  const list = byId('list');
  const lines = byId('lines');
  const day = byId('day');
  const period = byId('period');
  const send = byId('send');
  const selected = new Set();
  const more = byId('more-rug');
  const values = { ...initial };
  const controls = {};
  let slot, touched = false;

  function measure(key, title, value) {
    return `<input name="${key}" type="text" inputmode="decimal" aria-label="${title}"
      value="${decimal(value)}" required>`;
  }

  function counter(key, title) {
    return `<div class="counter">${title}
      <button type="button" data-count="${key}" data-step="-1" aria-label="Уменьшить количество ${title.toLowerCase()}">−</button>
      <output aria-live="off">${values[key]}</output>
      <button type="button" data-count="${key}" data-step="1" aria-label="Увеличить количество ${title.toLowerCase()}">+</button>
    </div>`;
  }

  function fields(id) {
    switch (id) {
      case 'floor':
        return '<div class="area">' + measure('area', 'Площадь квартиры, м²', values.area) + ' м²</div>' +
          '<select aria-label="Вид уборки" name="type">' + cleaning.map(([label], i) =>
            '<option value="' + i + '">' + label + '</option>').join('') + '</select>';
      case 'bed':
        return '<select aria-label="Стороны двуспального матраса" name="sides">' +
          '<option value="1">Одна сторона</option><option value="2">Обе стороны</option></select>';
      case 'sofa':
        return '<select aria-label="Форма дивана" name="corner">' +
          '<option value="0">Прямой</option><option value="1">Угловой</option></select>';
      case 'window': return counter('panes', 'Створок');
      case 'chairs': return counter('count', 'Стульев');
      case 'rug': return `<div class="dimensions">${measure('length', 'Длина ковра, м', initial.length)}
        × ${measure('width', 'Ширина ковра, м', initial.width)} м</div>`;
      default: return '';
    }
  }

  const rugLines = () => [...lines.querySelectorAll('.rug')];

  function addLine(id) {
    const line = document.createElement('div');
    line.className = 'line ' + id;
    const rugs = id === 'rug' && rugLines();
    const previous = rugs && rugs[rugs.length - 1];
    if (!previous) line.id = 'line-' + id;
    line.innerHTML = '<header><b>' + items[id].name + '</b><span></span>' +
      '<button type="button" class="remove" aria-label="Убрать из расчёта: ' + items[id].name + '">×</button></header>' +
      fields(id);
    const option = line.querySelector('select');
    if (option) option.value = values[option.name];
    line.querySelector('.remove').addEventListener('click', () => {
      const adjacent = line.nextElementSibling || line.previousElementSibling;
      if (id === 'rug' && rugLines().length > 1) {
        line.remove();
        rugLines()[0].id = 'line-rug';
        render();
      } else {
        toggle(id);
      }
      const alternative = list.closest('details').open ? controls[id].check : controls[id].pin;
      (adjacent ? adjacent.querySelector('.remove') : alternative).focus({ preventScroll: true });
    });
    if (previous) previous.after(line);
    else lines.append(line);
    return line;
  }

  function toggle(id) {
    const active = !selected.has(id);
    if (active) {
      selected.add(id);
      addLine(id);
    } else {
      selected.delete(id);
      if (id === 'rug') rugLines().forEach(line => line.remove());
      else byId('line-' + id).remove();
    }
    const { pin, check, art } = controls[id];
    pin.setAttribute('aria-pressed', active);
    check.setAttribute('aria-pressed', active);
    art?.classList.toggle('clean', active);
    render();
  }

  for (const [id, { name, x, y }] of Object.entries(items)) {
    const art = document.querySelector('[data-art="' + id + '"]');
    const pin = document.createElement('button');
    const check = document.createElement('button');
    pin.className = 'pin ' + id;
    pin.style.left = (x / 720 * 100) + '%';
    pin.style.top = (y / 656 * 100) + '%';
    const caption = document.createElement('span');
    caption.textContent = id === 'floor' ? 'Вся квартира' : name;
    pin.append(caption);
    check.className = 'check';
    check.textContent = name;
    for (const button of [pin, check]) {
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => toggle(id));
    }
    art?.addEventListener('click', () => toggle(id));
    controls[id] = { pin, check, art };
    pins.append(pin);
    list.append(check);
  }

  function readInputs(rugs) {
    const errors = [];
    function read(field, target, title) {
      const area = field.name === 'area';
      const n = dimension(field.value, area);
      if (n === null) {
        errors.push(area ? 'Укажите площадь от 15 до 400 м², можно с сотыми.' : title + ': от 0,05 до 10 м с шагом 0,05 м.');
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', 'errors');
      } else {
        target[field.name] = n;
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
    }
    if (selected.has('floor')) read(byId('line-floor').querySelector('input'), values);
    values.rugs = rugs.map((line, i) => {
      const title = rugs.length > 1 ? 'Ковёр ' + (i + 1) : 'Ковёр';
      line.querySelector('b').textContent = title;
      line.querySelector('.remove').setAttribute('aria-label', 'Убрать из расчёта: ' + title);
      const rug = {};
      for (const field of line.querySelectorAll('input')) {
        const label = title + ', ' + (field.name === 'length' ? 'длина' : 'ширина');
        field.setAttribute('aria-label', label + ', м');
        read(field, rug, label);
      }
      return rug;
    });
    const error = errors.join(' ');
    if (byId('errors').textContent !== error) byId('errors').textContent = error;
    return errors.length === 0;
  }

  function render() {
    const rugs = rugLines();
    const valid = readInputs(rugs);
    const bill = valid ? quote(selected, values) : null;
    const active = selected.size > 0;
    const ready = active && valid;
    more.hidden = !rugs.length;
    // Одно окно стоит дешевле выезда: в строке итога говорим, за что сумма, а состав читаем вслух.
    const minimum = ready && bill.minimum && !selected.has('rug');
    byId('selection').textContent = minimum ? 'Минимум за выезд' : selectionName(selected);
    byId('said').textContent = ready && bill.minimum ? bill.rows.filter(row => row.id).map(row => row.label).join(', ') : '';
    const total = byId('total');
    total.classList.toggle('amount', ready);
    total.textContent = ready ? money(bill.total) : active ? 'Проверьте размеры' : 'Уборка от ' + money(cleaning[0][1]) + '/м²';
    const jump = byId('jump');
    jump.href = active ? (valid ? '#order' : '#lines') : '#prices';
    jump.querySelector('span').textContent = active ? (valid ? 'К заявке' : 'Исправить') : 'Цены';

    const empty = byId('empty');
    empty.hidden = ready;
    empty.textContent = active ? 'Проверьте размеры ↑' : 'Выберите услуги в комнате ↑';
    empty.href = active ? '#lines' : '#room';
    byId('invoice').hidden = !ready;
    const details = byId('bill');
    details.textContent = '';
    if (ready) {
      let rugIndex = 0;
      for (const row of bill.rows) {
        const price = row.price ? money(row.price) : 'Бесплатно';
        if (row.id) {
          const line = row.id === 'rug' ? rugs[rugIndex++] : byId('line-' + row.id);
          line.querySelector('header span').textContent = price;
        }
        const label = document.createElement('dt');
        label.textContent = row.label;
        const cost = document.createElement('dd');
        cost.textContent = price;
        details.append(label, cost);
      }
      byId('amount').textContent = money(bill.total);
      byId('duration').textContent = bill.duration;
      byId('return').textContent = rugs.length ? returnDates(slot.day) : '';
      const text = messageFor(bill, slot);
      byId('message').textContent = text;
      send.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(text);
      send.removeAttribute('aria-disabled');
    } else {
      for (const price of lines.querySelectorAll('header span')) price.textContent = '…';
      byId('message').textContent = valid ? 'Здесь появится сообщение с вашим выбором.' : 'Исправьте значения в расчёте.';
      send.removeAttribute('href');
      send.setAttribute('aria-disabled', 'true');
    }
  }

  function fillOptions(select, options) {
    select.options.length = 0;
    for (const option of options) select.add(option);
  }

  function updateTime(userChange = false, sending = false) {
    touched = touched || userChange;
    const next = schedule(Date.now(), Number(day.value), Number(period.value));
    const changed = slot && (slot.day !== next.day || slot.period.label !== next.period.label);
    if (!slot || next.days[0] !== slot.days[0]) {
      fillOptions(day, next.days.map(d => new Option(week[new Date(d).getUTCDay()] + ', ' + dateText(d), d)));
    }
    const newPeriods = !slot || next.periods[0].label !== slot.periods[0].label;
    if (newPeriods) fillOptions(period, next.periods.map(p => new Option(p.label, p.hour)));
    if (Number(day.value) !== next.day) day.value = next.day;
    if (Number(period.value) !== next.period.hour) period.value = next.period.hour;
    if (userChange) byId('notice').textContent = '';
    else if (changed && (touched || sending)) byId('notice').textContent = 'Выбранное время уже недоступно. Проверьте новый день и время.';
    const refresh = !slot || changed || newPeriods;
    slot = next;
    if (refresh) render();
    return changed;
  }

  lines.addEventListener('input', event => { if (event.target.tagName === 'INPUT') render(); });
  lines.addEventListener('click', event => {
    const button = event.target.closest('[data-count]');
    if (!button) return;
    const { count, step } = button.dataset;
    values[count] = Math.min(999, Math.max(1, values[count] + Number(step)));
    button.parentElement.querySelector('output').textContent = values[count];
    render();
  });
  lines.addEventListener('change', event => {
    const field = event.target;
    if (field.tagName === 'SELECT') {
      values[field.name] = Number(field.value);
      render();
    }
  });
  more.addEventListener('click', () => {
    const line = addLine('rug');
    render();
    line.querySelector('input').focus();
  });
  day.addEventListener('change', () => updateTime(true));
  period.addEventListener('change', () => updateTime(true));
  send.addEventListener('click', event => {
    if (updateTime(false, true) || !send.hasAttribute('href')) event.preventDefault();
  });
  function checkTime() {
    updateTime();
    setTimeout(checkTime, Math.min(60000, 3600000 - (Date.now() - 1) % 3600000));
  }
  checkTime();
  document.querySelector('.workbench').hidden = false;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateTime(); });
  window.addEventListener('pageshow', () => updateTime());
  window.addEventListener('focus', () => updateTime());
}

if (typeof document !== 'undefined') startCalculator();
