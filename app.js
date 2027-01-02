const $ = (selector, root = document) => root.querySelector(selector);
const hero = $('.hero');
const sector = $('#sector');
const business = $('#business');
const clear = $('#clear');
const share = $('#share');
const phone = $('.phone');
const screen = $('.screen');
const examples = $('#primery');
const picker = $('.picker');
const rail = $('.rail');
const cards = [...rail.querySelectorAll('article')];
const ids = cards.map(card => card.dataset.id);
const desktop = matchMedia('(min-width: 900px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const personal = Boolean(clean(params.get('n')).trim());
const phrases = {
  beauty: 'У меня салон красоты',
  kosmetologiya: 'У меня кабинет косметолога',
  barber: 'У меня барбершоп',
  sto: 'У меня СТО',
  shinomontazh: 'У меня шиномонтаж',
  parts: 'У меня магазин автозапчастей',
  flowers: 'Я продаю цветы',
  dental: 'У меня стоматология',
  mebel: 'Я делаю мебель на заказ',
  shtory: 'Я делаю шторы и жалюзи',
  remont: 'Я ремонтирую технику',
  tancy: 'У меня студия танцев',
  deti: 'У меня детский центр',
  kursy: 'У меня языковая школа',
  otdelka: 'Я делаю потолки и ремонт',
  uborka: 'У меня клининг',
  avtoshkola: 'У меня автошкола',
  torty: 'Я пеку торты',
  banket: 'У меня банкетный зал',
  banya: 'У меня баня',
  fotostudiya: 'У меня фотостудия',
  other: '',
};

function clean(text) {
  // Без кавычек, скобок тегов, знаков направления текста, телефонов и адресов сайтов.
  const safe = String(text ?? '').replace(/(?!\u200d)[\p{Cc}\p{Cf}\p{Cs}\p{Pi}\p{Pf}\p{Zl}\p{Zp}"'`‚„＂＇<>@]/gu, '')
    .replace(/(?:\+?\d[\s().-]*){9,}|https?:\/\/|www\./gi, '');
  return Array.from(safe).slice(0, 40).join('');
}

function validSector(id) {
  return ids.includes(id) || id === 'other';
}

if (personal) {
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  document.head.append(robots);
  const headline = $('#headline');
  headline.classList.add('long');
  headline.textContent = ''; headline.append('Так может выглядеть', document.createElement('br'), 'ваш сайт');
}

let saved;
try { saved = history.state?.home; } catch {}
const fragment = location.hash.slice(1);
const requested = saved?.sector ?? params.get('s');
let selected = validSector(requested) ? requested : 'beauty';
const previousPreview = ids.includes(saved?.preview) ? saved.preview : 'beauty';
let preview = selected === 'other' ? previousPreview : selected;
let name = clean(saved?.name ?? params.get('n')).trim();
// Автопоказ в шапке не меняет порядок примеров. Явный выбор сохраняем отдельно.
const initialFirst = saved?.first ?? (personal || validSector(requested) ? selected : ids[0]);
let order = ids.map((_, index) => index);
let active = ids.indexOf(saved?.example ?? fragment);
if (active < 0) active = Math.max(0, ids.indexOf(initialFirst));
let stopped = Boolean(saved || location.hash || personal || params.has('s') || reduced.matches);
let saveTimer;

// Вертикальную позицию восстанавливает браузер. Сохраняем состояние этого же
// пункта истории, в том числе перед уходом из WebView без кэша страниц.
function remember() {
  clearTimeout(saveTimer);
  try {
    const home = { sector: selected, preview, name, first: ids[order[0]], example: ids[active] };
    history.replaceState({ ...history.state, home }, '');
  } catch { /* Некоторые встроенные браузеры запрещают запись в историю. */ }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(remember, 180);
}

function exampleURL(id) {
  return name && id === preview ? `${id}/?n=${encodeURIComponent(name)}` : `${id}/`;
}

function updateText() {
  sector.value = selected;
  $('#choice-text').textContent = sector.selectedOptions[0].textContent;
  $('#other').hidden = selected !== 'other';
  clear.hidden = !business.value;
  share.hidden = !name;
  $('#design-note').hidden = !name;
  const openLabel = name ? 'Открыть целиком' : 'Открыть этот пример';
  $('#open span').textContent = openLabel;
  phone.setAttribute('aria-label', openLabel);
  phone.href = $('#open').href = exampleURL(preview);
  cards.forEach((card, index) => {
    const id = ids[index];
    $('a', card).href = selected === id ? exampleURL(id) : `${id}/`;
  });
  const phrase = phrases[selected].replace(/(^| )(У|Я|на|и) /gu, '$1$2\u00a0');
  $('#message').textContent = name
    ? `Здравствуйте, Ернар! Хочу посмотреть макет сайта для\u00a0«${name}».${phrase && ` ${phrase}.`}`
    : `Здравствуйте, Ернар! ${phrase && `${phrase}. `}Хочу посмотреть макет сайта.`;
}

// Масштаб зависит только от ширины прозрачного окна. Размер документа
// внутри телефона всегда 390 × 833, независимо от панелей браузера.
let frame;
let frameTimer;
function scaleFrame() {
  screen.style.setProperty('--scale', screen.getBoundingClientRect().width / 390);
}
if ('ResizeObserver' in window) new ResizeObserver(scaleFrame).observe(screen);

function discardFrame() {
  clearTimeout(frameTimer);
  frame?.remove();
  frame = null;
}

function applyName() {
  if (!frame) return;
  try {
    const site = frame.contentWindow;
    if (typeof site.primerka !== 'function') return;
    site.primerka(name);
    clearTimeout(frameTimer);
    frame.classList.add('loaded');
  } catch { discardFrame(); }
}

function fitName() {
  if (!name) {
    discardFrame();
    return;
  }
  if (frame) {
    applyName();
    return;
  }
  scaleFrame();
  const next = document.createElement('iframe');
  next.title = 'Предпросмотр сайта с вашим названием';
  next.width = '390';
  next.height = '833';
  next.tabIndex = -1;
  next.setAttribute('aria-hidden', 'true');
  next.src = `${preview}/?t=1`;
  next.addEventListener('load', () => {
    if (frame === next) applyName();
  });
  frame = next;
  frameTimer = setTimeout(discardFrame, 25000); // медленный интернет: пример с картинками грузится долго
  screen.append(next);
}

let scene = $('.scene');
let poster = $('img', screen);
const sizes = scene.sizes;

function fitScene(image) {
  image.classList.toggle('legacy', image.naturalHeight > image.naturalWidth * 1.33);
}

// Если уменьшенной копии ещё нет, используем исходный рендер.
function fallbackScene(img) {
  if (img.srcset) img.removeAttribute('srcset');
}
scene.addEventListener('error', event => fallbackScene(event.currentTarget), { once: true });
scene.addEventListener('load', event => fitScene(event.currentTarget));
if (scene.naturalWidth) fitScene(scene);
if (scene.complete && !scene.naturalWidth) fallbackScene(scene);

function loadImage(src, responsive = false) {
  const image = responsive ? new Image(1500, 1895) : new Image(780, 1666);
  image.alt = '';
  return new Promise(resolve => {
    image.onload = () => resolve(image);
    image.onerror = () => {
      if (image.srcset) fallbackScene(image);
      else resolve(null);
    };
    if (responsive) {
      image.sizes = sizes;
      image.srcset = `${src.replace('scena/', 'scena/m/')} 1140w, ${src} 1500w`;
    }
    image.src = src;
  });
}

function loadPair(id) {
  return Promise.all([
    loadImage(`assets/scena/${id}.webp`, true),
    loadImage(`assets/ekran/${id}.webp`),
  ]);
}

function paintPair([nextScene, nextPoster]) {
  if (!nextScene || !nextPoster) return;
  const oldScene = scene;
  const oldPoster = poster;
  scene = nextScene;
  poster = nextPoster;
  scene.className = 'scene arrive';
  fitScene(scene);
  scene.onload = () => fitScene(nextScene);
  poster.className = 'arrive';
  oldScene.classList.remove('arrive');
  oldScene.classList.add('depart');
  oldPoster.after(poster);
  phone.append(scene);
  const finish = () => {
    oldScene.remove();
    oldPoster.remove();
  };
  if (reduced.matches) finish();
  else setTimeout(finish, 250);
}

let revision = 0;
async function choose(id, pair) {
  selected = id;
  const change = id !== 'other' && preview !== id;
  if (change) {
    preview = id;
    discardFrame();
  }
  hero.dataset.theme = preview;
  updateText();
  fitName();
  scheduleSave();
  if (!change) return;
  const version = ++revision;
  const images = pair ?? await loadPair(id);
  if (version === revision) paintPair(images);
}

// Один таймер на видимый первый экран. После любого действия автопоказ
// больше не возобновляется, даже если очередная пара ещё загружалась.
const rotation = ['sto', 'mebel', 'flowers', 'beauty'];
let step = 0;
let heroVisible = false;
let rotationTimer;
let cycle = 0;
function rotate() {
  const token = ++cycle;
  clearTimeout(rotationTimer);
  if (stopped || !heroVisible || document.hidden || step >= rotation.length) return;
  const id = rotation[step];
  // Следующая картинка грузится не вместе с первым экраном, а чуть позже.
  rotationTimer = setTimeout(async () => {
    const pair = await loadPair(id);
    if (token !== cycle || stopped || document.hidden || !heroVisible) return;
    if (!pair.every(Boolean)) return;
    step++;
    choose(id, pair);
    rotate();
  }, 3200);
}
function stop() {
  stopped = true;
  clearTimeout(rotationTimer);
}
for (const event of ['pointerdown', 'touchstart', 'focusin', 'keydown']) {
  document.addEventListener(event, stop, { capture: true, passive: true, once: true });
}
function checkPosition() {
  if (scrollY > 80) stop();
  if (stopped) window.removeEventListener('scroll', checkPosition);
}
window.addEventListener('scroll', checkPosition, { passive: true });
checkPosition();

sector.addEventListener('change', () => {
  stop();
  choose(sector.value);
  if (selected !== 'other') prioritize(selected);
});

// Длинное название в поле уменьшается. Пока в нём печатают, шрифт обычный: мелкий iPhone приближает.
function fitField() {
  business.style.fontSize = '';
  if (document.activeElement === business) return;
  let size = parseFloat(getComputedStyle(business).fontSize);
  while (size > 11 && business.scrollWidth > business.clientWidth) business.style.fontSize = `${size -= .5}px`;
}
business.addEventListener('blur', fitField);
business.addEventListener('pointerdown', () => { business.style.fontSize = ''; });
business.addEventListener('pointercancel', fitField);
window.addEventListener('resize', fitField);
document.fonts.ready.then(fitField);

function inputName() {
  stop();
  const value = clean(business.value);
  if (value !== business.value) {
    const cursor = clean(business.value.slice(0, business.selectionStart)).length;
    business.value = value;
    business.setSelectionRange(cursor, cursor);
  }
  const firstInput = !name;
  name = value.trim();
  if (firstInput && name && selected !== 'other') prioritize(selected);
  updateText();
  fitName();
  scheduleSave();
}
business.addEventListener('input', event => { if (!event.isComposing) inputName(); });
business.addEventListener('compositionend', inputName);
business.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing) business.blur();
});
// Открылась клавиатура: поле один раз поднимается к верху, чтобы под ним был виден телефон с названием.
business.addEventListener('focus', () => {
  const view = window.visualViewport;
  if (!view || !matchMedia('(pointer: coarse)').matches) return;
  // Ждём, пока клавиатура и собственная прокрутка iPhone остановятся, и только потом сдвигаем, один раз.
  const finish = () => {
    clearTimeout(settle);
    clearTimeout(limit);
    view.removeEventListener('resize', wait);
    view.removeEventListener('scroll', wait);
    business.removeEventListener('blur', finish);
  };
  const raise = () => {
    if (view.height > document.documentElement.clientHeight * .85) return;
    finish();
    const top = business.getBoundingClientRect().top - view.offsetTop;
    if (top > 24) window.scrollBy({ top: top - 14, behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  let settle;
  const wait = () => {
    clearTimeout(settle);
    settle = setTimeout(raise, 180);
  };
  const limit = setTimeout(finish, 2000);
  view.addEventListener('resize', wait);
  view.addEventListener('scroll', wait);
  business.addEventListener('blur', finish);
});
clear.addEventListener('pointerdown', event => event.preventDefault());
clear.addEventListener('click', () => {
  business.value = '';
  business.focus({ preventScroll: true });
  inputName();
});

// В ленте есть только один источник видео. При выходе из раздела
// отсоединяем его, чтобы остановить и воспроизведение, и загрузку.
let examplesVisible = false;
let movie;
function syncVideo() {
  const play = examplesVisible && !document.hidden && !reduced.matches;
  const clip = $('.clip', cards[active]);
  if (movie && play && movie.parentElement === clip) return;
  if (movie) {
    movie.pause();
    movie.removeAttribute('src');
    movie.load();
    movie.remove();
    movie = null;
  }
  if (!play) return;
  const video = document.createElement('video');
  movie = video;
  video.width = 720;
  video.height = 880;
  video.loop = video.playsInline = video.muted = video.defaultMuted = true;
  video.setAttribute('aria-hidden', 'true');
  video.poster = `assets/klip/${ids[active]}.webp`;
  video.src = `assets/klip/${ids[active]}.mp4`;
  clip.append(video);
  video.addEventListener('playing', () => video.classList.add('playing'));
  video.addEventListener('error', () => video.classList.remove('playing'));
  video.play().catch(() => {
    if (movie === video) {
      video.removeAttribute('src');
      video.load();
      video.remove();
      movie = null;
    }
  });
}

const tabs = cards.map((card, index) => {
  const button = document.createElement('button');
  button.textContent = $('h3', card).textContent;
  button.addEventListener('click', () => showExample(index));
  picker.append(button);
  const clip = document.createElement('div');
  clip.className = 'clip';
  const image = new Image(720, 880);
  image.loading = 'lazy';
  image.alt = '';
  image.addEventListener('error', () => {
    image.src = `assets/ekran/${ids[index]}.webp`;
  }, { once: true });
  image.src = `assets/klip/${ids[index]}.webp`;
  clip.append(image);
  card.prepend(clip);
  const link = $('a', card);
  link.className = 'button solid';
  link.append($('svg', $('#open')).cloneNode(true));
  link.setAttribute('aria-label', `Открыть пример — ${button.textContent}`);
  return button;
});

// Индексы карточек и кнопок постоянны. Меняется только их порядок в ленте.
function arrangeExamples(id) {
  const first = ids.indexOf(id);
  if (first < 0 || first === order[0]) return;
  order = [first, ...ids.map((_, i) => i).filter(i => i !== first)];
  picker.append(...order.map(i => tabs[i]));
  rail.append(...order.map(i => cards[i]));
}

function prioritize(id) {
  arrangeExamples(id);
  showExample(order[0], false);
}

function markExample(index, behavior = 'auto') {
  active = index;
  examples.dataset.theme = ids[index];
  cards.forEach((card, i) => {
    card.classList.toggle('current', i === index);
    $('a', card).tabIndex = i === index ? 0 : -1;
    tabs[i].setAttribute('aria-pressed', i === index);
    tabs[i].tabIndex = i === index ? 0 : -1;
  });
  if (!desktop.matches) {
    const tab = tabs[index];
    const left = tab.getBoundingClientRect().left - picker.getBoundingClientRect().left;
    const center = left + (tab.offsetWidth - picker.clientWidth) / 2;
    picker.scrollTo({ left: picker.scrollLeft + center, behavior });
  }
  syncVideo();
  scheduleSave();
}

function cardStep() {
  return cards[order[1]].getBoundingClientRect().left - cards[order[0]].getBoundingClientRect().left;
}
let destination = null;
let scrollTimer;
function showExample(index, animate = true) {
  const behavior = animate && !reduced.matches ? 'smooth' : 'auto';
  markExample(index, behavior);
  destination = null;
  if (desktop.matches) return;
  const left = order.indexOf(index) * cardStep();
  if (behavior === 'smooth' && Math.abs(left - rail.scrollLeft) > 1) destination = index;
  rail.scrollTo({ left, behavior });
}

function followRail() {
  if (desktop.matches) return;
  const step = cardStep();
  if (!step) return;
  const index = order[Math.max(0, Math.min(ids.length - 1, Math.round(rail.scrollLeft / step)))];
  if (active !== index) markExample(index, reduced.matches ? 'auto' : 'smooth');
}
rail.addEventListener('scroll', () => {
  clearTimeout(scrollTimer); // подпись и ролик меняются, когда лента остановилась: иначе сбивается свайп
  scrollTimer = setTimeout(() => {
    destination = null;
    followRail();
  }, 140);
}, { passive: true });
rail.addEventListener('pointerdown', () => { destination = null; });
rail.addEventListener('focusin', event => {
  const index = cards.indexOf(event.target.closest('article'));
  if (index >= 0 && index !== active) showExample(index, false);
});
examples.addEventListener('keydown', event => {
  const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!delta || event.altKey || event.ctrlKey || event.metaKey) return;
  if (!desktop.matches && ['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  showExample(order[(order.indexOf(active) + delta + order.length) % order.length], false);
  tabs[active].focus({ preventScroll: true });
});
desktop.addEventListener('change', () => showExample(active, false));

function copyButton(button, getValue, done) {
  const label = $('span', button);
  const initial = label.textContent;
  let timer;
  button.addEventListener('click', async () => {
    const value = getValue();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // WebView без разрешения на Clipboard API.
      const field = document.createElement('textarea');
      field.className = 'clipboard';
      field.readOnly = true;
      field.value = value;
      const previous = document.activeElement;
      document.body.append(field);
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, value.length);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      field.remove();
      previous?.focus({ preventScroll: true });
      if (!copied) {
        window.prompt(initial, value);
        return;
      }
    }
    clearTimeout(timer);
    label.textContent = done;
    timer = setTimeout(() => { label.textContent = initial; }, 2000);
  });
}
copyButton(share, () => `https://ernarweb.github.io/?s=${selected === 'other' ? preview : selected}&n=${encodeURIComponent(name)}`, 'Ссылка скопирована');
copyButton($('#copy-message'), () => $('#message').textContent, 'Текст скопирован');
$('#copy-message').hidden = false;

const floating = $('.floating');
let contactVisible = false;
function updateFloating() {
  const hide = contactVisible || document.activeElement === business;
  floating.setAttribute('aria-hidden', hide);
  floating.tabIndex = hide ? -1 : 0;
}
business.addEventListener('focus', updateFloating);
business.addEventListener('blur', updateFloating);

function observeSection(element, onChange) {
  const observer = new IntersectionObserver(entries => onChange(entries[entries.length - 1].isIntersecting));
  observer.observe(element);
}

// Нижняя граница наблюдения проходит через центр кнопки. Два соседних
// раздела дают сигнал при пересечении как начала, так и конца цены.
function observePrice() {
  const price = $('#cena');
  const next = $('#kak');
  const style = getComputedStyle(floating);
  const offset = parseFloat(style.bottom) + parseFloat(style.height) / 2;
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    floating.classList.toggle('on-price', visible.has(price) && !visible.has(next));
  }, { rootMargin: `0px 0px -${offset}px 0px` });
  observer.observe(price);
  observer.observe(next);
}

