'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function setupMenu() {
  const bar = $('.bar');
  const button = $('.menu-button');
  const navigation = $('#navigation');
  const compact = matchMedia('(max-width: 960px)');

  function openMenu(open) {
    bar.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    if (open) $('a', navigation).focus();
  }

  function setLayout() {
    openMenu(false);
    button.hidden = !compact.matches;
  }

  setLayout();
  compact.addEventListener('change', setLayout);
  button.addEventListener('click', () => openMenu(!bar.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!button.contains(event.target)) openMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!bar.contains(event.target)) openMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && bar.classList.contains('open')) {
      openMenu(false);
      button.focus();
    }
  });
}

function setupSlides() {
  const slides = $$('.slides img');
  const dots = $$('.position i');
  const controls = $('.slide-controls');
  let current = 0;
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    current = (current + Number(button.dataset.move) + slides.length) % slides.length;
    slides.forEach((photo, i) => {
      photo.hidden = i !== current;
      dots[i].classList.toggle('active', i === current);
    });
    $('.question').textContent = slides[current].dataset.question;
  });
  controls.hidden = false;
}

// Возможные причины и действия, которые не требуют разборки устройства.
const guidance = {
  screen: [
    'Могли треснуть стекло или сам дисплей. Пятна и полосы часто означают, что повреждён дисплей.',
    'Не надавливайте на экран и не снимайте осколки. Если стекло крошится, прекратите пользоваться устройством.'
  ],
  battery: [
    'Аккумулятор мог износиться. Иногда заряд расходует приложение, которое постоянно работает в фоне.',
    'Если корпус разошёлся или аккумулятор вздулся, прекратите пользоваться устройством. Не заряжайте его, не давите на батарею и не прокалывайте её. Обратитесь в сервис.'
  ],
  port: [
    'Возможна проблема с кабелем, блоком питания или разъёмом зарядки.',
    'Отключите зарядку, если это безопасно. Осмотрите кабель на изломы. Не чистите разъём иглой и не заливайте внутрь жидкость.'
  ],
  power: [
    'Могли выйти из строя аккумулятор, кнопка питания или плата. Иногда устройство работает, но экран остаётся чёрным.',
    'Вспомните, что произошло перед выключением. Не пытайтесь включать устройство снова и снова. При нагреве или следах влаги не подключайте питание.'
  ],
  water: [
    'Жидкость может вызвать короткое замыкание, а со временем — коррозию контактов.',
    'Если это безопасно, отключите питание и выключите устройство. Не включайте и не заряжайте его. Не сушите феном, рис тоже не поможет. Как можно скорее обратитесь в сервис.'
  ],
  heat: [
    'Возможны перегрузка системы или неисправность аккумулятора.',
    'Прекратите пользоваться устройством. Если это безопасно, отключите зарядку и дайте ему остыть вдали от солнца. Не кладите его в холодильник.'
  ],
  cooling: [
    'Пыль может мешать отводу тепла. Ещё одна возможная причина — неисправный вентилятор.',
    'Выключите ноутбук, если это безопасно. Дайте ему остыть на твёрдой ровной поверхности. Не закрывайте вентиляционные отверстия.'
  ],
  sound: [
    'Звук мог переключиться на беспроводные наушники. Ещё одна причина — загрязнение или повреждение динамика.',
    'Если устройство исправно в остальном, проверьте громкость и настройки вывода звука. Не протыкайте сетку динамика.'
  ],
  camera: [
    'Камеру может закрывать чехол. После удара иногда выходит из строя сам модуль.',
    'Посмотрите, не закрыт ли объектив. Не давите на стекло камеры и не трогайте трещины.'
  ],
  touch: [
    'После падения может пострадать сенсорный слой экрана или его шлейф.',
    'Не давите на экран. Если планшет сам нажимает на кнопки, заблокируйте его, чтобы он случайно не ввёл неверный код.'
  ],
  keys: [
    'Могли повредиться контакты клавиатуры или шлейф, который соединяет её с платой.',
    'Не поддевайте клавиши. Если пролили жидкость, отключите питание и выключите ноутбук, если это безопасно. Не включайте и не заряжайте его.'
  ],
  blue: [
    'Причиной может быть сбой драйвера, оперативной памяти или накопителя.',
    'Если на экране виден код ошибки, запишите его. Не переустанавливайте систему и не форматируйте диск, если важны файлы.'
  ]
};

