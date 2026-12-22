document.documentElement.classList.add('js');
const WA='https://wa.me/77000000000?text=';
const fmt=n=>n.toLocaleString('ru-RU');

// sample stock: approximate prices in tenge; s = on the shelf (true) or by order tomorrow (false)
const STOCK=[
  ['Колодки тормозные передние','Lada Granta',7500,true],['Колодки тормозные задние','Lada Granta',6500,true],['Масляный фильтр','Lada Granta',1800,true],['Воздушный фильтр','Lada Granta',2500,true],['Салонный фильтр, угольный','Lada Granta',3000,true],['Свечи зажигания, 4 шт.','Lada Granta',8000,true],['Катушка зажигания','Lada Granta',12000,true],['Термостат','Lada Granta',6000,true],['Ремень ГРМ с роликами, комплект','Lada Granta',16500,true],['Ремень генератора','Lada Granta',4000,true],['Помпа','Lada Granta',12000,false],['Радиатор печки','Lada Granta',18000,false],['Амортизатор передний','Lada Granta',16000,true],['Шаровая опора','Lada Granta',5500,true],['Наконечник рулевой тяги','Lada Granta',4500,true],
  ['Колодки тормозные передние','Toyota Camry',18500,true],['Масляный фильтр','Toyota Camry',3200,true],['Воздушный фильтр','Toyota Camry',4800,true],['Свечи иридиевые, 4 шт.','Toyota Camry',26000,false],['Стойка стабилизатора','Toyota Camry',6500,true],['Амортизатор передний','Toyota Camry',38000,false],['Термостат','Toyota Camry',14000,false],['Масло 0W-20, 4 л','Toyota Camry',19000,true],
  ['Колодки тормозные передние','Hyundai Accent',9500,true],['Масляный фильтр','Hyundai Accent',2200,true],['Ремень генератора','Hyundai Accent',4500,true],['Свечи зажигания, 4 шт.','Hyundai Accent',9000,true],['Катушка зажигания','Hyundai Accent',14000,false],['Стойка стабилизатора','Hyundai Accent',3500,true],['Сайлентблок рычага','Hyundai Accent',3500,true],['Цепь ГРМ, комплект','Hyundai Accent',55000,false],
  ['Колодки тормозные передние','Kia Rio',9500,true],['Колодки тормозные задние','Kia Rio',8500,true],['Диск тормозной передний, пара','Kia Rio',24000,true],['Масляный фильтр','Kia Rio',2200,true],['Салонный фильтр, угольный','Kia Rio',3500,true],['Цепь ГРМ, комплект','Kia Rio',58000,false],['Амортизатор задний','Kia Rio',17000,true],
  ['Колодки тормозные передние','VW Polo',10500,true],['Свечи зажигания, 4 шт.','VW Polo',11000,true],['Масляный фильтр','VW Polo',2600,true],['Помпа','VW Polo',21000,false],['Наконечник рулевой тяги','VW Polo',6500,true],
  ['Масляный фильтр','Chevrolet Cobalt',2000,true],['Колодки тормозные передние','Chevrolet Cobalt',8500,true],['Термостат','Chevrolet Cobalt',7500,false],
  ['Масляный фильтр','Renault Logan',2000,true],['Ремень ГРМ с роликами, комплект','Renault Logan',28000,true],
  ['Масляный фильтр','Nissan Qashqai',2800,true],['Колодки тормозные передние','Nissan X-Trail',14500,true],
  ['Масляный фильтр','Mitsubishi Outlander',2900,true],['Колодки тормозные передние','Mitsubishi Outlander',15500,false],
  ['Масляный фильтр','Mazda CX-5',3100,true],['Колодки тормозные передние','Mazda 6',15000,false],
  ['Масляный фильтр','Skoda Octavia',2800,true],['Колодки тормозные передние','Skoda Rapid',11000,true],
  ['Масляный фильтр','Lexus RX',3600,true],['Колодки тормозные передние','Lexus RX',22000,false],
  ['Масло 5W-40, 4 л, синтетика','любая легковая',14000,true],['Тормозная жидкость DOT-4, 1 л','любая',2800,true],['Лампа H7, пара','любая',3500,true],['Незамерзайка до −30, 5 л','любая',2500,true],['Аккумулятор 60 А·ч, 600 А','любая легковая',42000,true],['Аккумулятор 75 А·ч, 750 А','кроссовер, внедорожник',56000,true],['Антифриз до −45, 5 л','любая',9000,true],['Щётки стеклоочистителя зимние, пара','любая',7000,true],['Провода для прикуривания, 4 м','любая',6500,true]
];
const SYN={'гранта':'granta','гранты':'granta','камри':'camry','акцент':'accent','рио':'rio','поло':'polo','кобальт':'cobalt','логан':'logan','лада':'lada','тойота':'toyota','хендай':'hyundai','хундай':'hyundai','киа':'kia','фольксваген':'vw','volkswagen':'vw','ниссан':'nissan','митсубиси':'mitsubishi','мицубиси':'mitsubishi','мазда':'mazda','шкода':'skoda','лексус':'lexus','колодка':'колодки','свеча':'свечи','фильтра':'фильтр','акб':'аккумулятор','аккумулятора':'аккумулятор','масло':'масло','грм':'грм','диски':'диск','лампы':'ламп'};
const norm=t=>t.toLowerCase().replace(/ё/g,'е');
const rows=STOCK.map(([n,c,p,s],i)=>({i,n,c,p,s,h:norm(n+' '+c)}));
const picked=new Map();

