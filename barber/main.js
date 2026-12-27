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

/* "want this one" under every photo; haircuts can also be changed in the form */
const SCISSORS = 'Удлинённая', noLook = s => s === 'Борода' || s === 'Под машинку' || s === 'Отец и сын';
chip($('#looks'), 'l', '', 'Решим на месте', true);
$$('.mosaic figure').forEach(f => {
  const name = f.querySelector('b').textContent, beard = name === 'Борода';
  const look = beard ? null : chip($('#looks'), 'l', name, name, false);
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pick want', textContent: 'Хочу такую' });
  b.setAttribute('aria-label', 'Хочу такую: ' + name);
  b.onclick = () => {
    if (beard) $('input[name=s][value="Борода"]').checked = true;
    else { look.checked = true; if (noLook(val('s').value)) $('input[name=s]').checked = true; }
    update(); (look || val('s')).focus({ preventScroll: true }); $('#zapis').scrollIntoView();
  };
  f.append(b);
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
/* Номер из примера переносится в заявку только по кнопке. */
function setGuard() {
  const n = $('input[name=g]:checked').value;
  $(`input[name=gf][value="${n}"]`).checked = true;
  const service = val('s').value;
  if (service === 'Борода' || service === 'Отец и сын') $('input[name=s]').checked = true;
  if (val('l').value === SCISSORS || (val('l').value === 'Фейд' && n > 1)) $('input[name=l]').checked = true;
  update();
}
$('.guards').addEventListener('change', showGuard);
$('#g-go').addEventListener('click', setGuard);

/* today and the next six days in Petropavl, whatever the visitor's time zone */
const HOURS = [10, 12, 14, 16, 18, 19, 20], CLOSE = 21;
const DAY = 86400000, ZONE = 5 * 3600000;
let calendar = '';
function updateDays(today, start) {
  const key = today + '/' + start;
  if (calendar === key) return;
  calendar = key;
  const previous = val('d');
  const focused = $('#days').contains(document.activeElement);
  const first = today + start * DAY;
  const chosen = previous ? Math.min(first + 6 * DAY, Math.max(first, Number(previous.value))) : today + DAY;
  $('#days').replaceChildren();
  for (let i = start; i < start + 7; i++) {
    const stamp = today + i * DAY, date = new Date(stamp);
    const label = `${['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][date.getUTCDay()]} ${date.getUTCDate()}.${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    chip($('#days'), 'd', String(stamp), (['Сегодня, ', 'Завтра, '][i] || '') + label, stamp === chosen).dataset.label = label;
  }
  if (focused) val('d').focus({ preventScroll: true });
}
HOURS.forEach(h => chip($('#times'), 't', h + ':00', h + ':00', h === 18));

const val = n => $(`#form input[name=${n}]:checked`);
function announce(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}
function update(keepNotice = false) {
  const s = val('s'), min = Number(s.dataset.min);
  const fits = h => h * 60 + min <= CLOSE * 60;
  const now = Date.now() + ZONE, today = Math.floor(now / DAY) * DAY;
  const soon = (now - today) / 60000 + 30;
  updateDays(today, HOURS.some(h => fits(h) && h * 60 >= soon) ? 0 : 1);
  const day = val('d');
  $$('input[name=t]').forEach(t => {
    const h = parseInt(t.value);
    const late = Number(day.value) === today && h * 60 < soon;
    t.parentElement.hidden = late;
    t.disabled = late || !fits(h);
  });
  if (val('t').disabled) $$('input[name=t]:not(:disabled)').pop().checked = true;
  if (!keepNotice) announce('#hint', HOURS.every(fits) ? '' : `Эта услуга дольше, поэтому последняя запись в ${HOURS.filter(fits).pop()}:00.`);
  const look = noLook(s.value) ? '' : val('l').value;
  $('#look-field').hidden = noLook(s.value);
  const guard = s.value !== 'Борода' && s.value !== 'Отец и сын' && look !== SCISSORS;
  $('#guard-field').hidden = !guard;
  $('#guard-field legend').textContent = s.value === 'Под машинку' ? 'Насадка' : 'Насадка по бокам';
  $$('input[name=gf]').forEach(input => {
    input.parentElement.hidden = look === 'Фейд' && input.value > 1;
    input.disabled = input.parentElement.hidden;
  });
  if (val('gf').disabled) $('input[name=gf]').checked = true;
  const n = val('gf').value;
  const style = !look ? '' : s.value === 'Стрижка и борода' ? ', стрижка ' + look.toLowerCase() : ` (${look.toLowerCase()})`;
  const line = `${s.value}${style}, ${val('b').value}, ${day.dataset.label} в ${val('t').value}` + (n && guard ? `, насадка №${n} (${mm(G[n][0])})` : '');
  $('#sum').textContent = money(Number(s.dataset.price));
  announce('#recap', line);
  $('#send').href = 'https://wa.me/77000000000?text=' + encodeURIComponent(`Здравствуйте! Хочу записаться в «Вихор»: ${line}. Это время свободно?`);
}
$('#form').addEventListener('change', () => { moved = false; update(); });
$('#form').addEventListener('submit', e => e.preventDefault());
showGuard(); update();

let moved = false;
function refresh(event) {
  const day = val('d').value, time = val('t').value;
  update(moved);
  if (day !== val('d').value || time !== val('t').value) {
    moved = true;
    event?.preventDefault();
  }
  if (moved) announce('#hint', 'Прежнее время уже недоступно. Проверьте новый день и время перед отправкой.');
}
$('#send').addEventListener('click', refresh);
setInterval(() => refresh(), 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
window.addEventListener('pageshow', () => refresh());

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); setTimeout(() => { e.target.style.transitionDelay = ''; }, 900); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.list li,.mosaic figure,.visit-text p').forEach(e => e.classList.add('reveal'));
  $$('.reveal').forEach((e, i) => { e.style.transitionDelay = i % 3 * 60 + 'ms'; io.observe(e); });
}