const number = value => value.toLocaleString('ru-RU');
const priceRange = ({low, high}) => number(low) + '–' + number(high) + ' ₸';

function duration({minHours, maxHours}) {
  // Для длинных работ считаем полные рабочие дни по восемь часов.
  const days = hours => Math.ceil(hours / 8);
  if (maxHours <= 8) return minHours + '–' + maxHours + ' ч';
  if (minHours < 8) return minHours + ' ч – ' + days(maxHours) + ' дн.';
  const [from, to] = [Math.floor(minHours / 8), days(maxHours)];
  return (from === to ? from : from + '–' + to) + ' дн.';
}

function sumRepairs(repairs) {
  const total = { low: 0, high: 0, minHours: 0, maxHours: 0 };
  for (const repair of repairs) {
    for (const key of Object.keys(total)) total[key] += repair[key];
  }
  return total;
}

function readPrices() {
  const table = $('.prices table');
  const rows = [...table.tBodies[0].rows];
  // Каждая колонка прайса задаёт свои поломки, суммы и часы.
  return [...table.tHead.rows[0].cells].slice(1).map((header, index) => {
    const repairs = [];
    for (const row of rows) {
      const cell = row.cells[index + 1];
      if (!cell.dataset.hours) continue;
      const [low, high] = cell.textContent.replace(/\s/g, '').split('–').map(Number);
      const [minHours, maxHours] = cell.dataset.hours.split('-').map(Number);
      const fault = row.dataset.fault;
      const [cause, advice] = guidance[fault === 'heat' && index === 2 ? 'cooling' : fault];
      repairs.push({fault, name: row.cells[0].textContent, low, high, minHours, maxHours, cause, advice});
    }
    return {name: header.textContent, repairs, model: '', selected: new Set()};
  });
}

function setupPrices(devices) {
  const filter = $('#price-device');
  const rows = $$('.prices tr');
  devices.forEach((device, index) => filter.add(new Option(device.name, index)));
  function showColumn(index) {
    filter.value = String(index);
    for (const row of rows) {
      const cell = row.cells[index + 1];
      for (const item of row.cells) item.classList.toggle('current', item === cell);
      row.classList.toggle('unavailable', row.hasAttribute('data-fault') && !cell.dataset.hours);
    }
  }
  filter.addEventListener('change', () => showColumn(Number(filter.value)));
  showColumn(0);
  $('.price-filter').hidden = false;
  $('.prices').classList.add('enhanced');
  return showColumn;
}

function makeFault(repair) {
  const row = document.createElement('div');
  row.className = 'fault';
  const label = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = 'fault';
  checkbox.value = repair.fault;
  const caption = document.createElement('span');
  caption.className = 'option';
  caption.textContent = repair.name;
  label.append(checkbox, caption);

  const finding = document.createElement('div');
  finding.className = 'finding';
  finding.id = 'tip-' + repair.fault;
  checkbox.setAttribute('aria-controls', finding.id);
  const cost = document.createElement('p');
  const time = document.createElement('span');
  time.textContent = duration(repair);
  cost.append('Примерно ' + priceRange(repair), time);
  const reason = document.createElement('p');
  reason.textContent = repair.cause;
  const now = document.createElement('p');
  const title = document.createElement('strong');
  title.textContent = 'Что делать сейчас?';
  now.append(title, ' ', repair.advice);
  finding.append(cost, reason, now);
  row.append(label, finding);
  return row;
}

