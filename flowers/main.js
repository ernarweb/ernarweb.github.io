(function () {
  'use strict';

  const FIRST = 10, LAST = 22, LEAD = 120, CLOSE = 21, BUILD = 40, DOOR = 5;
  const months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
  const week = 'Воскресенье Понедельник Вторник Среда Четверг Пятница Суббота'.split(' ');
  const modes = [
    { pack: 'крафт', packMin: 5, travel: 60, rest: 0, how: 'Оставим цветы открытыми в крафте. Дома сразу поставьте их в воду.' },
    { pack: 'бумага, цветы закрыты', packMin: 10, travel: 45, rest: 15, how: 'Закроем цветы бумагой. Дома дайте им согреться в ней 15 минут.' },
    { pack: 'бумага в два слоя, цветы закрыты', packMin: 12, travel: 30, rest: 30, how: 'Закроем цветы белой бумагой и крафтом. Дома оставьте в упаковке на 30 минут, чтобы согрелись.' }
  ];
  const late = 'К прежнему времени уже не успеть, поставили ближайшее.';
  const money = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0₸';
  const degrees = t => (t < 0 ? '−' + -t : t > 0 ? '+' + t : '0') + ' °C';
  const clock = h => h + ':00';

  function wrapping(t, hour) {
    const index = t >= 5 ? 0 : t >= -14 ? 1 : 2;
    const m = modes[index];
    let start = Math.min(hour * 60 - DOOR - m.travel, CLOSE * 60) - BUILD - m.packMin;
    start -= start % 5;
    return { index, mode: m, start: Math.floor(start / 60) + ':' + ('0' + start % 60).slice(-2) };
  }

  // Все даты и часы в Петропавловске, независимо от часового пояса телефона.
  function schedule(now, day, hour) {
    const local = new Date(now + 5 * 3600e3);
    const minTime = local.getUTCHours() * 60 + local.getUTCMinutes() + LEAD;
    const days = [];
    for (let i = 0; i < 4; i++) {
      const d = new Date(local.getTime() + i * 864e5);
      const hours = [];
      for (let h = FIRST; h <= LAST; h++) {
        if (i || h * 60 >= minTime) hours.push(h);
      }
      days.push({
        id: d.toISOString().slice(0, 10),
        name: ['Сегодня', 'Завтра'][i] || week[d.getUTCDay()],
        short: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getUTCDay()],
        date: d.getUTCDate() + ' ' + months[d.getUTCMonth()],
        hours
      });
    }
    const first = days.find(d => d.hours.length);
    const selected = days.find(d => d.id === day && d.hours.length) || first;
    const chosen = selected.id === day && selected.hours.includes(hour) ? hour : selected.hours[0];
    return { days, first, selected, hour: chosen, moved: !!hour && (selected.id !== day || chosen !== hour) };
  }

  function order(item, slot, zone, card, words, temp, shop) {
    const sum = item.price + zone.price + card;
    const d = slot.selected;
    const when = d.name.toLowerCase() + ', ' + d.date + ', к ' + clock(slot.hour);
    const pack = wrapping(temp, slot.hour);
    const title = item.group === 'bunch' ? 'Букет «' + item.name + '»' : item.name;
    const lines = [
      'Здравствуйте, «' + shop + '». Хочу сделать заказ.',
      title + ', ' + money(item.price),
      'Доставка: ' + when + ', ' + zone.name + ', ' + money(zone.price)
    ];
    if (card) {
      const text = words.trim().replace(/\s+/g, ' ');
      lines.push('Открытка: ' + money(card) + (text ? ', текст: ' + text : ', текст пришлю'));
    }
    // Про бумагу и крафт пишем только у букетов и роз: коробки и корзины упаковывают иначе.
    if (item.group !== 'box') lines.push('Упаковка при ' + degrees(temp) + ': ' + pack.mode.pack + ', входит в цену');
    lines.push('Итого: ' + money(sum), 'Подтвердите, пожалуйста, наличие, время и сумму. Адрес пришлю следующим сообщением.');
    const message = lines.join('\n');
    return { sum, when, pack, message, url: 'https://wa.me/77000000000?text=' + encodeURIComponent(message) };
  }

  if (typeof document === 'undefined') {
    module.exports = { schedule, wrapping, order, money, late };
    return;
  }

  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const amount = el => Number(el.textContent.replace(/\D/g, ''));
  function set(id, text) {
    if ($(id).textContent !== text) $(id).textContent = text;
  }
  const brand = document.querySelector('.wordmark');
  const groups = ['bunch', 'rose', 'box'];
  const tabs = all('[data-group]');
  const items = {};
  const remembered = { bunch: 'b-stepnoy', rose: 'rose25', box: 'small' };
  // У товара одна исходная цена в HTML. Строки прайса работают и как кнопки выбора.
  all('[data-id]').forEach(el => {
    const id = el.dataset.id;
    const group = id.startsWith('b-') ? 'bunch' : id.startsWith('rose') ? 'rose' : 'box';
    let control = el;
    if (group !== 'bunch') {
      control = el.cloneNode(true);
      $(group).appendChild(control);
    }
    const img = el.querySelector('img');
    const name = el.querySelector('.item-name').textContent;
    const price = amount(el.querySelector('.price'));
    items[id] = {
      id, name, group, price, control,
      about: el.querySelector('.item-about, small').textContent,
      src: img ? img.getAttribute('src') : group === 'rose' ? 'assets/roses.jpg' : '',
      alt: img ? img.alt : 'Тёмно-красные розы крупным планом'
    };
    control.setAttribute('aria-label', name + ', ' + money(price));
    control.addEventListener('click', () => select(id));
    if (el !== control) el.addEventListener('click', () => {
      select(id);
      control.focus({ preventScroll: true });
      $('bukety').scrollIntoView({ block: 'start' });
    });
  });
  const bouquets = Object.keys(items).filter(id => items[id].group === 'bunch');
  let current, slot, moved = false, timeKey = '';

  function select(id) {
    current = items[id];
    const group = current.group;
    remembered[group] = id;
    groups.forEach(key => { $(key).hidden = key !== group; });
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.group === group)));
    Object.keys(items).forEach(key => items[key].control.setAttribute('aria-pressed', String(key === id)));
    $('photo').hidden = $('winter').hidden = group === 'box';
    $('bukety').classList.toggle('is-box', group === 'box');
    $('partial').hidden = group !== 'rose';
    $('prev').hidden = $('next').hidden = group !== 'bunch';
    $('pack-img').hidden = !current.src;
    if (current.src) {
      $('hero').alt = current.alt;
      $('hero').src = $('pack-img').src = current.src;
    }
    set('name', current.name);
    set('about', current.about);
    set('cost', money(current.price));
    update();
  }

  function step(delta) {
    select(bouquets[(bouquets.indexOf(current.id) + delta + bouquets.length) % bouquets.length]);
  }
  tabs.forEach(tab => tab.addEventListener('click', () => select(remembered[tab.dataset.group])));
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  $('photo').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let touch;
  $('photo').addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && e.target === $('hero') ? e.touches[0] : null;
  }, { passive: true });
  $('photo').addEventListener('touchend', e => {
    if (!touch || current.group !== 'bunch') return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  function chip(box, name, value, label, selected, date, disabled) {
    const wrap = document.createElement('label');
    const input = document.createElement('input');
    const span = document.createElement('span');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    input.disabled = !!disabled;
    input.checked = value === selected;
    span.textContent = label;
    if (date) {
      const small = document.createElement('small');
      small.textContent = date;
      span.appendChild(small);
    }
    wrap.appendChild(input);
    wrap.appendChild(span);
    $(box).appendChild(wrap);
  }

  function drawTime() {
    const key = [slot.days[0].id, slot.days[0].hours[0], slot.selected.id, slot.hour].join('/');
    if (timeKey === key) return;
    timeKey = key;
    const focus = document.activeElement && document.activeElement.name;
    $('days').textContent = $('hours').textContent = '';
    slot.days.forEach((d, i) => chip('days', 'day', d.id, i < 2 ? d.name : d.short,
      slot.selected.id, d.hours.length ? d.date : 'уже поздно', !d.hours.length));
    slot.selected.hours.forEach(h => chip('hours', 'hour', h, clock(h), slot.hour));
    if (focus === 'day' || focus === 'hour') {
      document.querySelector('input[name=' + focus + ']:checked').focus({ preventScroll: true });
    }
  }

  function update(next) {
    // При смене дня сохраняем выбранный час, если он ещё доступен.
    slot = next && next.days ? next : schedule(Date.now(), slot && slot.selected.id, slot && slot.hour);
    if (slot.moved) moved = true;
    drawTime();
    const input = document.querySelector('input[name=zone]:checked');
    const zone = { name: input.dataset.name, price: amount(input.nextElementSibling.querySelector('small')) };
    const card = $('card').checked ? amount(document.querySelector('[data-show=card]')) : 0;
    const temp = Number($('t').value);
    const shop = brand.textContent.trim();
    brand.classList.toggle('long', shop.length > 13);
    const result = order(current, slot, zone, card, $('card-text').value, temp, shop);
    const pack = result.pack, total = money(result.sum);
    const location = input.value === 'city' ? 'Город' : zone.name;
    $('card-field').hidden = !card;
    set('shipping', (input.value === 'city' ? 'с доставкой по городу' : 'с доставкой (' + zone.name + ')') + (card ? ' и открыткой' : ''));
    set('nearest', 'Ближайшее время ' + slot.first.name.toLowerCase() + ' к ' + clock(slot.first.hours[0]));
    set('t-out', degrees(temp));
    $('t').setAttribute('aria-valuetext', degrees(temp) + ', ' + pack.mode.pack);
    $('pack-pic').dataset.mode = pack.index;
    set('pack-why', pack.mode.how);
    set('start', (moved ? late + ' ' : '') + 'Чтобы успеть к ' + clock(slot.hour) + ', начнём собирать в ' + pack.start + '.');
    set('chosen', current.name);
    set('where', location + ' · ' + result.when + (card ? '. С открыткой' : ''));
    set('message', result.message);
    $('send').href = result.url;
    set('panel-name', current.name);
    ['total', 'panel-sum', 'sum'].forEach(id => set(id, total));
    set('status', (moved ? late + ' ' : '') + current.name + ', ' + total + ', ' + result.when);
    panel();
  }

  function panel() {
    const editing = document.activeElement === $('card-text');
    $('panel').hidden = editing || $('quote').getBoundingClientRect().bottom > 0 ||
      $('zayavka').getBoundingClientRect().top < window.innerHeight - 40;
  }
  $('zakaz').addEventListener('change', e => {
    const el = e.target;
    if (el.name === 'day' || el.name === 'hour') {
      moved = false;
      const day = el.name === 'day' ? el.value : slot.selected.id;
      const hour = el.name === 'hour' ? Number(el.value) : slot.hour;
      const next = schedule(Date.now(), day, hour);
      if (el.name === 'day' && next.selected.id === day) next.moved = false;
      update(next);
    } else update();
  });
  // «Ближайшее время» не только ведёт к доставке, но и выбирает его.
  $('nearest').addEventListener('click', () => {
    moved = false;
    update(schedule(Date.now()));
  });
  $('t').addEventListener('input', update);
  $('card-text').addEventListener('input', update);
  $('card-text').addEventListener('focus', panel);
  $('card-text').addEventListener('blur', panel);
  $('send').addEventListener('click', e => {
    update();
    if (slot.moved) {
      e.preventDefault();
      $('hours').scrollIntoView({ block: 'center' });
    }
  });
  document.documentElement.classList.add('js');
  select(remembered.bunch);
  new MutationObserver(() => update()).observe(brand, { childList: true, characterData: true, subtree: true });
  window.addEventListener('scroll', panel, { passive: true });
  window.addEventListener('resize', panel);
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  setInterval(update, 30000);
})();
