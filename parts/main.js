(() => {
'use strict';
const $ = id => document.getElementById(id);
const WA = 'https://wa.me/77000000000?text=';
const NB = '\u00a0';
const money = n => String(n).replace(/\B(?=(\d{3})+$)/g, NB) + NB + '₸';
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- Склад: цены и наличие записаны один раз, в разметке раздела #sklad ---------- */
const STOCK = [...document.querySelectorAll('#polki li')].map((li, id) => ({
  id, li,
  name: li.closest('ul').previousElementSibling.textContent,
  car: li.querySelector('span').textContent,
  price: +li.querySelector('b').textContent.replace(/\D/g, ''),
  shelf: li.querySelector('small').textContent === 'на полке',
}));

/* ---------- Часы работы и день привоза ---------- */
// Петропавловск живёт по UTC+5, какое бы время ни стояло на телефоне. Часы читаются из подвала, воскресенье выходной.
const [OPEN, CLOSE] = $('chasy').textContent.match(/(\d+):00–(\d+):00/).slice(1).map(Number);
const local = () => new Date(Date.now() + 5 * 3600e3);
const DAYS = ['', 'в\u00a0понедельник', 'во\u00a0вторник', 'в\u00a0среду', 'в\u00a0четверг', 'в\u00a0пятницу', 'в\u00a0субботу'];
const MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
// Заявку берут в работу сегодня, пока открыто, иначе в следующий рабочий день. Деталь приходит на рабочий день позже.
function arrival() {
  const now = local(), date = new Date(now), next = () => { do date.setUTCDate(date.getUTCDate() + 1); while (!date.getUTCDay()); };
  if (!now.getUTCDay() || now.getUTCHours() >= CLOSE) next();
  next();
  const when = Math.round((date - now) / 864e5) === 1 ? 'завтра' : DAYS[date.getUTCDay()];
  return { when, full: `${when}, ${date.getUTCDate()}\u00a0${MONTHS[date.getUTCMonth()]}` };
}
let come = arrival();
const place = r => r.shelf ? 'на полке' : 'привезём ' + come.when;

/* ---------- Словарь поиска ---------- */
// Машина: как пишут марку | как пишут модель
const CARS = {
  'Lada Granta': 'лада lada ваз|гранта granta', 'Toyota Camry': 'тойота тайота toyota|камри кемри camry',
  'Hyundai Accent': 'хендай хундай хендэ хундэ хюндай hyundai|акцент accent', 'Kia Rio': 'киа кия kia|рио rio',
  'VW Polo': 'фольксваген фольц фолькс volkswagen vw|поло polo', 'Chevrolet Cobalt': 'шевроле шеви chevrolet|кобальт cobalt',
  'Renault Logan': 'рено renault|логан logan', 'Nissan Qashqai': 'ниссан nissan|кашкай qashqai', 'Nissan X-Trail': 'ниссан nissan|xtrail',
  'Mitsubishi Outlander': 'митсубиси мицубиси митсубиши mitsubishi|аутлендер outlander',
  'Mazda CX-5': 'мазда mazda|cx5', 'Mazda 6': 'мазда mazda|mazda6', 'Skoda Octavia': 'шкода skoda|октавия octavia',
  'Skoda Rapid': 'шкода skoda|рапид rapid', 'Lexus RX': 'лексус lexus|rx',
};
const SUV = ['Nissan Qashqai', 'Nissan X-Trail', 'Mitsubishi Outlander', 'Mazda CX-5', 'Lexus RX'];
// Деталь: другие слова, которыми её называют
const KEYS = [
  [/^Колодки/, 'тормоза'], [/^Диск/, 'тормоза'], [/^Тормозная жид/, 'тормоза тормозуха'],
  [/^Масло/, 'моторное'], [/^Воздушный/, 'воздушка'], [/^Салонный/, 'салона салонник'],
  [/фильтр/, 'расходники'], [/^Свечи/, 'свечки расходники'], [/^Катушка/, 'бобина'], [/^Аккум/, 'акб батарея батарейка'],
  [/^Провода/, 'крокодилы прикурить прикуриватель кабель'], [/^Аморт/, 'стойка подвеска ходовая'], [/^(Шаровая|Стойка|Сайлент)/, 'подвеска ходовая'],
  [/^Стойка/, 'линк косточка'], [/^Наконечник/, 'рулевое'], [/^Помпа/, 'водяной насос охлаждение'], [/^Термостат/, 'охлаждение'], [/^Антифриз/, 'тосол охлаждающая жидкость охлаждение'],
  [/^Радиатор/, 'отопитель'], [/^Лампа/, 'лампочка свет'], [/^Щётки/, 'дворники'], [/^Незамерз/, 'омывайка омыватель стеклоомыватель'],
];
// Слова запроса, которые ничего не уточняют
const STOP = new Set('на для к в и с у от по за мне нам вас есть ли нужен нужна нужны нужно надо ищу купить куплю цена цены почем сколько стоит стоят какая какой запчасть запчасти деталь детали машина машину авто автомобиль здравствуйте привет салам добрый день скажите пожалуйста недорого дешево срочно оригинал аналог год года л литр литра литров шт штук штуки штука ач ah кл новые новый новая хочу под'.split(' '));
// Этого на складе нет, и на похожее слово заменять нельзя: «граната» это не «Гранта»
const ABSENT = new Set('граната гранаты шрус сальник сальники стартер генератор бампер фара фары капот крыло шина шины резина покрышки подшипник ступица рычаг рычаги тяга тяги прокладка глушитель стекло зеркало коврик коврики сцепление суппорт датчик трос тросик пружина пружины крестовина топливный бензиновый бензонасос компрессор турбина поршень кольца бу приора приору веста весту калина калину нива ниву ларгус солярис элантра туссан соната спортейдж серато церато сид королла corolla рав4 rav4 прадо пассат джетта гольф нексия матиз спарк круз лачетти авео дастер сандеро альмера лансер паджеро бмв bmw ауди audi мерседес mercedes форд ford опель opel газель уаз'.split(' '));
// Сам генератор или рычаг не продаём, эти слова годятся только вместе с «ремень», «сайлентблок»
const WEAK = new Set(['генератора', 'рычага', 'тяги']);

const norm = s => (' ' + s.toLowerCase().replace(/ё/g, 'е') + ' ')
  .replace(/[xх][\s-]*(trail|тр[еэ]йл)|икс?[\s-]*тр[еэ]йл/g, ' xtrail ').replace(/[cс][xх][\s-]*5(?!\d)/g, ' cx5 ')
  .replace(/(мазда|mazda)[\s-]*6(?!\d)/g, ' mazda mazda6 ').replace(/(^|\s)(rx|рх)[\s-]*(\d{3}\S*)?(?=\s)/g, ' rx ')
  .replace(/(\d)\s*[wвv][\s-]*(\d\d)/g, ' $1w$2 ').replace(/(dot|дот)[\s-]*4/g, ' dot4 ').replace(/(^|[^a-zа-я])[hн][\s-]*7(?!\d)/g, ' h7 ')
  .replace(/\s(19|20)\d\d\s*(г|год|года)?\.?(?=\s)/g, ' ').replace(/\s\d[.,]\d\s*(л|i)?(?=\s)/g, ' ').replace(/\s\d\d?\s*(кл|клапан\S*)(?=\s)/g, ' ')
  .replace(/(\d)([a-zа-я])(?![\dwх])/g, (m, a, b, at, all) => /\dw$/.test(m) || /\d[a-z]\d/.test(all.slice(at, at + 3)) ? m : a + ' ' + b);
const split = s => norm(s).split(/[^a-zа-я0-9]+/).filter(Boolean);
const stem = w => { const s = w.replace(/(ами|ями|ого|его|ыми|ими|ый|ий|ая|яя|ое|ее|ые|ие|ой|ей|ом|ем|ов|ев|ую|юю|ых|их|ам|ям|ах|ях|а|я|ы|и|о|е|у|ю|ь)$/, ''); return s.length >= 3 ? s : w; };
const ABSENT_STEM = new Set([...ABSENT].map(stem)); // «гранату» тоже не «Гранта»

for (const r of STOCK) {
  r.any = !CARS[r.car];
  r.words = new Set(split(r.name));
  for (const [re, more] of KEYS) if (re.test(r.name)) more.split(' ').forEach(w => r.words.add(w));
}
const vocab = new Set(STOCK.flatMap(r => [...r.words]));
const brands = {}, models = {};
for (const [car, line] of Object.entries(CARS)) {
  const [b, m] = line.split('|').map(x => x.split(' '));
  b.forEach(w => (brands[w] ||= []).push(car)); m.forEach(w => (models[w] ||= []).push(car));
}
const every = [...new Set([...vocab, ...Object.keys(brands), ...Object.keys(models)])];

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// Слово запроса -> слова склада: точно, по основе, по началу, с опечаткой
function resolve(w) {
  if (/^\d+$/.test(w)) return every.filter(t => t === w);
  const s = stem(w);
  const exact = every.filter(t => t === w || stem(t) === s || s.length > 4 && t.startsWith(s));
  if (exact.length || ABSENT.has(w) || ABSENT_STEM.has(s)) return exact;
  if (w.length > 1) { const begins = every.filter(t => t.startsWith(w)); if (begins.length) return begins; }
  const most = w.length > 6 ? 2 : w.length > 3 ? 1 : 0;
  let best = most, list = [];
  if (most) for (const t of every) {
    if (t.length < 4 || /\d/.test(t)) continue;
    const n = Math.min(distance(w, t), w.length > 4 && t.length > w.length ? distance(w, t.slice(0, w.length)) : 9);
    if (n < best) { best = n; list = [t]; } else if (n === best) list.push(t);
  }
  return list;
}
const LAYOUT = Object.fromEntries([..."qwertyuiop[]asdfghjkl;'zxcvbnm,."].map((c, i) => [c, 'йцукенгшщзхъфывапролджэячсмитьбю'[i]]));
const LATIN = [['shch', 'щ'], ['sch', 'щ'], ['zh', 'ж'], ['ch', 'ч'], ['sh', 'ш'], ['ya', 'я'], ['yu', 'ю'], ['ts', 'ц'], ...[...'abvgdezijklmnoprstufhyc'].map((c, i) => [c, 'абвгдезийклмнопрстуфхык'[i]])];
const translit = w => { let s = w; for (const [a, b] of LATIN) s = s.replaceAll(a, b); return s; };

const fits = (r, cars) => r.any ? !cars.length || !/кроссовер/.test(r.car) || cars.some(c => SUV.includes(c)) : cars.includes(r.car);

// Ответ: hits — детали, car — узнанная модель, skipped — непонятые слова
function lookup(text, chosen) {
  const words = split(text).filter(w => !STOP.has(w) && (w.length > 1 || /\d/.test(w)));
  if (!words.length) return { hits: split(text).some(w => w.length > 2) || !text && chosen ? list([], chosen) : [], car: '', words, empty: true };
  const parts = [], skipped = [], known = []; let cars = null, model = '';
  for (const w of words) {
    let found = resolve(w);
    if (!found.length && /^[a-z]+$/.test(w)) found = resolve(translit(w));
    if (!found.length) { skipped.push(w); continue; }
    const mine = found.filter(t => vocab.has(t)), of = [...new Set(found.flatMap(t => models[t] || brands[t] || []))];
    if (mine.length) parts.push({ words: mine, of });
    else { cars = cars ? cars.filter(c => of.includes(c)) : of; if (of.length === 1 && found.some(t => models[t])) model = of[0]; }
    known.push(w);
  }
  if (cars && cars.length === 1 && Object.values(models).some(m => m[0] === cars[0]) && model) model = cars[0];
  const bad = skipped.length && (skipped.some(w => ABSENT.has(w) || ABSENT_STEM.has(stem(w))) || !parts.length || !(cars || chosen) || skipped.some(w => /\d/.test(w)));
  return { hits: bad ? [] : list(parts, chosen, cars), car: model, cars, words, skipped: bad ? [] : skipped, known: known.length };
}
function list(parts, chosen, cars) {
  const has = (r, p, w) => p.words.some(t => r.words.has(t) && !(w && WEAK.has(t))) || p.of.includes(r.car);
  const set = cars || (chosen === 'x' ? [] : chosen ? [chosen] : null);
  return STOCK.filter(r => (!set || fits(r, set)) && parts.every(p => has(r, p)) && (!parts.length || parts.some(p => has(r, p, true))))
    .sort((a, b) => (set ? a.any - b.any : 0) || b.shelf - a.shelf || a.id - b.id);
}
// Запрос могли набрать, забыв переключить раскладку: «rjkjlrb» это «колодки»
function search(text, chosen) {
  const first = lookup(text, chosen);
  if (first.hits.length || !/[a-z]{3}/i.test(text)) return first;
  const second = lookup([...text.toLowerCase()].map(c => LAYOUT[c] || c).join(''), chosen);
  return second.hits.length && !second.empty ? second : first;
}

/* ---------- VIN ---------- */
const LOOKS = Object.fromEntries([...'АВЕКМНОРСТУХ'].map((c, i) => [c, 'ABEKMHOPCTYX'[i]]));
const cleanVin = s => [...s.toUpperCase().replace(/[\s-]/g, '')].map(c => LOOKS[c] || c).join('');
const isVin = s => /^[A-HJ-NPR-Z0-9]{17}$/.test(s);

/* ---------- Поиск на экране ---------- */
const q = $('q'), car = $('car'), out = $('results'), found = $('found'), none = $('none'), ask = $('ask'), more = $('more');
const SAMPLE = ['колодки передние гранта', 'масляный фильтр гранта', 'помпа гранта'], SHORT = 5;
[...new Set(STOCK.filter(r => !r.any).map(r => r.car))].forEach(c => car.append(new Option(c, c)));
car.append(new Option('Моей машины нет в списке', 'x'));
let all = false, guessed = false, action = null;

function row(r) {
  const li = el('li'); li.dataset.id = r.id;
  const nm = el('div', 'nm', r.name); nm.append(el('small', '', r.car));
  li.append(nm, el('b', 'pr', '~' + money(r.price)), el('span', r.shelf ? 'st yes' : 'st', place(r)), adder(r));
  return li;
}
function adder(r) {
  const b = el('button', 'add'); b.type = 'button'; b.dataset.add = r.id;
  b.addEventListener('click', () => {
    const was = b.getBoundingClientRect().top;
    picked.has(r.id) ? drop(r.id) : put(r.id, { r, n: 1 });
    // Бланк выше полок вырос: оставляем кнопку под пальцем
    const shift = b.getBoundingClientRect().top - was; if (shift) scrollBy({ top: shift, behavior: 'instant' });
  });
  paint(b); return b;
}
function paint(b) {
  const r = STOCK[b.dataset.add], on = picked.has(r.id);
  b.classList.toggle('on', on); b.textContent = on ? 'В заявке' : 'В заявку';
  b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? `В заявке: ${r.name}, ${r.car}. Убрать` : `В заявку: ${r.name}, ${r.car}`);
}
function show() {
  const text = q.value.trim(), vin = cleanVin(text);
  if (isVin(vin) && /\d/.test(vin)) {
    render([], '', 'Похоже на VIN. Впишем его в заявку, а деталь продавец подберёт по номеру.', 'Вписать VIN в заявку', () => { $('vin').value = vin; update(); go($('need')); });
    return;
  }
  const chosen = guessed ? '' : car.value;
  const res = search(text, chosen);
  // Машина названа в запросе: показываем её и в списке машин
  if (res.car || res.cars) { car.value = res.car; guessed = true; } else if (guessed) { car.value = ''; guessed = false; }
  if (text.length < 2 && !chosen) { render(SAMPLE.map(s => search(s).hits[0]), 'Например, на Lada Granta:'); return; }
  const name = car.value && car.value !== 'x' ? car.value : '';
  if (text && res.empty && !res.hits.length) { render([], '', 'Не поняли запрос. Напишите словами, например «масло» или «колодки гранта».'); return; }
  if (!res.hits.length) {
    render([], '', `«${text}»: в образце склада такого нет. Спросим у поставщика, а по VIN подберём точно вашу деталь.`,
      'Спросить и указать VIN', () => { const what = name && !res.car ? `${text}, ${name}` : text, key = 'q:' + what.toLowerCase(); if (!picked.has(key)) put(key, { ask: what, n: 1 }); go($('vin')); });
    return;
  }
  const n = res.hits.length;
  let head = `${plural(n, 'Нашлась', 'Нашлось', 'Нашлось')} ${n} ${plural(n, 'деталь', 'детали', 'деталей')}`;
  if (chosen === 'x') head = 'Подойдёт на любую машину. Остальное подберём по VIN';
  else if (name) head += ', ' + name;
  if (res.skipped && res.skipped.length) head += `. Не поняли: «${res.skipped.join(' ')}»`;
  render(res.hits, head);
}
function render(hits, head, text, label, act) {
  found.textContent = head; found.hidden = !head;
  const part = all ? hits : hits.slice(0, SHORT);
  out.replaceChildren(...part.map(row));
  none.hidden = !text; $('none-text').textContent = text || ''; ask.hidden = !label; ask.textContent = label || ''; action = act;
  more.hidden = part.length === hits.length; more.textContent = `Показать ещё ${hits.length - part.length}`;
}
const go = field => { field.focus({ preventScroll: true }); field.closest('.field').scrollIntoView({ block: 'center' }); };
q.addEventListener('input', () => { all = false; show(); });
car.addEventListener('change', () => {
  // Выбрали машину руками: из запроса убираем прежнюю, деталь остаётся
  if (guessed) q.value = q.value.replace(/(мазда|mazda)[\s-]*6(?!\d)|[cсs][xх][\s-]*5(?!\d)|[xх][\s-]*(trail|тр[еэ]йл)/gi, ' ').trim().split(/\s+/).filter(w => { const one = lookup(w); return !(one.cars && one.cars.length); }).join(' ');
  guessed = false; all = false; show();
});
ask.addEventListener('click', () => action && action());
more.addEventListener('click', () => { const at = out.children.length; all = true; show(); const b = out.children[at]?.querySelector('button'); if (b) b.focus({ preventScroll: true }); });
$('po-vin').addEventListener('click', () => go($('vin')));
document.querySelectorAll('.chips button:not([id])').forEach(b => b.addEventListener('click', () => { q.value = b.textContent; guessed = false; car.value = ''; all = false; show(); }));
$('find').addEventListener('submit', e => { e.preventDefault(); q.blur(); });
// Клавиатура телефона съедает полэкрана: поднимаем поиск под шапку, чтобы под ним были видны детали
q.addEventListener('focus', () => { if (matchMedia('(pointer: coarse)').matches) setTimeout(() => $('find').scrollIntoView({ block: 'start' }), 60); });

/* ---------- Заявка ---------- */
const picked = new Map(), rows = new Map();
function put(key, x) { picked.set(key, x); update(); }
function drop(key) { picked.delete(key); update(); }
function line(key, x) {
  const li = el('li'), name = x.r ? x.r.name : x.ask, nm = el('div', 'nm', name);
  nm.append(el('small', '', x.r ? x.r.car : 'спросим у поставщика'));
  const step = el('div', 'step'), minus = el('button', '', '−'), n = el('span'), plus = el('button', '', '+'), del = el('button', 'del', 'Убрать');
  minus.type = plus.type = del.type = 'button'; step.setAttribute('role', 'group'); step.setAttribute('aria-label', 'Количество: ' + name);
  minus.setAttribute('aria-label', 'На одну меньше: ' + name); plus.setAttribute('aria-label', 'На одну больше: ' + name); del.setAttribute('aria-label', 'Убрать: ' + name);
  minus.onclick = () => { if (x.n > 1) { x.n--; update(); } }; plus.onclick = () => { if (x.n < 20) { x.n++; update(); } };
  del.onclick = () => { const next = li.nextElementSibling || li.previousElementSibling; drop(key); next ? next.querySelector('.del').focus({ preventScroll: true }) : $('send-h').focus({ preventScroll: true }); };
  const sum = el('b', 'pr'); step.append(minus, n, plus); li.append(nm, sum, step, del);
  li.paint = () => { n.textContent = x.n; minus.disabled = x.n < 2; plus.disabled = x.n > 19; sum.textContent = x.r ? '~' + money(x.r.price * x.n) : 'цену скажем'; };
  return li;
}
$('send-h').tabIndex = -1;
const vinField = $('vin'), need = $('need'), send = $('send');
function vinState() {
  const v = cleanVin(vinField.value);
  if (!v) return { v: '', note: 'Есть в техпаспорте. Обычно это 17 знаков.' };
  if (/[IOQ]/.test(v)) return { bad: true, note: 'В VIN не бывает букв I, O и Q. Скорее всего, это 1 или 0.' };
  if (/[^A-Z0-9]/.test(v)) return { bad: true, note: 'В VIN только латинские буквы и цифры.' };
  if (v.length === 17 && !/\d/.test(v)) return { bad: true, note: 'В VIN есть и цифры. Проверьте по техпаспорту.' };
  if (v.length !== 17) return { bad: true, soft: v.length < 17, note: `Введено ${v.length} из 17 знаков.` };
  return { v, note: 'Все 17 знаков на месте.' };
}
let inside = false, tried = false;
function setText(id, value) {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
}
function update() {
  for (const [key, li] of rows) if (!picked.has(key)) { li.remove(); rows.delete(key); }
  for (const [key, x] of picked) { if (!rows.has(key)) { rows.set(key, line(key, x)); $('picked').append(rows.get(key)); } rows.get(key).paint(); }
  document.querySelectorAll('[data-add]').forEach(paint);

  const items = [...picked.values()], count = items.reduce((s, x) => s + x.n, 0), sum = items.reduce((s, x) => s + (x.r ? x.r.price * x.n : 0), 0), unpriced = items.some(x => x.ask);
  const vin = vinState(), words = need.value.trim().replace(/\s+/g, ' ');
  setText('vin-note', vin.note);
  const wrong = Boolean(vin.bad && (!vin.soft || tried));
  vinField.setAttribute('aria-invalid', wrong); $('vin-note').classList.toggle('bad', wrong);

  $('empty').hidden = items.length > 0; $('total').hidden = !sum;
  setText('total-name', unpriced ? 'Итого, остальное уточним' : 'Итого примерно');
  setText('sum', '~' + money(sum));

  const ready = items.length || vin.v || words;
  const msg = items.map((x, i) => `${i + 1}. ` + (x.r ? `${x.r.name}, ${x.r.car}${x.n > 1 ? ' × ' + x.n : ''}: ~${money(x.r.price * x.n)}, ${x.r.shelf ? 'на полке' : 'под заказ, привоз ' + come.full}` : `${x.ask}${x.n > 1 ? ' × ' + x.n : ''}: есть ли и сколько стоит?`));
  if (sum) msg.push(`Итого на сайте: ~${money(sum)}${unpriced ? ', остальное уточнить' : ''}`);
  if (!items.length) msg.push(vin.v ? 'Нужен подбор детали по VIN.' : 'Нужен подбор детали.');
  if (vin.v) msg.push('VIN: ' + vin.v);
  if (words) msg.push('Год, мотор, пожелания: ' + words);
  $('msg-body').replaceChildren(...msg.map(t => el('p', '', t)));
  $('msg-box').hidden = !ready;
  send.textContent = ready ? 'Открыть в WhatsApp' : vin.bad ? 'Проверить VIN' : 'Найти деталь';
  if (ready) { send.href = link(); send.target = '_blank'; send.rel = 'noopener'; } else { send.setAttribute('href', vin.bad ? '#vin' : '#q'); send.removeAttribute('target'); }

  $('pick-n').textContent = count ? `${NB}(${count})` : '';
  $('panel-text').textContent = `${count} ${plural(count, 'деталь', 'детали', 'деталей')}${sum ? ', ~' + money(sum) : ''}`;
  $('panel').hidden = !count || inside; document.body.classList.toggle('has-panel', !$('panel').hidden);
}
// В WhatsApp уходит ровно то, что написано на экране
const link = () => WA + encodeURIComponent([...$('msg').querySelectorAll('p')].map(p => p.textContent.replaceAll(NB, ' ')).join('\n'));
send.addEventListener('click', e => {
  if (vinState().bad) { e.preventDefault(); tried = true; update(); go(vinField); return; }
  if (send.getAttribute('href') === '#q') { e.preventDefault(); $('find').scrollIntoView({ block: 'start' }); q.focus({ preventScroll: true }); return; }
  // Страница могла лежать открытой с вчерашнего дня: день привоза считаем заново и, если он сменился, сначала показываем.
  const was = link(); tick(); send.href = link();
  if (was !== link()) { e.preventDefault(); $('msg').scrollIntoView({ block: 'center' }); }
});
vinField.addEventListener('input', () => { tried = false; update(); });
vinField.addEventListener('change', () => { vinField.value = cleanVin(vinField.value); tried = true; update(); });
need.addEventListener('input', update);
if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { inside = e.isIntersecting; update(); }, { rootMargin: '-80px 0px -90px' }).observe($('zayavka'));

