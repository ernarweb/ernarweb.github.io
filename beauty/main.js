document.documentElement.classList.add('js');

/* price list: the photo follows the row you point at or focus */
const img = document.getElementById('svc-img');
const rows = [...document.querySelectorAll('.group li')];
let swapTimer;
function show(li) {
  rows.forEach(r => r.classList.toggle('on', r === li));
  const src = li.dataset.img;
  if (!img || !src || img.getAttribute('src') === src) return;
  clearTimeout(swapTimer);
  img.style.opacity = 0;
  swapTimer = setTimeout(() => {
    const reveal = () => { img.style.opacity = 1; };
    img.addEventListener('load', reveal, { once: true });
    setTimeout(reveal, 800); // fallback if the load event never comes
    img.src = src;
    img.alt = 'Фото к услуге: ' + li.querySelector('span').textContent;
  }, 160);
}
rows.forEach(li => {
  li.addEventListener('mouseenter', () => show(li));
  li.addEventListener('focusin', () => show(li));
  li.addEventListener('click', () => show(li));
});

/* price list: "book" on a row picks that service in the ticket below */
rows.forEach(li => {
  const name = li.querySelector('span').textContent;
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pick', textContent: 'Записаться' });
  b.setAttribute('aria-label', 'Записаться: ' + name);
  b.addEventListener('click', () => {
    const all = [...document.querySelectorAll('#ticket input[name=s]')];
    if (!all.length) return;
    let inp = all.find(x => x.value === name);
    if (!inp) {
      const l = document.createElement('label');
      inp = Object.assign(document.createElement('input'), { type: 'radio', name: 's', value: name });
      inp.dataset.price = li.querySelector('b').textContent.replace(/\D/g, '');
      inp.dataset.min = li.dataset.min;
      const sp = document.createElement('span'); sp.textContent = name;
      l.append(inp, sp);
      all[0].closest('.chips').prepend(l);
    }
    inp.checked = true;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    inp.focus({ preventScroll: true });
    inp.closest('label').scrollIntoView({ block: 'center' });
  });
  li.append(b);
});

/* booking ticket: real days for the next week, times limited by opening hours */
const form = document.getElementById('ticket');
const days = document.getElementById('day-chips');
const price = document.getElementById('price');
const text = document.getElementById('wa-text');
// opening hours: Mon–Fri 9–20, Sat 9–18, Sun 10–16 (the service must end before closing)
const HOURS = { 0: [10, 16], 6: [9, 18] };
const open = day => HOURS[day] || [9, 20];

if (form && days && price && text) {
  const wd = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  // calendar date in Petropavl, whatever the visitor's time zone
  const [y, mo, da] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number);
  const now = new Date(y, mo - 1, da);
  days.replaceChildren();
  for (let i = 1; i <= 7; i++) {
    const d = new Date(now); d.setDate(now.getDate() + i);
    const label = `${wd[d.getDay()]} ${d.getDate()}.${d.getMonth() < 9 ? '0' : ''}${d.getMonth() + 1}`;
    const l = document.createElement('label');
    const inp = Object.assign(document.createElement('input'), { type: 'radio', name: 'd', value: label, checked: i === 1 });
    inp.dataset.wd = d.getDay();
    const sp = document.createElement('span'); sp.textContent = label;
    l.append(inp, sp); days.append(l);
  }

  const times = [...form.querySelectorAll('input[name=t]')];
  function limitTimes() {
    const d = form.querySelector('input[name=d]:checked');
    const [from, to] = open(Number(d && d.dataset.wd));
    const s = form.querySelector('input[name=s]:checked');
    const min = Number(s && s.dataset.min) || 60;
    times.forEach(t => {
      const h = parseInt(t.value, 10);
      t.disabled = h < from || h * 60 + min > to * 60;
    });
    const cur = times.find(t => t.checked);
    if (!cur || cur.disabled) {
      const first = times.find(t => !t.disabled);
      if (first) first.checked = true;
    }
  }

  function update() {
    const s = form.querySelector('input[name=s]:checked');
    const d = form.querySelector('input[name=d]:checked');
    const t = form.querySelector('input[name=t]:checked');
    if (!s || !d || !t) return;
    price.textContent = Number(s.dataset.price).toLocaleString('ru-RU');
    text.value = `Здравствуйте! Хочу записаться в «Бирюзу»: ${s.value.toLowerCase()}, ${d.value} в ${t.value}. Подскажите, это время свободно?`;
  }

  form.addEventListener('change', e => {
    if (e.target.name === 'd' || e.target.name === 's') limitTimes();
    update();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    update();
    window.open('https://wa.me/77000000000?text=' + encodeURIComponent(text.value), '_blank', 'noopener');
  });
  limitTimes();
  update();
}

/* entrances */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.group li, .hours div').forEach(el => el.classList.add('reveal'));
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
}
