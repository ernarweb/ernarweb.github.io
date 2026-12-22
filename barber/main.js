const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => n.toLocaleString('ru-RU');
function chip(box, name, value, label, checked) {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  Object.assign(i, { type: 'radio', name, value, checked }); s.textContent = label;
  l.append(i, s); box.append(l); return i;
}

/* services in the form come from the price list */
$$('.list li').forEach((li, k) => {
  const name = li.querySelector('b').textContent;
  const i = chip($('#svc'), 's', name, name, k === 0);
  i.dataset.min = li.dataset.min; i.dataset.price = li.dataset.price;
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pick', textContent: 'Выбрать' });
  b.setAttribute('aria-label', 'Выбрать: ' + name);
  b.onclick = () => { i.checked = true; update(); i.focus({ preventScroll: true }); $('#zapis').scrollIntoView(); };
  li.append(b);
});

/* clipper guards: hair grows about 0.35 mm a day */
const G = {
  0: [0.5, 'Почти кожа. Самый контрастный вариант, но отрастает заметнее всех.'],
  1: [3, 'Коротко, кожа ещё просвечивает. Хорошо для фейда.'],
  2: [6, 'Коротко, но без просветов у густых волос.'],
  3: [10, 'Аккуратно и не слишком коротко.'],
  4: [13, 'Мягко и спокойно, подойдёт под ножницы сверху.']
};
const mm = n => String(n).replace('.', ',') + ' мм';
chip($('#gform'), 'gf', '', 'Решим на месте', true);
Object.keys(G).forEach(n => chip($('#gform'), 'gf', n, `№${n}, ${mm(G[n][0])}`, false));
for (let i = 0; i < 48; i++) $('#hair').append(document.createElement('i'));
function showGuard() {
  const n = $('input[name=g]:checked').value, [len, text] = G[n];
  $$('#hair i').forEach((h, i) => h.style.setProperty('--h', len / 15 * (.94 + (i * 7 % 5) * .015)));
  $('#mm').textContent = mm(len);
  $('#g-text').textContent = text;
  $('#g-grow').textContent = `Через две недели будет около ${Math.round(len + 5)} мм.`;
  $('#g-go').textContent = 'Записаться с номером ' + n;
}
/* the guard picked above and the one in the form are the same choice */
function setGuard() {
  const n = $('input[name=g]:checked').value;
  $(`input[name=gf][value="${n}"]`).checked = true;
  if (val('s').value === 'Борода') $('input[name=s]').checked = true;
  update();
}
$('.guards').addEventListener('change', () => { showGuard(); setGuard(); });
$('#g-go').addEventListener('click', setGuard);

/* today and the next six days in Petropavl, whatever the visitor's time zone */
const HOURS = [10, 12, 14, 16, 18, 19, 20], CLOSE = 21;
const part = {};
new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Almaty', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' })
  .formatToParts(new Date()).forEach(p => { part[p.type] = Number(p.value); });
for (let i = part.hour < 19 ? 0 : 1, k = 0; k < 7; i++, k++) {
  const t = new Date(part.year, part.month - 1, part.day + i);
  const v = `${['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][t.getDay()]} ${t.getDate()}.${String(t.getMonth() + 1).padStart(2, '0')}`;
  chip($('#days'), 'd', v, (['Сегодня, ', 'Завтра, '][i] || '') + v, i === 1).dataset.today = i === 0 ? '1' : '';
}
HOURS.forEach(h => chip($('#times'), 't', h + ':00', h + ':00', h === 18));

const val = n => $(`#form input[name=${n}]:checked`);
function update() {
  const s = val('s'), min = Number(s.dataset.min);
  const fits = h => h * 60 + min <= CLOSE * 60;
  const free = h => fits(h) && !(val('d').dataset.today && h <= part.hour);
  if (!HOURS.some(free)) $('input[name=d][data-today=""]').checked = true;
  $$('input[name=t]').forEach(t => { t.disabled = !free(parseInt(t.value)); });
  if (val('t').disabled) $$('input[name=t]:not(:disabled)').pop().checked = true;
  $('#hint').textContent = HOURS.every(fits) ? '' : `Эта услуга дольше, поэтому последняя запись в ${HOURS.filter(fits).pop()}:00.`;
  $('#guard-field').hidden = s.value === 'Борода';
  const n = val('gf').value;
  const line = `${s.value}, ${val('b').value}, ${val('d').value} в ${val('t').value}` + (n && s.value !== 'Борода' ? `, насадка №${n} (${mm(G[n][0])})` : '');
  $('#sum').textContent = money(Number(s.dataset.price));
  $('#recap').textContent = line;
  $('#send').href = 'https://wa.me/77000000000?text=' + encodeURIComponent(`Здравствуйте! Хочу записаться в «Вихор»: ${line}. Это время свободно?`);
}
$('#form').addEventListener('change', update);
$('#form').addEventListener('submit', e => e.preventDefault());
showGuard(); update();

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); setTimeout(() => { e.target.style.transitionDelay = ''; }, 900); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.list li,.mosaic figure,.visit-text p').forEach(e => e.classList.add('reveal'));
  $$('.reveal').forEach((e, i) => { e.style.transitionDelay = i % 3 * 60 + 'ms'; io.observe(e); });
}
