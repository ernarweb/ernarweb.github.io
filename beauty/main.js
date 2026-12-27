document.documentElement.classList.add('js');

/* Услуги читаются из прайса и «Сборов к тою» (строки с data-id). Другого списка цен на странице нет. */
const uslugi = new Map([...document.querySelectorAll('[data-id]')].map(el => {
  const cena = el.querySelector('b').textContent;
  const imya = el.querySelector('.s-name, span').textContent;
  return [el.dataset.id, {
    id: el.dataset.id, imya, cena,
    tekst: (el.dataset.tekst || imya).toLowerCase(),
    summa: cena.replace(/\D/g, ''),
    dlit: el.querySelector('i').textContent,
    min: Number(el.dataset.min),
    img: el.dataset.img || '',
  }];
}));

/* лента на первом экране: цена и длительность из прайса */
document.querySelectorAll('.lenta [data-hochu]').forEach(a => {
  const u = uslugi.get(a.dataset.hochu);
  const li = a.closest('li');
  li.querySelector('b').textContent = u.cena;
  li.querySelector('i').textContent = u.dlit;
});

/* прайс на ноутбуке: фото той строки, на которую навели. Своего фото нет: только название */
const foto = document.querySelector('.services-photo');
const fotoImg = document.getElementById('svc-img');
const fotoImya = document.getElementById('svc-name');
const stroki = [...document.querySelectorAll('.group li')];
stroki.forEach(li => {
  const pokazat = () => {
    const u = uslugi.get(li.dataset.id);
    stroki.forEach(x => x.classList.toggle('on', x === li));
    foto.classList.toggle('bez', !u.img);
    if (u.img) fotoImg.src = u.img;
    fotoImya.textContent = u.imya;
  };
  li.addEventListener('mouseenter', pokazat);
  li.addEventListener('focusin', pokazat);
});

/* талон записи */
const $ = id => document.getElementById(id);
const form = $('ticket');
const chipy = $('svc-chips');
const esche = $('esche');
const CHASTO = ['lokony', 'vmeste', 'vse', 'zhen', 'muzh', 'manikyur'];

const chip = (name, value, label, checked) => {
  const l = document.createElement('label');
  const span = document.createElement('span');
  span.textContent = label;
  l.append(Object.assign(document.createElement('input'), { type: 'radio', name, value, checked }), span);
  return l;
};
[...uslugi.values()]
  .sort((a, b) => (CHASTO.indexOf(a.id) + 1 || 99) - (CHASTO.indexOf(b.id) + 1 || 99))
  .forEach(u => chipy.append(chip('s', u.id, u.id === 'vse' ? 'Всё к тою' : u.imya, u.id === CHASTO[0])));

/* список услуг: частые, все или свёрнут (когда услугу уже выбрали кнопкой выше) */
let vid = 'chastye';
function spisok(novyi) {
  vid = novyi;
  chipy.parentElement.classList.toggle('svernut', vid === 'svernut');
  chipy.querySelectorAll('label').forEach(l => {
    const i = l.firstChild;
    l.classList.toggle('spryatan', vid === 'chastye' && !CHASTO.includes(i.value) && !i.checked);
  });
  esche.textContent = { chastye: 'Показать все услуги', svernut: 'Выбрать другую услугу', vse: 'Свернуть список' }[vid];
  esche.setAttribute('aria-expanded', vid === 'vse');
}
esche.addEventListener('click', () => spisok(vid === 'vse' ? 'svernut' : 'vse'));

