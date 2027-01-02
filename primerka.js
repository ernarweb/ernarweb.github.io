// Примерка: пример сайта с названием бизнеса посетителя. Адрес: /beauty/?n=Айгерим
// Работает и внутри телефона на главной: frame.contentWindow.primerka('Айгерим').
(() => {
  const BRANDS = {
    beauty: ['Бирюза', 'Бирюз[а-яё]*'], barber: ['Вихор', 'Вихор[а-яё]*'], sto: ['Ключ на 17', 'Ключ на 17'],
    parts: ['Артикул', 'Артикул[а-яё]*'], flowers: ['Полынь', 'Полын[а-яё]*'], dental: ['Эмаль', 'Эмал[а-яё]*'],
    mebel: ['Верстак', 'Верстак[а-яё]*'], remont: ['Отвёртка', 'Отвёртк[а-яё]*'], tancy: ['Счёт восемь', 'Счёт восемь'],
    deti: ['Кубарем', 'Кубарем'], otdelka: ['Ровно', 'Ровно'],
   
    avtoshkola: ['Первая передача', 'Перв[а-яё]* передач[а-яё]*'], torty: ['Сливки', 'Слив[а-яё]*'], fotostudiya: ['Полдень', 'Полд[а-яё]*'],
    shinomontazh: ['Кромка', 'Кромк[а-яё]*'],
    shtory: ['Полутень', 'Полутен[а-яё]*'],
    uborka: ['Свежо', 'Свежо'],
    banya: ['Поддай', 'Поддай'],
    banket: ['Жарық', 'Жарық'],
    kursy: ['Привет, мир', 'Привет, мир'],
    kosmetologiya: ['Ясно', 'Ясно'],
  };
  const id = location.pathname.split('/').filter(Boolean).find(part => BRANDS[part]);
  if (!id) return;
  const [brand, forms] = BRANDS[id];
  const quoted = new RegExp(`«${forms}»`, 'gi'), whole = new RegExp(`^(\\s*)${brand}(\\s*)$`, 'i'), start = new RegExp(`^${brand}(?=,|$)`, 'i');
  const clean = value => [...String(value || '').replace(/(?!\u200d)[\p{Cc}\p{Cf}\p{Cs}\p{Pi}\p{Pf}\p{Zl}\p{Zp}"'`‚„＂＇<>@]/gu, '').replace(/(?:\+?\d[\s().-]*){9,}|https?:\/\/|www\./gi, '').replace(/\s+/g, ' ').trim()].slice(0, 40).join('');
  const ATTRIBUTES = ['aria-label', 'data-msg', 'value', 'title', 'alt'];
  // Каждое место запоминается вместе с исходным текстом: название можно менять сколько угодно раз.
  const places = [], titul = document.title;
  // В примерке подвал не называет чужой бизнес вымышленным, а рассказ о самом имени примера меняет заголовок (data-svoe).
  const chestno = text => text
    .replace(/(?:Стоматология «[^»]*» вымышлена|«[^»]*»\s[—-]\sвымышленн[а-яё]+[^:]*):\s*название,\s*адрес/i, 'Адрес')
    .replace(/«Ровно» — демонстрационный сайт\./i, 'Демонстрационный сайт.')
    .replace(/Название(?: «[^»]*»| студии)?, адрес и телефон придуманы\./i, 'Адрес и телефон придуманы.');
  const swap = (text, name) => text.replace(quoted, () => `«${name}»`).replace(whole, (all, before, after) => before + name + after).replace(start, () => name);
  // Короткое название не рвётся между строками: пробелы неразрывные, после дефиса стоит запрет переноса.
  const glue = name => [...name].length > 16 ? name : name.replace(/ /g, '\u00a0').replace(/-/g, '-\u2060');
  function collect(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, node => /SCRIPT|STYLE/.test(node.parentNode.nodeName) ? 2 : 1);
    while (walker.nextNode()) { const node = walker.currentNode, text = node.data; if (swap(text, '\u0001') !== text || chestno(text) !== text) places.push({ node, text, bare: whole.test(text.replace(/[«»]/g, '')) }); }
    for (const element of root.querySelectorAll(ATTRIBUTES.map(name => `[${name}]`).join())) for (const attribute of ATTRIBUTES) {
      const text = element.getAttribute(attribute); if (text && swap(text, '\u0001') !== text) places.push({ element, attribute, text });
    }
  }
  // Казахских букв нет в шрифтах пяти примеров: для таких названий берётся близкий по рисунку шрифт.
  const KAZAKH = /[әғқңөұүһі]/i;
  const SPARE = {
    beauty: ['Cormorant', 500], flowers: ['Cormorant', 500], barber: ['Fira Sans Extra Condensed', 800], mebel: ['Montserrat', 600], tancy: ['Montserrat', 900],
  };
  function letters(name) {
    const spare = SPARE[id], needed = spare && KAZAKH.test(name);
    if (needed && !document.getElementById('spare')) {
      const link = document.createElement('link'); link.id = 'spare'; link.rel = 'stylesheet'; link.onload = () => document.fonts.load(`${spare[1]} 40px "${spare[0]}"`, 'Ққ' + name).then(() => { drawn(); fitAll(); }, () => {});
      link.href = `https://fonts.googleapis.com/css2?family=${spare[0].replace(/ /g, '+')}:wght@${spare[1]}&display=swap`; document.head.append(link);
    }
    for (const element of named()) element.style.fontFamily = needed ? `"${spare[0]}", sans-serif` : '';
  }
  // Элементы, где название набрано крупно: логотип, заголовок, подвал.
  let list; const named = () => list ||= [...new Set(places.filter(place => place.node && !place.node.parentElement.closest('.sr') && (place.bare || place.node.parentElement.closest('h1'))).map(place => place.node.parentElement.closest('h1') || place.node.parentElement))];
  // Ширина страницы, а не innerWidth: на телефоне innerWidth растёт вместе с вылезшим текстом.
  const page = () => document.documentElement.clientWidth;
  // Длинное название уменьшается, пока не поместится; шапка при этом не растёт.
  function fit(element) {
    element.style.fontSize = ''; const base = parseFloat(getComputedStyle(element).fontSize), title = element.nodeName === 'H1', head = !title && element.closest('header');
    if (title) for (const part of [element, ...element.querySelectorAll('span')]) if (!part.closest('.sr')) part.style.whiteSpace = document.documentElement.classList.contains('primerka') ? 'normal' : '';
    element.style.overflowWrap = ''; if (!title) element.style.whiteSpace = ''; let size = base;
    const right = () => { const range = document.createRange(); range.selectNodeContents(element); return Math.max(...[...range.getClientRects()].map(rect => rect.right), 0); };
    const wide = () => right() > page() - 12 || element.scrollWidth - element.clientWidth > Math.max(2, (element.slack || 0) + 2) && getComputedStyle(element).display !== 'inline' || head && (head.offsetHeight > head.normal + 2 || head.scrollWidth > head.clientWidth + 1) || title && element.offsetHeight > element.normal * 1.9;
    while (size > base * (title ? .6 : element.closest('footer,.foot') ? .3 : .55) && wide()) { size -= Math.max(.5, base * .04); element.style.fontSize = size + 'px'; }
    const over = () => right() > page() - 12 || element.scrollWidth > element.clientWidth + 2 || head && head.scrollWidth > head.clientWidth + 1;
    if (over()) { element.style.overflowWrap = 'anywhere'; if (!title) element.style.whiteSpace = 'normal'; }
    if (head && wide() && !over()) { element.style.fontSize = base * .84 + 'px'; if (over()) element.style.fontSize = size + 'px'; } // всё равно в две строки: пусть читается
  }
  const fitAll = () => {
    // Очень длинное слово без пробелов разрешаем переносить и в обычном тексте.
    const long = window.nazvanie !== brand && /\S{16,}/.test(window.nazvanie || '');
    for (const { node } of places) if (node?.parentElement && !named().includes(node.parentElement)) node.parentElement.style.overflowWrap = long ? 'anywhere' : '';
    named().forEach(fit);
  };
  // Плашка сверху честно говорит, что это примерка, и ведёт к Ернару.
  function strip(name) {
    // Плашка запоминается: после первой примерки она уже не начинается со слов «Демо-сайт».
    const old = strip.place ||= [...document.querySelectorAll('body *')].find(element => /^Демо-сайт/.test(element.textContent.trim()) && element.querySelector('a') && element.children.length < 4);
    if (!old) return;
    strip.was ||= old.innerHTML; old.innerHTML = strip.was; if (name === brand) return;
    const link = old.querySelector('a'); link.href = 'https://ig.me/m/ernar.web'; link.textContent = 'Хочу такой сайт';
    const text = document.createElement('span'); text.style.overflowWrap = 'anywhere'; text.textContent = `Примерка для «${name}». Телефон, адрес и цены ненастоящие. `; old.textContent = ''; old.append(text, link);
  }
  // Рисованный логотип танцев: вместо него название набирается крупно, слова не рвутся.
  function drawn() {
    const art = document.querySelector('.lettering'); if (!art) return;
    let word = document.getElementById('art-word'); const own = window.nazvanie !== brand;
    if (!word) { word = document.createElement('span'); word.id = 'art-word'; art.after(word); }
    art.style.display = own ? 'none' : ''; word.textContent = own ? window.nazvanie : ''; if (!own) return;
    let size = Math.min(page() * .15, 116);
    word.style.cssText = `display:block;width:94%;font:900 ${size}px/.94 Montserrat,Unbounded,sans-serif;letter-spacing:-.045em;text-transform:uppercase;transform:skewX(-8deg);transform-origin:0 100%;overflow-wrap:normal;word-break:normal;hyphens:none`;
    while (size > 20 && (word.offsetHeight > page() * .5 || word.scrollWidth > word.clientWidth)) word.style.fontSize = (size -= 1.5) + 'px';
    if (word.scrollWidth > word.clientWidth) word.style.overflowWrap = 'anywhere';
  }
  // Сообщения, которые пример собирает сам (заявка в WhatsApp), тоже с новым названием.
  // Страница может взять название из шапки: в заявку оно идёт с обычными пробелами.
  const native = window.encodeURIComponent, encode = value => native(window.nazvanie ? String(value).split(glue(window.nazvanie)).join(window.nazvanie) : value), mine = text => window.nazvanie && window.nazvanie !== brand ? String(text).replace(quoted, () => `«${window.nazvanie}»`) : text;
  // Готовая ссылка помнит исходный текст: при следующей смене названия она собирается из него.
  const coded = new Map(), key = code => code.replace(/'/g, '%27');
  window.encodeURIComponent = value => {
    if (typeof value !== 'string' || mine(value) === value) return encode(value);
    const code = encode(mine(value)); if (coded.size > 200) coded.clear(); coded.set(key(code), value); return code;
  };
  // Ссылки и поля с готовым текстом: исходный текст хранится, чтобы название можно было менять снова.
  const ready = new WeakMap(), made = new WeakMap();
  function renew(place, property) {
    const now = place[property], saved = made.get(place), was = saved && saved.now === now ? saved.was : now, next = mine(was);
    if (next !== now) place[property] = next;
    if (next !== was) made.set(place, { was, now: next });
  }
  function late() {
    const own = window.nazvanie && window.nazvanie !== brand;
    for (const link of document.querySelectorAll('a[href*="text="]')) {
      const saved = ready.get(link), from = saved && saved.now === link.href ? saved.was : link.href;
      const code = from.split('text=')[1].split('&')[0];
      let text = coded.get(key(code)); try { text ??= decodeURIComponent(code); } catch { continue; }
      if (text.replace(quoted, '') === text) continue;
      link.href = own || coded.has(key(code)) ? from.replace(/text=[^&]*/, () => 'text=' + encode(mine(text))) : from; ready.set(link, { was: from, now: link.href });
    }
    if (!window.nazvanie) return;
    for (const field of document.querySelectorAll('input[type=text],input[type=hidden],input:not([type]),textarea')) if (field !== document.activeElement) renew(field, 'value');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) if (!/SCRIPT|STYLE/.test(walker.currentNode.parentNode.nodeName)) nodes.push(walker.currentNode);
    for (const node of nodes) renew(node, 'data');
  }
  for (const type of ['input', 'change', 'click', 'submit']) document.addEventListener(type, () => { late(); setTimeout(late); }, true);
  window.primerka = value => {
    const name = clean(value) || brand, root = document.documentElement, prezhnee = window.nazvanie;
    if (!places.length) {
      collect(document.body);
      for (const element of named()) { element.normal = element.offsetHeight; element.slack = element.scrollWidth - element.clientWidth; const head = element.closest('header'); if (head) head.normal ||= head.offsetHeight; }
    }
    strip(name);
    for (const { node, element, attribute, text, bare } of places) {
      const svoe = node && node.parentElement?.dataset.svoe, now = name === brand ? text : svoe || swap(chestno(text), node && (!bare || node.parentElement?.closest('header,footer,.foot')) ? glue(name) : name); // своё название возвращается в исходном падеже
      node ? node.data = now : element.setAttribute(attribute, now);
    }
    document.title = name === brand ? titul : swap(titul, name).replace(new RegExp(`^${brand}(?=[\\s,:.]|$)`, 'i'), () => name);
    root.classList.toggle('primerka', name !== brand); window.nazvanie = name;
    // Название, которое в примере нарисовано или сокращено до буквы.
    const own = name !== brand, mono = document.querySelector('.mono'), mark = id === 'sto' && document.querySelector('.foot .mark');
    drawn();
    if (mono) mono.textContent = own ? ((name.match(/[\p{L}\p{N}]/u) || [...name])[0]).toUpperCase() : 'А';
    if (mark) mark.style.display = own ? 'none' : '';
    letters(name); fitAll(); late();
    if (prezhnee && prezhnee !== name) for (const link of document.querySelectorAll('a[href*="text="]')) link.href = link.href.replace(encode(`«${prezhnee}»`), () => encode(`«${name}»`));
    // Шрифт примера мог загрузиться позже: размер подбирается ещё раз.
    document.fonts.ready.then(() => { if (window.nazvanie === name && own) { drawn(); fitAll(); } });
    return name;
  };
  // Внутри телефона на главной (?t=1): без плашки и кнопки возврата, сверху место под скругление экрана.
  if (new URLSearchParams(location.search).has('t')) {
    const style = document.createElement('style'); style.textContent = '.nazad{display:none!important}html{overflow:hidden!important}*{animation-duration:.01ms!important;transition:none!important}#t-verh{height:38px}'; document.head.append(style);
    const old = [...document.querySelectorAll('body *')].find(element => /^Демо-сайт/.test(element.textContent.trim()) && element.querySelector('a') && element.children.length < 4); if (old) old.hidden = true, old.style.display = 'none';
    const top = document.createElement('div'); top.id = 't-verh'; let under = document.elementFromPoint(6, 6);
    while (under && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(under).backgroundColor)) under = under.parentElement;
    top.style.background = under ? getComputedStyle(under).backgroundColor : '#fff'; document.body.prepend(top);
  }
  if (/[?&](?:n=|t(?:=|&|$))/.test(location.search)) document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));
  const name = clean(new URLSearchParams(location.search).get('n'));
  if (name) window.primerka(name);
})();