function setupCalculator() {
  const devices = readPrices();
  const showColumn = setupPrices(devices);
  const examples = ['iPhone 13', 'Samsung Galaxy A54', 'Lenovo IdeaPad 3', 'iPad Air 5'];
  // Цены в таблице общие для всей категории: говорим об этом рядом с полем модели.
  const categories = ['iPhone', 'телефонов Android', 'ноутбуков', 'планшетов'];
  const model = $('#model');
  const issues = $('#issues');
  const quote = $('.quote');
  const request = $('#request');
  const fee = $('#fee').textContent;
  let device;

  function update(updateTotal = true) {
    const choices = device.repairs.filter(repair => device.selected.has(repair.fault));
    const hasChoice = choices.length > 0;
    const total = sumRepairs(choices);
    const price = hasChoice ? priceRange(total) : 'Выберите поломку';
    const time = hasChoice ? duration(total) : '';
    if (updateTotal) {
      quote.classList.toggle('ready', hasChoice);
      $('#total-label').textContent = hasChoice ? 'Примерно за работу и детали' : 'Примерная стоимость';
      $('#amount').textContent = price;
      $('#duration').textContent = hasChoice ? 'Срок — ' + time : '';
      $('#request span').textContent = hasChoice ? 'Написать в WhatsApp' : 'Спросить в WhatsApp';
    }

    const message = [
      'Здравствуйте! Хочу уточнить стоимость ремонта.',
      'Устройство: ' + device.name + '.',
      'Модель: ' + (device.model.trim().replace(/\.+$/, '') || 'не указана') + '.'
    ];
    if (hasChoice) {
      message.push('Что случилось: ' + choices.map(item => item.name.toLowerCase()).join(', ') + '.',
        'Работа и детали: примерно ' + price + '.',
        'Примерный срок: ' + time + (time.endsWith('.') ? '' : '.'),
        'При ремонте диагностика бесплатная, без ремонта — ' + fee + ' за устройство.');
    } else {
      message.push('Пока не знаю, что сломалось. Подскажите, как пройти диагностику?');
    }
    request.href = 'https://wa.me/77000000000?text=' + encodeURIComponent(message.join('\n'));
  }

  function chooseDevice(index) {
    device = devices[index];
    model.placeholder = 'Например, ' + examples[index];
    model.value = device.model;
    $('#model-hint').textContent = 'Цена примерная для всех ' + categories[index] + ', от модели она здесь не меняется. Модель попадёт в сообщение, и мастер уточнит стоимость.';
    const rows = device.repairs.map(repair => {
      const row = makeFault(repair);
      const selected = device.selected.has(repair.fault);
      $('input', row).checked = selected;
      $('.finding', row).hidden = !selected;
      if (selected) $('input', row).setAttribute('aria-describedby', $('.finding', row).id);
      return row;
    });
    issues.replaceChildren(...rows);
    showColumn(index);
    update();
  }

  $('.devices').addEventListener('change', event => chooseDevice(Number(event.target.value)));
  $('.prices .text-link').addEventListener('click', () => {
    if (matchMedia('(max-width: 960px)').matches) {
      const index = Number($('#price-device').value);
      $$('.devices input')[index].checked = true;
      chooseDevice(index);
    }
  });
  model.addEventListener('input', () => {
    device.model = model.value;
    update(false);
  });
  issues.addEventListener('change', event => {
    const input = event.target;
    const row = input.closest('.fault');
    if (input.checked) device.selected.add(input.value);
    else device.selected.delete(input.value);
    const finding = $('.finding', row);
    finding.hidden = !input.checked;
    if (input.checked) input.setAttribute('aria-describedby', finding.id);
    else input.removeAttribute('aria-describedby');
    update();
    if (input.checked && matchMedia('(max-width: 740px)').matches) {
      keepVisible(row);
    }
  });

  // Оставляем доступ к пояснению и фокусу над нижней панелью.
  function keepVisible(row) {
    const rect = row.getBoundingClientRect();
    const bottom = Math.min(window.innerHeight, quote.getBoundingClientRect().top) - 10;
    if (rect.bottom > bottom && rect.top > 12) {
      window.scrollBy({top: Math.min(rect.top - 12, rect.bottom - bottom), behavior: 'instant'});
    }
  }
  issues.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible') &&
        matchMedia('(max-width: 740px)').matches) keepVisible(event.target.closest('label'));
  });

  chooseDevice(Number($('input[name="device"]:checked').value));
  $('#calculator').hidden = false;
  $('.fallback').hidden = true;
}

setupCalculator();
setupSlides();
setupMenu();