/* ближайшие семь дней по времени Петропавловска, где бы ни был посетитель */
const NED = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const denSalona = () => Math.floor((Date.now() + 5 * 3600e3) / 864e5);
let segodnya;
function obnovitDni() {
  const day = denSalona();
  if (day === segodnya) return false;
  segodnya = day;
  const box = $('day-chips'), focused = box.contains(document.activeElement);
  const previous = Number(vybrano('d')?.dataset.day);
  const chosen = previous > day && previous <= day + 7 ? previous : day + 1;
  box.replaceChildren();
  for (let i = 1; i <= 7; i++) {
    const d = new Date((day + i) * 864e5);
    const label = `${NED[d.getUTCDay()]} ${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const l = chip('d', label, label, day + i === chosen);
    l.firstChild.dataset.day = day + i;
    l.firstChild.dataset.wd = d.getUTCDay();
    box.append(l);
  }
  if (focused) vybrano('d').focus({ preventScroll: true });
  return Number.isFinite(previous) && previous !== chosen;
}

/* пн–пт 9–20, сб 9–18, вс 10–16; услуга должна закончиться до закрытия */
const CHASY = { 0: [10, 16], 6: [9, 18] };
const vybrano = name => form.querySelector(`input[name=${name}]:checked`);

function obnovit() {
  const moved = obnovitDni();
  const u = uslugi.get(vybrano('s').value);
  const den = vybrano('d');
  const [ot, doo] = CHASY[den.dataset.wd] || [9, 20];
  const vremena = [...form.querySelectorAll('input[name=t]')], prezhnee = vybrano('t').value;
  vremena[0].value = vremena[0].nextElementSibling.textContent = ot + ':00'; // первая запись к открытию, в воскресенье 10:00
  vremena.forEach(t => {
    const h = parseInt(t.value, 10);
    t.disabled = h < ot || h * 60 + u.min > doo * 60;
  });
  if (vybrano('t').disabled) (vremena.find(t => !t.disabled) || vremena[0]).checked = true;
  const novoe = vybrano('t').value, sdvig = novoe === prezhnee ? '' : `Время ${prezhnee} не подходит, поставили ${novoe}. `;
  $('chasy').textContent = (moved ? 'Прежняя дата недоступна. Проверьте новый день и время. ' : '') + sdvig + (vremena.some(t => t.disabled)
    ? `${{ 0: 'В воскресенье', 6: 'В субботу' }[den.dataset.wd] || 'В этот день'} работаем с ${ot}:00 до ${doo}:00, услуга должна закончиться до закрытия.` : '');

  $('v-img').hidden = !u.img;
  if (u.img) $('v-img').src = u.img;
  $('v-name').textContent = u.imya;
  $('v-cena').textContent = `${u.cena}, ${u.dlit.replaceAll(' ', '\u00a0')}`;
  $('price').textContent = Number(u.summa).toLocaleString('ru-RU');

  const kod = encodeURIComponent(`Здравствуйте! Хочу записаться в «Бирюзу»: ${u.tekst}, ${den.value} в ${vybrano('t').value}. Подскажите, это время свободно?`);
  $('send').href = 'https://wa.me/77000000000?text=' + kod;
  // На экране ровно то, что уйдёт: primerka.js меняет название внутри encodeURIComponent.
  $('msg').textContent = decodeURIComponent(kod);
  return moved;
}
form.addEventListener('change', obnovit);
form.addEventListener('submit', e => { e.preventDefault(); $('send').click(); });
function refreshDays(event) {
  if (denSalona() !== segodnya && obnovit()) event?.preventDefault();
}
setInterval(refreshDays, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDays(); });
window.addEventListener('pageshow', refreshDays);
$('send').addEventListener('click', refreshDays);

/* «Хочу такую» и «Записаться»: услуга уже выбрана, остаётся день и время */
document.querySelectorAll('[data-hochu]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  chipy.querySelector(`input[value="${a.dataset.hochu}"]`).checked = true;
  spisok('svernut');
  obnovit();
  $('vybor').focus({ preventScroll: true });
  form.scrollIntoView();
}));

/* название в примерке сменили: сообщение собирается заново */
new MutationObserver(obnovit).observe(document.querySelector('.wordmark'), { childList: true, characterData: true, subtree: true });

spisok('chastye');
obnovit();