/* ---------- Полки: раскрываются по нажатию, у каждой строки та же кнопка ---------- */
const shelves = () => STOCK.forEach(r => { r.li.querySelector('small').textContent = place(r); });
shelves();
for (const r of STOCK) { if (!r.shelf) r.li.classList.add('wait'); r.li.append(adder(r)); }
for (const d of document.querySelectorAll('#polki details')) {
  d.open = false;
  d.querySelector('summary').append(el('span', '', 'от ' + money(Math.min(...STOCK.filter(r => d.contains(r.li)).map(r => r.price)))));
}
document.querySelectorAll('.sklad-foto a').forEach(a => a.addEventListener('click', () => { document.querySelector(a.getAttribute('href')).open = true; }));

/* ---------- Открыто ли сейчас (время Петропавловска) ---------- */
function tick() {
  const now = local(), h = now.getUTCHours(), day = now.getUTCDay();
  $('clock').textContent = now.toISOString().slice(11, 16);
  $('open-now').textContent = day && h >= OPEN && h < CLOSE ? `открыто до ${CLOSE}:00` : 'закрыто, откроемся ' + (!day || day === 6 && h >= CLOSE ? 'в понедельник ' : '') + `в ${OPEN}:00`;
  $('now').hidden = false;
  const fresh = arrival();
  if (fresh.full === come.full) return;
  come = fresh; document.querySelectorAll('.results .st').forEach(st => { st.textContent = place(STOCK[st.parentNode.dataset.id]); }); shelves(); update();
}
tick(); setInterval(tick, 30000);

show(); update();
addEventListener('pageshow', e => { tick(); if (e.persisted || q.value) { show(); update(); } });
})();
