(() => {
  'use strict';
  const $ = id => document.getElementById(id), all = (list, root = document) => [...root.querySelectorAll(list)];
  const WA = 'https://wa.me/77000000000?text=';
  const nice = text => text.replace(/\u00a0/g, ' ');
  const money = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₸';
  // Внутри телефона на главной кнопки «Все примеры» нет, место под неё не нужно.
  if (new URLSearchParams(location.search).has('t')) document.body.classList.add('v-telefone');

  // Цены живут только в разметке, здесь запоминаются как базовые (для легковой).
  const base = {}, priceEl = {};
  for (const el of all('[data-price]')) { priceEl[el.dataset.price] = el; base[el.dataset.price] = +el.textContent.replace(/\D/g, ''); }
  const works = all('input[name=work]'), plans = all('input[name=plan]'), signs = all('input[name=sym]');
  const byWork = Object.fromEntries(works.map(input => [input.value, input]));
  const workName = input => { const what = input.closest('label').querySelector('.what'), small = what.querySelector('small'); return `${what.querySelector('b').textContent}: ${small.dataset.was || small.textContent}`; };
  const CHECKS = ['diag', 'elektrika']; // работы, которые только ищут поломку
  const lower = text => text[0].toLowerCase() + text.slice(1);

  const car = () => { const on = document.querySelector('input[name=cls]:checked'); return { k: +on.value, name: on.nextElementSibling.textContent }; };
  const cost = key => Math.round(base[key] * car().k / 500) * 500;

  // Время сервиса: Петропавловск, UTC+5, на каких бы часах ни жил телефон. Часы работы читаются из подвала.
  const [OPEN, CLOSE] = $('chasy').textContent.match(/(\d+):00–(\d+):00/).slice(1).map(Number);
  const LAST = CLOSE - 1, LEAD = 30;
  const MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
  const WEEK = 'Воскресенье Понедельник Вторник Среда Четверг Пятница Суббота'.split(' ');
  const now = () => new Date(Date.now() + 5 * 3600e3), iso = date => date.toISOString().slice(0, 10);
  function days() {
    const start = now();
    return Array.from({ length: 6 }, (_, i) => {
      const date = new Date(start.getTime() + i * 864e5), week = date.getUTCDay();
      return { id: iso(date), name: ['Сегодня', 'Завтра'][i] || WEEK[week], date: `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`, sunday: !week };
    });
  }
  const freeHour = (id, hour) => { const n = now(); return id > iso(n) || id === iso(n) && hour * 60 >= n.getUTCHours() * 60 + n.getUTCMinutes() + LEAD; };

  const plan = () => plans.find(input => input.checked);
  const inPlan = () => (plan()?.dataset.in || '').split(' ').filter(Boolean);
  // Работа из набора отдельно не считается, но отметка сохраняется: снимут набор, и она вернётся.
  const chosen = () => works.filter(input => input.checked && !inPlan().includes(input.value));
  // В воскресенье сервис только выезжает на запуск, поэтому день открыт, если выбран один выезд.
  const onlyTrip = () => !plan() && byWork.zapusk.checked && chosen().every(input => ['zapusk', 'elektrika'].includes(input.value));
  const freeDay = d => (!d.sunday || onlyTrip()) && freeHour(d.id, LAST);

  let day = '', hour = 10, moved = false;
  let messageDate;
  function settle() {
    const was = day + '/' + hour, list = days();
    if (!list.some(d => d.id === day && freeDay(d))) {
      // По умолчанию ближайший рабочий день после сегодняшнего.
      day = (list.slice(1).find(d => !d.sunday && freeDay(d))).id;
    }
    // В воскресенье час не выбирают, поэтому и не двигаем.
    while (hour < LAST && !freeHour(day, hour) && new Date(day).getUTCDay()) hour++;
    return was !== day + '/' + hour;
  }
  function chip(name, value, text, small, checked, disabled) {
    const label = document.createElement('label'), input = document.createElement('input'), span = document.createElement('span');
    label.className = 'chip'; Object.assign(input, { type: 'radio', name, value, checked, disabled }); span.textContent = text;
    if (small) { const s = document.createElement('small'); s.textContent = small; span.append(' ', s); }
    label.append(input, span); return label;
  }
  let drawn = '';
  function drawTime() {
    const list = days(), hours = Array.from({ length: LAST - OPEN + 1 }, (_, i) => OPEN + i);
    const key = JSON.stringify([list.map(d => [d.id, freeDay(d)]), hours.map(h => freeHour(day, h)), day, hour, onlyTrip()]);
    if (key === drawn) return; drawn = key;
    const focus = ['day', 'hour'].find(name => document.activeElement?.name === name);
    $('days').replaceChildren(...list.map(d => chip('day', d.id, d.name, freeDay(d) ? d.date : d.sunday && !onlyTrip() ? 'только выезд' : 'уже закрыто', d.id === day, !freeDay(d))));
    $('hours').replaceChildren(...hours.map(h => chip('hour', h, h + ':00', '', h === hour, !freeHour(day, h))));
    if (focus) document.querySelector(`input[name=${focus}]:checked`)?.focus({ preventScroll: true });
  }

  const make = (tag, text, cls) => { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; return el; };
  const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  const words = id => $(id).value.trim().replace(/\s+/g, ' ');

  function update() {
    const { k, name: carName } = car(), set1 = plan(), inc = inPlan(), list = chosen(), sign = signs.filter(input => input.checked), own = words('f-what');
    for (const key in base) { const text = cost(key).toLocaleString('ru-RU'); if (priceEl[key].textContent !== text) priceEl[key].textContent = text; }
    const more = Math.round((k - 1) * 100), forCar = { Кроссовер: 'кроссовера', Внедорожник: 'внедорожника' }[carName];
    set('mult-note', more ? `Для ${forCar} считаем примерно на ${more}\u00a0% больше.` : 'Цены для легковой.');

    for (const input of works) {
      const on = inc.includes(input.value), label = input.closest('label'); input.disabled = on; label.classList.toggle('inc', on);
      const small = label.querySelector('small'); small.dataset.was ||= small.textContent;
      const text = on ? `входит в «${set1.dataset.acc}»` : small.dataset.was; if (small.textContent !== text) small.textContent = text;
    }

    // Признаки: не диагноз, а с какой проверки начать.
    const repair = Boolean(set1) || list.some(input => ![...CHECKS, 'zapusk'].includes(input.value));
    const answer = $('answer'); answer.hidden = !sign.length;
    if (sign.length) {
      const checks = [...new Set(sign.map(input => input.dataset.check))], names = [...new Set(sign.map(input => input.dataset.work))].filter(key => byWork[key].checked);
      const checkSum = names.reduce((sum, key) => sum + (key === 'diag' && repair ? 0 : cost(key)), 0);
      const price = checkSum ? `Проверка от ${money(checkSum)}` : names.length ? 'Диагностика бесплатно вместе с ремонтом' : '';
      const text = `Сначала ${checks.join('; ')}.` + (names.length ? ' Добавили проверку в заявку.' : '') + ' Цену ремонта назовём после осмотра.' + (names.includes('diag') && !repair ? ' Если ремонтируетесь у нас, диагностика бесплатная.' : '') + (byWork.zapusk.checked ? ' Выезд добавлен в заявку.' : '');
      const stuck = sign.some(input => input.dataset.work === 'elektrika') && !byWork.zapusk.checked;
      if (answer.dataset.text !== price + text + stuck) {
        answer.dataset.text = price + text + stuck; answer.replaceChildren(...(price ? [make('b', price)] : []), text);
        if (stuck) { const add = make('button', `Машина стоит? Добавить выезд, от ${money(cost('zapusk'))}`); add.type = 'button'; add.id = 'add-trip'; answer.append(add); }
      }
    } else answer.dataset.text = '';

    // Счёт
    const items = [];
    if (set1) items.push([`Набор «${set1.dataset.name}»`, cost(set1.value)]);
    // С ремонтом диагностика бесплатная, поэтому и в сумму не идёт.
    for (const input of list) items.push(input.value === 'diag' && repair ? ['Диагностика: бесплатно вместе с ремонтом', 0] : [workName(input), cost(input.value)]);
    const sum = items.reduce((total, item) => total + item[1], 0), any = items.length > 0, ready = any || sign.length > 0 || Boolean(own);
    // Выбрана одна проверка: её цена не должна выглядеть ценой ремонта.
    const onlyCheck = any && !set1 && list.every(input => CHECKS.includes(input.value)), repairLater = onlyCheck || sign.length > 0;
    const total = any ? 'от ' + money(sum) : ready ? 'после проверки' : '0\u00a0₸';
    $('bill').replaceChildren(...(any ? items : [[ready ? 'Мастер посмотрит и назовёт сумму' : 'Пока ничего не выбрано', 0]]).map(([text, price]) => {
      const row = make('p', '', 'row'); row.append(make('span', text), ' '); if (price) row.append(make('b', 'от ' + money(price))); return row;
    }));
    if (any && repairLater) { const row = make('p', '', 'row'); row.append(make('span', 'Ремонт, если понадобится'), ' ', make('b', 'после осмотра')); $('bill').append(row); }
    const dropped = works.filter(input => input.checked && inc.includes(input.value)).map(input => lower(workName(input)));
    if (dropped.length) $('bill').append(make('p', `Уже в наборе, второй раз не считаем: ${dropped.join(', ')}.`, 'small'));
    set('sum', total); set('sum-name', onlyCheck ? 'Итого за проверку' : 'Итого');
    set('sum-note', [`${carName}${more ? `, цены примерно на ${more}\u00a0% выше легковой` : ''}. ${onlyCheck ? 'Цену ремонта назовём после осмотра и пришлём в смете до начала работ.' : 'За работу, без запчастей. Точную сумму пришлём в смете до ремонта.'}`,
      byWork.diag.checked && !repair ? 'Если ремонтируетесь у нас, диагностика бесплатная.' : ''].filter(Boolean).join(' '));

    // День и час. Время могло уйти между проверками: сначала ставим ближайшее свободное.
    if (settle()) moved = true;
    drawTime();
    const d = days().find(x => x.id === day), trip = byWork.zapusk.checked;
    $('hours-box').hidden = d.sunday;
    set('zapis-h', onlyTrip() ? 'Когда выехать к вам' : 'Когда приехать');
    set('when-note', (moved ? 'Прежнее время недоступно, поставили ближайшее. ' : '') + (d.sunday ? 'В воскресенье только выезд на запуск, час согласуем в ответе.' : onlyTrip() ? 'Это пожелание: когда сможет выехать, мастер ответит в WhatsApp.' : 'Это пожелание: свободен ли бокс, мастер ответит в WhatsApp.'));
    const V = { Понедельник: 'в понедельник', Вторник: 'во вторник', Среда: 'в среду', Четверг: 'в четверг', Пятница: 'в пятницу', Суббота: 'в субботу', Воскресенье: 'в воскресенье' };
    const when = `${V[d.name] || d.name.toLowerCase()}, ${d.date}, ${d.sunday ? 'час согласуем' : `в\u00a0${hour}:00`}`;
    messageDate = iso(now());

    // Сообщение: в WhatsApp уходит ровно то, что написано на экране.
    const text = [`Машина: ${[carName.toLowerCase(), words('f-car')].filter(Boolean).join(', ')}`];
    if (sign.length || own) text.push('Что беспокоит: ' + [...sign.map(input => lower(input.value)), own].filter(Boolean).join(', '));
    if (any) text.push('Что сделать:', ...items.map(([label, price]) => price ? `– ${label}, от ${money(price)}` : `– ${label}`), `Предварительно: от ${money(sum)} за ${onlyCheck ? 'проверку' : 'работу'}`);
    else if (ready) text.push('С чего начать, подскажите, пожалуйста.');
    if (any && repairLater) text.push('Цену ремонта назовите, пожалуйста, после осмотра.');
    text.push('Когда удобно: ' + when);
    if (trip) text.push('Нужен выезд, адрес пришлю следующим сообщением.');
    if (words('f-name')) text.push('Имя: ' + words('f-name'));
    $('msg-body').replaceChildren(...text.map(line => make('p', line)));
    $('msg').hidden = !ready;
    const send = $('send'); set('send', ready ? 'Открыть заявку в WhatsApp' : 'Сначала выберите работу');
    if (ready) { send.href = WA + encodeURIComponent(all('p', $('msg')).map(p => nice(p.textContent)).join('\n')); send.target = '_blank'; send.rel = 'noopener'; }
    else { send.setAttribute('href', '#uslugi'); send.removeAttribute('target'); }

    // Нижняя полоса
    const count = items.length, word = count % 10 === 1 && count % 100 !== 11 ? 'работа' : count % 10 > 1 && count % 10 < 5 && (count < 10 || count > 20) ? 'работы' : 'работ';
    set('panel-name', !ready ? 'Отметьте, что сделать' : !any || onlyCheck ? 'Начнём с проверки' : set1 ? `«${set1.dataset.name}»${count > 1 ? ` и ещё ${count - 1}` : ''}` : `${count} ${word}`);
    set('panel-sum', any ? total : ''); $('panel').classList.toggle('empty', !ready);
  }

  // Полоса прячется, пока на экране сама запись.
  const zapis = $('zapis');
  function where() { const r = zapis.getBoundingClientRect(); $('panel').classList.toggle('away', r.top < innerHeight * .6 && r.bottom > 80); }
  addEventListener('scroll', where, { passive: true }); addEventListener('resize', where);

  const auto = new Set(); // работы, которые поставил признак, а не человек
  document.addEventListener('change', event => {
    const el = event.target;
    // Поле с текстом теряет фокус от нажатия на «Открыть заявку»: время здесь молча не двигаем.
    if (/^f-/.test(el.id)) return;
    moved = false;
    if (el.name === 'cls' || el.name === 'cls2') for (const other of all('.cls input')) other.checked = other.value === el.value;
    if (el.name === 'plan' && el.checked) for (const other of plans) if (other !== el) other.checked = false;
    if (el.name === 'work') auto.delete(el.value);
    if (el.name === 'sym') {
      const key = el.dataset.work, input = byWork[key];
      if (el.checked) { if (!input.checked) { input.checked = true; auto.add(key); } }
      else if (auto.has(key) && !signs.some(other => other.checked && other.dataset.work === key)) { input.checked = false; auto.delete(key); }
    }
    if (el.name === 'day') { day = el.value; hour = freeHour(day, hour) ? hour : OPEN; settle(); }
    else if (el.name === 'hour') hour = +el.value;
    else moved = settle();
    update();
  });
  $('zayavka').addEventListener('input', event => { if (/^f-/.test(event.target.id)) update(); });
  $('zayavka').addEventListener('submit', event => event.preventDefault());
  $('answer').addEventListener('click', event => {
    if (event.target.id !== 'add-trip') return;
    byWork.zapusk.checked = true; moved = settle(); update();
    answerFocus();
  });
  const answerFocus = () => { $('answer').tabIndex = -1; $('answer').focus({ preventScroll: true }); };
  const tick = () => {
    const changed = settle();
    if (changed) moved = true;
    if (changed || messageDate !== iso(now())) update();
    else drawTime();
    return changed;
  };
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  // Страница могла долго лежать открытой: если время ушло, сначала показываем новое.
  $('send').addEventListener('click', event => { if (tick()) { event.preventDefault(); $('days').scrollIntoView({ block: 'center' }); } });

  settle(); update(); where();
  addEventListener('pageshow', () => { update(); where(); });
})();
