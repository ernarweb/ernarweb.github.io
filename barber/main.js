const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.add('js');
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
  3: [10, 'Та самая троечка. Аккуратно и не слишком коротко.'],
  4: [13, 'Мягко и спокойно, подойдёт под ножницы сверху.']
};
const mm = n => String(n).replace('.', ',') + ' мм';
let guard = null;
for (let i = 0; i < 48; i++) $('#hair').append(document.createElement('i'));
function showGuard() {
  const n = $('input[name=g]:checked').value, [len, text] = G[n];
  $$('#hair i').forEach((h, i) => h.style.setProperty('--h', len / 15 * (.94 + (i * 7 % 5) * .015)));
  $('#mm').textContent = mm(len);
  $('#g-text').textContent = text;
  $('#g-grow').textContent = `Через две недели будет около ${Math.round(len + 5)} мм.`;
  $('#g-go').textContent = 'Записаться с номером ' + n;
}
$('.guards').addEventListener('change', () => { showGuard(); if (guard !== null) { guard = $('input[name=g]:checked').value; update(); } });
$('#g-go').addEventListener('click', () => { guard = $('input[name=g]:checked').value; update(); });

/* next seven days in Petropavl, whatever the visitor's time zone */
const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number);
for (let i = 1; i <= 7; i++) {
  const t = new Date(y, m - 1, d + i);
  const v = `${['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][t.getDay()]} ${t.getDate()}.${String(t.getMonth() + 1).padStart(2, '0')}`;
  chip($('#days'), 'd', v, i === 1 ? 'Завтра, ' + v : v, i === 1);
}
[10, 12, 14, 16, 18, 19, 20].forEach(h => chip($('#times'), 't', h + ':00', h + ':00', h === 18));

const val = n => $(`#form input[name=${n}]:checked`);
function update() {
  const s = val('s');
  $$('input[name=t]').forEach(t => { t.disabled = parseInt(t.value) * 60 + Number(s.dataset.min) > 21 * 60; });
  if (val('t').disabled) $$('input[name=t]:not(:disabled)').pop().checked = true;
  const usesGuard = guard !== null && s.value !== 'Борода';
  const line = `${s.value}, ${val('b').value}, ${val('d').value} в ${val('t').value}` + (usesGuard ? `, по бокам номер ${guard}` : '');
  $('#sum').textContent = money(Number(s.dataset.price));
  $('#recap').textContent = line;
  $('#wa').value = `Здравствуйте! Хочу записаться в «Вихор»: ${line}. Это время свободно?`;
}
$('#form').addEventListener('change', update);
$('#form').addEventListener('submit', e => {
  e.preventDefault(); update();
  window.open('https://wa.me/77000000000?text=' + encodeURIComponent($('#wa').value), '_blank', 'noopener');
});
showGuard(); update();

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.list li,.mosaic figure,.visit-text p').forEach(e => e.classList.add('reveal'));
  $$('.reveal').forEach((e, i) => { e.style.transitionDelay = i % 3 * 60 + 'ms'; io.observe(e); });
}
