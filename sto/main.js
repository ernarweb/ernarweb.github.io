document.documentElement.classList.add('js');
const WA='https://wa.me/77000000000?text=';
const wa=t=>WA+encodeURIComponent(t);

// entrances, staggered per section
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('section').forEach(s=>s.querySelectorAll('.reveal').forEach((el,i)=>{el.style.transitionDelay=(Math.min(i,8)*70)+'ms';io.observe(el)}));

// index with preview: points drive the hex frame
const imgs=[...document.querySelectorAll('.hexframe img')];
const show=k=>imgs.forEach(i=>i.classList.toggle('on',i.dataset.k===k));
document.querySelectorAll('.points li').forEach(li=>{
  li.tabIndex=0;
  const go=()=>{show(li.dataset.k);document.querySelectorAll('.points li').forEach(x=>x.classList.toggle('cur',x===li))};
  li.addEventListener('mouseenter',go);li.addEventListener('focus',go);li.addEventListener('click',go);
});
if(matchMedia('(max-width:760px)').matches){
  const po=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)show(e.target.dataset.k)}),{rootMargin:'-45% 0px -45% 0px'});
  document.querySelectorAll('.points li').forEach(li=>po.observe(li));
}

// car class switch recalculates plan prices
const fmt=n=>Math.round(n/500)*500;
let mult=1,cls='Легковая';
const prices=[...document.querySelectorAll('.price span')];
function setPrices(){
  prices.forEach(s=>{s.textContent=fmt(+s.dataset.base*mult).toLocaleString('ru-RU')});
  document.querySelectorAll('.plan-go').forEach(a=>{
    const p=a.closest('.plan').querySelector('.price span').textContent;
    a.href=wa(`Здравствуйте! Хочу записаться: ${a.dataset.plan}. Машина: ${cls.toLowerCase()}. На сайте примерная цена ${p} ₸.`);
  });
}
document.querySelectorAll('.cls input').forEach(r=>r.addEventListener('change',()=>{
  if(!r.checked)return;mult=+r.value;cls=r.nextElementSibling.textContent;setPrices();
}));
setPrices();

// accordion
const stages=[...document.querySelectorAll('.stage')];
stages.forEach(st=>st.querySelector('button').addEventListener('click',()=>{
  stages.forEach(x=>{x.classList.toggle('open',x===st);x.querySelector('button').setAttribute('aria-expanded',x===st)});
}));

// coupon builds the WhatsApp message
const f=document.getElementById('coupon');
if(f)f.addEventListener('input',()=>f.elements.what.setCustomValidity(''));
if(f)f.addEventListener('submit',e=>{
  e.preventDefault();
  const v=n=>f.elements[n].value.trim();
  f.elements.what.setCustomValidity(v('what')?'':'Напишите, что беспокоит');
  if(!f.reportValidity())return;
  const lines=['Здравствуйте! Хочу записаться на СТО «Ключ на 17».'];
  if(v('name'))lines.push('Имя: '+v('name'));
  if(v('car'))lines.push('Машина: '+v('car'));
  if(v('what'))lines.push('Что беспокоит: '+v('what'));
  if(v('when'))lines.push('Когда удобно: '+v('when'));
  window.open(wa(lines.join('\n')),'_blank','noopener');
});