function enterSections() {
  if (reduced.matches || saved) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target;
      observer.unobserve(section);
      if (entry.boundingClientRect.top < 0 || reduced.matches) continue;
      section.querySelectorAll('[data-enter]').forEach((part, index) => {
        part.style.setProperty('--delay', `${index * 40}ms`);
        part.classList.add('entered');
      });
    }
  });
  document.querySelectorAll('section').forEach(section => observer.observe(section));
  window.addEventListener('pagehide', () => {
    observer.disconnect();
    document.querySelectorAll('.entered').forEach(part => part.classList.remove('entered'));
  }, { once: true });
}

function openFragment() {
  const index = ids.indexOf(location.hash.slice(1));
  if (index < 0) return;
  stop();
  showExample(index, false);
  examples.scrollIntoView({ block: 'start' });
}

business.value = name;
hero.dataset.theme = preview;
arrangeExamples(initialFirst);
examples.dataset.theme = ids[active];
document.documentElement.classList.add('ready');
updateText();
showExample(active, false);
if (preview !== 'beauty') {
  const initialVersion = revision;
  loadPair(preview).then(pair => { if (revision === initialVersion) paintPair(pair); });
}
fitName();
if (!saved) openFragment();
window.addEventListener('hashchange', openFragment);
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  remember();
  if (!link.matches('a[href^="#"]') || event.defaultPrevented || event.button ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  try { history.replaceState(history.state, '', link.hash); } catch {}
  target.scrollIntoView({ block: 'start' });
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}, true);
window.addEventListener('pagehide', () => {
  stop();
  remember();
  examplesVisible = false;
  syncVideo();
});
window.addEventListener('pageshow', event => {
  business.value = name;
  updateText();
  fitField();
  if (event.persisted) {
    const rect = examples.getBoundingClientRect();
    examplesVisible = rect.bottom > 0 && rect.top < document.documentElement.clientHeight;
  }
  syncVideo();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) remember();
  rotate();
  syncVideo();
});
reduced.addEventListener('change', () => {
  if (reduced.matches) stop();
  syncVideo();
});
const model = $('.model');
model.addEventListener('error', () => { model.hidden = true; });
if (model.complete && !model.naturalWidth) model.hidden = true;
if ('IntersectionObserver' in window) {
  observePrice();
  observeSection(hero, visible => { heroVisible = visible; rotate(); });
  observeSection(examples, visible => { examplesVisible = visible; syncVideo(); });
  observeSection($('#napisat'), visible => { contactVisible = visible; updateFloating(); });
  enterSections();
}
