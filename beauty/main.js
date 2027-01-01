document.documentElement.classList.add('js');

/* Услуги читаются из прайса и «Сборов к тою» (строки с data-id). Другого списка цен на странице нет. */
const uslugi = new Map([...document.querySelectorAll('[data-id]')].map(el => {
  const cena = el.querySelector('b').textContent;
  const imya = el.querySelector('.s-name, span').textContent;
  return [el.dataset.id, {
    id: el.dataset.id, imya, cena,
    nazv: el.dataset.tekst || imya,
    razdel: el.closest('.group')?.querySelector('h3').textContent || 'К тою',
    neskolko: 'neskolko' in el.dataset, // причёска вместе с макияжем: выбирают того, кто делает причёску
    mastera: el.dataset.mastera.split(', '),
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

/* расчёт записи: без обращений к странице */
const CHASY = { 0: [10, 16], 6: [9, 18] }; // пн–пт 9–20, сб 9–18, вс 10–16
const chasyDnya = wd => CHASY[wd] || [9, 20];
// Первая запись к открытию, дальше через два часа
const nachala = wd => [chasyDnya(wd)[0], 11, 13, 15, 17];
// seichas: минуты от полуночи, если день сегодняшний. Полчаса оставляем на ответ и дорогу.
const uspeet = (h, min, wd, seichas) => h * 60 + min <= chasyDnya(wd)[1] * 60 && (seichas === null || h * 60 >= seichas + 30);
const soobschenie = (u, master, den, vremya) => {
  const kto = !master ? 'мастер любой' : u.neskolko ? `причёску делает ${master}` : `мастер ${master}`;
  return `Здравствуйте! Хочу записаться в «Бирюзу»: ${u.nazv.toLowerCase()}, ${kto}, ${den} в ${vremya}. Подскажите, это время свободно?`;
};
/* конец расчёта */

/* талон записи */
const $ = id => document.getElementById(id);
const form = $('ticket');
const spisok = $('usluga');
const vybrano = name => form.querySelector(`input[name=${name}]:checked`);

const chip = (name, value, label, checked) => {
  const l = document.createElement('label');
  const span = document.createElement('span');
  span.textContent = label;
  l.append(Object.assign(document.createElement('input'), { type: 'radio', name, value, checked }), span);
  return l;
};
uslugi.forEach(u => {
  let gruppa = [...spisok.children].find(g => g.label === u.razdel);
  if (!gruppa) spisok.append(gruppa = Object.assign(document.createElement('optgroup'), { label: u.razdel }));
  gruppa.append(new Option(u.nazv, u.id));
});
spisok.value = 'lokony';

/* мастера только по выбранной услуге */
let mastera = '', bylOdin = false;
function obnovitMasterov(u) {
  const spisokImen = u.mastera.join();
  if (spisokImen !== mastera) {
    const byl = bylOdin ? '' : (vybrano('m')?.value || '');
    const ostalsya = u.mastera.includes(byl) ? byl : '';
    mastera = spisokImen;
    // Один мастер на услугу: выбирать не из кого, показываем сразу его.
    const odin = u.mastera.length === 1, box = $('master-chips');
    box.textContent = '';
    box.append(...(odin ? u.mastera : ['', ...u.mastera]).map(imya => chip('m', imya, imya || 'Любой мастер', odin || imya === ostalsya)));
    bylOdin = odin;
    if (byl !== ostalsya) return `Мастер ${byl} эту услугу не делает, ${odin ? 'её делает ' + u.mastera[0] : 'поставили любого'}. `;
  }
  return '';
}

/* сегодня и ещё семь дней по времени Петропавловска, где бы ни был посетитель */
const NED = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const vSalone = () => Date.now() + 5 * 3600e3;
const denSalona = () => Math.floor(vSalone() / 864e5);
const minutaSalona = () => Math.floor(vSalone() % 864e5 / 6e4);
let segodnya;
function obnovitDni() {
  const day = denSalona();
  if (day === segodnya) return false;
  segodnya = day;
  const box = $('day-chips'), focused = box.contains(document.activeElement);
  const previous = Number(vybrano('d')?.dataset.day);
  const chosen = previous >= day && previous <= day + 7 ? previous : day + 1;
  box.textContent = '';
  for (let i = 0; i <= 7; i++) {
    const d = new Date((day + i) * 864e5);
    const label = `${NED[d.getUTCDay()]} ${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const l = chip('d', label, i ? label : 'сегодня', day + i === chosen);
    l.firstChild.dataset.day = day + i;
    l.firstChild.dataset.wd = d.getUTCDay();
    box.append(l);
  }
  if (focused) vybrano('d').focus({ preventScroll: true });
  return Number.isFinite(previous) && previous !== chosen;
}
// Какие начала подходят услуге в этот день
const svobodno = (u, den) => {
  const wd = Number(den.dataset.wd), seichas = Number(den.dataset.day) === segodnya ? minutaSalona() : null;
  return nachala(wd).map(h => uspeet(h, u.min, wd, seichas));
};

let sostoyanie;
const snimok = () => {
  const u = uslugi.get(spisok.value), dni = [...form.querySelectorAll('input[name=d]')];
  return [denSalona(), svobodno(u, dni[0])].join();
};
function obnovit() {
  let zametka = obnovitDni() ? 'Прежняя дата уже прошла, проверьте новую. ' : '';
  const u = uslugi.get(spisok.value);
  zametka += obnovitMasterov(u);

  const dni = [...form.querySelectorAll('input[name=d]')];
  dni[0].disabled = !svobodno(u, dni[0]).includes(true);
  if (dni[0].disabled && dni[0].checked) {
    dni[1].checked = true;
    zametka += 'Сегодня уже не успеть, поставили завтра. ';
  }
  const den = vybrano('d'), wd = Number(den.dataset.wd);
  const mozhno = svobodno(u, den), chasy = nachala(wd);
  const vremena = [...form.querySelectorAll('input[name=t]')], prezhnee = vybrano('t').value;
  vremena.forEach((t, i) => {
    t.value = t.nextElementSibling.textContent = chasy[i] + ':00';
    t.disabled = !mozhno[i];
  });
  if (vybrano('t').disabled) vremena[mozhno.indexOf(true)].checked = true;
  const novoe = vybrano('t').value;
  if (novoe !== prezhnee) zametka += `Время ${prezhnee} не подходит, поставили ${novoe}. `;
  const [ot, doo] = chasyDnya(wd);
  $('chasy').textContent = zametka + (chasy.some(h => !uspeet(h, u.min, wd, null))
    ? `${{ 0: 'В воскресенье', 6: 'В субботу' }[wd] || 'В этот день'} работаем с ${ot}:00 до ${doo}:00, услуга должна закончиться до закрытия.` : '');
  sostoyanie = snimok();

  $('m-legend').textContent = u.neskolko ? 'Мастер по причёске' : 'Мастер';
  $('v-img').hidden = !u.img;
  if (u.img) $('v-img').src = u.img;
  $('v-name').textContent = u.nazv;
  $('v-cena').textContent = `${u.cena}, ${u.dlit.replaceAll(' ', '\u00a0')}`;
  $('price').textContent = Number(u.summa).toLocaleString('ru-RU');

  const kod = encodeURIComponent(soobschenie(u, vybrano('m').value, den.value, novoe));
  $('send').href = 'https://wa.me/77000000000?text=' + kod;
  // На экране ровно то, что уйдёт: primerka.js меняет название внутри encodeURIComponent.
  $('msg').textContent = decodeURIComponent(kod);
  return zametka !== '';
}
form.addEventListener('change', obnovit);
form.addEventListener('submit', e => { e.preventDefault(); $('send').click(); });
// Страница долго открыта: выбранный день или время могли пройти. Тогда отправку останавливаем и показываем новое время.
function osvezhit(event) {
  if (snimok() !== sostoyanie && obnovit() && event?.type === 'click') {
    event.preventDefault();
    $('chasy').scrollIntoView({ block: 'center' });
  }
}
setInterval(osvezhit, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) osvezhit(); });
window.addEventListener('pageshow', osvezhit);
$('send').addEventListener('click', osvezhit);

/* «Хочу такую» и «Записаться»: услуга уже выбрана, остаётся мастер, день и время */
document.querySelectorAll('[data-hochu]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  spisok.value = a.dataset.hochu;
  obnovit();
  $('vybor').focus({ preventScroll: true });
  form.scrollIntoView();
}));

/* название в примерке сменили: сообщение собирается заново */
new MutationObserver(obnovit).observe(document.querySelector('.wordmark'), { childList: true, characterData: true, subtree: true });

obnovit();