const q=document.getElementById('q'),out=document.getElementById('results'),cnt=document.getElementById('find-n');
const STOP=new Set(['на','для','к','в','и','с']);
function search(v,all){
  const words=norm(v).split(/\s+/).filter(w=>w&&!STOP.has(w)).map(w=>SYN[w]||w).map(w=>/^[а-я]{5,}$/.test(w)?w.slice(0,-1):w);
  out.innerHTML='';
  if(!words.length){cnt.textContent='';return}
  const hits=rows.filter(r=>words.every(w=>r.h.includes(w)));
  cnt.textContent=hits.length?`найдено: ${hits.length}`:'';
  if(!hits.length){out.innerHTML='<li class="none">Такого в образце склада нет. Напишите в заявке ниже, подберём по VIN.</li>';return}
  (all?hits:hits.slice(0,8)).forEach((r,k)=>{
    const li=document.createElement('li');li.style.animationDelay=(k*50)+'ms';
    li.innerHTML=`<span class="nm">${r.n}<small>${r.c}</small></span><span class="pr">~${fmt(r.p)} ₸</span><span class="st ${r.s?'yes':''}">${r.s?'на полке':'привезём завтра'}</span><button type="button"></button>`;
    const b=li.querySelector('button');
    const paint=()=>{const on=picked.has(r.i);b.textContent=on?'В заявке':'В заявку';b.classList.toggle('added',on);b.setAttribute('aria-pressed',on)};
    b.addEventListener('click',()=>{picked.has(r.i)?picked.delete(r.i):picked.set(r.i,r);paint();renderPicked()});
    paint();out.appendChild(li);
  });
  if(!all&&hits.length>8){
    const li=document.createElement('li');li.className='none';
    const b=document.createElement('button');b.type='button';b.textContent=`Показать все: ${hits.length}`;
    b.addEventListener('click',()=>search(v,true));li.appendChild(b);out.appendChild(li);
  }
}
const findForm=document.querySelector('.find');
if(findForm)findForm.addEventListener('submit',e=>e.preventDefault());
if(q&&out&&cnt){
  q.addEventListener('input',()=>search(q.value));
  document.querySelectorAll('.marks-list button').forEach(b=>b.addEventListener('click',()=>{q.value=b.dataset.q;search(q.value);q.scrollIntoView({behavior:'smooth',block:'center'});q.focus({preventScroll:true})}));
  document.querySelectorAll('.chips button').forEach(b=>b.addEventListener('click',()=>{q.value=b.dataset.q;search(q.value);q.focus()}));
}

// request list and WhatsApp message
const pl=document.getElementById('picked');
function renderPicked(){
  if(!pl)return;
  const n=picked.size,num=document.getElementById('pick-n'),go=document.getElementById('go-req');
  if(n){const nf=document.getElementById('need');if(nf)nf.setCustomValidity('')}
  if(num)num.textContent=n?`\u00a0(${n})`:'';
  if(go)go.innerHTML=n?`<a class="btn" href="#zayavka">Оформить заявку: ${n}</a>`:'';
  pl.innerHTML='';
  if(!picked.size){pl.innerHTML='<li class="empty">Добавьте детали из поиска выше или просто опишите, что нужно.</li>';return}
  picked.forEach(r=>{
    const li=document.createElement('li');li.innerHTML=`<span>${r.n}, ${r.c}</span><button type="button" aria-label="Убрать: ${r.n}">×</button>`;
    li.querySelector('button').addEventListener('click',()=>{picked.delete(r.i);renderPicked();if(q)search(q.value)});
    pl.appendChild(li);
  });
}
const form=document.getElementById('cells');
if(form)form.addEventListener('submit',e=>{
  e.preventDefault();
  const vin=form.elements.vin.value.trim().toUpperCase(),need=form.elements.need.value.trim();
  const vf=form.elements.vin,nf=form.elements.need;
  vf.setCustomValidity(vin&&!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)?'VIN: 17 латинских букв и цифр, без I, O и Q':'');
  nf.setCustomValidity(!vin&&!need&&!picked.size?'Напишите, какая деталь нужна, или укажите VIN':'');
  if(!form.reportValidity())return;
  const lines=['Здравствуйте! Заявка в «Артикул».'];
  if(vin)lines.push('VIN: '+vin);
  picked.forEach(r=>lines.push(`— ${r.n} (${r.c}), на сайте ~${fmt(r.p)} ₸`));
  if(need)lines.push('Ещё нужно: '+need);
  window.open(WA+encodeURIComponent(lines.join('\n')),'_blank','noopener');
});

if(form)form.addEventListener('input',()=>['vin','need'].forEach(n=>form.elements[n].setCustomValidity('')));

// local time in the footer tile
const clock=document.getElementById('clock'),openNow=document.getElementById('open-now');
const tzFmt=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Almaty',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function tick(){
  if(!clock||!openNow)return;
  const parts=Object.fromEntries(tzFmt.formatToParts(new Date()).map(p=>[p.type,p.value]));
  const h=Number(parts.hour),wd=parts.weekday;
  clock.textContent=String(h).padStart(2,'0')+':'+parts.minute;
  const isSun=wd==='Sun',isSat=wd==='Sat';
  if(!isSun&&h>=9&&h<19){
    openNow.textContent='открыто до 19:00';
  }else if(isSun||(isSat&&h>=19)){
    openNow.textContent='сейчас закрыто, откроемся в понедельник в 9:00';
  }else{
    openNow.textContent='сейчас закрыто, откроемся в 9:00';
  }
}
tick();setInterval(tick,30000);

// entrances
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.sklad .giant,.sklad details,.m-top,.m-row li,.faq h2,.faq-text p,.send h2,.cells,.t').forEach((el,i,all)=>{
  el.classList.add('reveal');el.style.transitionDelay=((i%6)*70)+'ms';io.observe(el);
});
