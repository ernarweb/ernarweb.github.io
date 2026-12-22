(function(){
  document.documentElement.classList.add('js');
  var WA = 'https://wa.me/77000000000?text=';
  function setWa(a, msg){ if(a) a.href = WA + encodeURIComponent(msg); }
  document.querySelectorAll('a.wa[data-msg]').forEach(function(a){ setWa(a, a.dataset.msg); });

  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting) return;
        var el = e.target, sibs = Array.prototype.filter.call(el.parentNode.children, function(c){return c.classList.contains('reveal');});
        el.style.transitionDelay = (Math.min(5, Math.max(0, sibs.indexOf(el))) * 80) + 'ms';
        el.classList.add('in'); io.unobserve(el);
      });
    }, {rootMargin:'0px 0px -8% 0px'});
    document.querySelectorAll('.reveal').forEach(function(el){ io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function(el){ el.classList.add('in'); });
  }

  /* tooth chart */
  var kind = {1:'Центральный резец',2:'Боковой резец',3:'Клык',4:'Первый премоляр',5:'Второй премоляр',6:'Первый моляр',7:'Второй моляр',8:'Зуб мудрости'};
  var side = {1:'верхний справа',2:'верхний слева',3:'нижний слева',4:'нижний справа'};
  var width = {1:.8,2:.75,3:.85,4:.95,5:.95,6:1.3,7:1.25,8:1.15};
  var care = {
    front:[['Пломба','от 12 000'],['Лечение нерва','от 20 000'],['Винир','от 70 000'],['Коронка из циркония','от 90 000']],
    pre:[['Пломба','от 12 000'],['Лечение нерва','от 25 000'],['Удаление','от 6 000'],['Коронка, металлокерамика','от 55 000']],
    molar:[['Пломба','от 15 000'],['Лечение нерва, 3–4 канала','от 35 000'],['Удаление','от 8 000'],['Имплант под ключ','от 267 000']],
    wisdom:[['Объёмный снимок','от 10 000'],['Простое удаление','от 15 000'],['Сложное удаление','от 25 000']]
  };
  function group(d){ return d<=3 ? 'front' : d<=5 ? 'pre' : d<=7 ? 'molar' : 'wisdom'; }
  var jawUp = document.getElementById('jaw-up'), jawDown = document.getElementById('jaw-down');
  var no = document.getElementById('t-no'), nm = document.getElementById('t-name'), list = document.getElementById('t-list'), wa = document.getElementById('t-wa');
  var buttons = [];
  function pick(q, d, btn){
    buttons.forEach(function(b){ b.setAttribute('aria-pressed','false'); });
    if(btn) btn.setAttribute('aria-pressed','true');
    var code = '' + q + d, name = kind[d] + ', ' + side[q];
    if(no) no.textContent = code;
    if(nm) nm.textContent = name;
    if(list){
      list.innerHTML = '';
      care[group(d)].forEach(function(c){ var li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = c[0]; li.lastChild.textContent = c[1] + ' ₸'; list.appendChild(li); });
    }
    setWa(wa, 'Здравствуйте! Беспокоит зуб ' + code + ' (' + name.toLowerCase() + '). Хочу записаться на осмотр.');
  }
  function build(el, quads){
    if(!el) return;
    quads.forEach(function(q, qi){
      var digits = qi === 0 ? [8,7,6,5,4,3,2,1] : [1,2,3,4,5,6,7,8];
      digits.forEach(function(d){
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tooth'; b.textContent = '' + q + d;
        b.setAttribute('aria-pressed','false');
        b.setAttribute('aria-label', 'Зуб ' + q + d + ', ' + kind[d].toLowerCase() + ', ' + side[q]);
        b.style.setProperty('--w', width[d]);
        var off = (d - 1) * (d - 1) * 0.55; /* the arch: sides drop away from the front teeth */
        b.style.setProperty('--y', (el.id === 'jaw-up' ? off : -off) + 'px');
        b.addEventListener('click', function(){ pick(q, d, b); });
        el.appendChild(b); buttons.push(b);
        if(q === 3 && d === 6) pick(q, d, b);
      });
    });
  }
  if(jawUp && jawDown){
    build(jawUp, [1,2]);
    build(jawDown, [4,3]);
    if(!buttons.some(function(b){return b.getAttribute('aria-pressed')==='true';})) pick(3,6,null);
  }

  /* implant receipt: add/remove only changed option rows without re-animating unchanged ones */
  var rows = document.getElementById('r-rows'), total = document.getElementById('r-total'), iwa = document.getElementById('implant-wa');
  var opts = Array.prototype.slice.call(document.querySelectorAll('.opts input'));
  var optRows = new Map();
  var base = 267000;
  function fmt(n){ return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
  function recount(){
    var sum = base, picked = [];
    opts.forEach(function(i, idx){
      var existing = optRows.get(idx);
      if(i.checked){
        var p = +i.dataset.price; sum += p; picked.push(i.dataset.name);
        if(!existing && rows){
          var r = document.createElement('div'); r.className = 'r-row opt add';
          r.innerHTML = '<span></span><b></b>'; r.firstChild.textContent = i.dataset.name; r.lastChild.textContent = fmt(p);
          var next = null;
          for(var j = idx + 1; j < opts.length; j++){
            if(optRows.has(j)){ next = optRows.get(j); break; }
          }
          rows.insertBefore(r, next);
          optRows.set(idx, r);
        }
      } else if(existing){
        existing.remove();
        optRows.delete(idx);
      }
    });
    if(total) total.textContent = fmt(sum);
    setWa(iwa, 'Здравствуйте! Интересует имплант под ключ' + (picked.length ? ' (' + picked.join(', ').toLowerCase() + ')' : '') + ', на сайте примерно ' + fmt(sum) + ' ₸. Хочу на консультацию.');
  }
  opts.forEach(function(i){ i.addEventListener('change', recount); });
  recount();
})();
