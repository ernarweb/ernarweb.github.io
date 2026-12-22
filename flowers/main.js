(function(){
  document.documentElement.classList.add('js');
  var WA = 'https://wa.me/77000000000?text=';
  function setWa(a, msg){ if(a) a.href = WA + encodeURIComponent(msg); }
  document.querySelectorAll('a.wa[data-msg]').forEach(function(a){ setWa(a, a.dataset.msg); });

  /* entrances, staggered inside each parent */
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

  /* winter route: packaging by today's temperature.
     The total is the sum of the steps on the slip: assembly 40 + packing + travel (upper bound) + door 5 + warm-up. */
  var t = document.getElementById('t'), out = document.getElementById('t-out');
  if(!t || !out) return;
  var MODES = [
    {from:5,   pack:'Крафт и бумага',               packMin:5,  travel:60, door:'Можно нести в руках',               rest:0},
    {from:-15, pack:'Двойной крафт и флис',         packMin:7,  travel:50, door:'Из машины в дом без остановок',     rest:15},
    {from:-30, pack:'Термокороб с грелкой',          packMin:10, travel:45, door:'Открыть коробку дома, не на улице', rest:30},
    {from:-99, pack:'Термокороб, две грелки, флис', packMin:12, travel:30, door:'Встречаем у подъезда, не во дворе', rest:40}
  ];
  function fmt(v){ return (v < 0 ? '−' + Math.abs(v) : (v > 0 ? '+' + v : '0')) + ' °C'; }
  function mins(n){ var h = Math.floor(n / 60), m = n % 60; return (h ? h + ' ч' : '') + (h && m ? ' ' : '') + (m ? m + ' мин' : ''); }
  function set(id, txt){ var el = document.getElementById(id); if(el) el.textContent = txt; }
  var touched = false, current = -1, order = document.getElementById('route-order');
  function route(){
    var v = +t.value, i = 0;
    while(i < MODES.length - 1 && v < MODES[i].from) i++;
    var m = MODES[i];
    out.textContent = fmt(v);
    setWa(order, 'Здравствуйте! Хочу заказать доставку букета. ' + (touched ? 'На улице ' + fmt(v) + ', упаковка: ' + m.pack.toLowerCase() + '.' : ''));
    if(i === current) return;   /* the slip (aria-live) changes only when the packing mode changes */
    current = i;
    set('pack', m.pack); set('pack-time', m.packMin + ' мин');
    set('limit', m.travel + ' мин'); set('door', m.door);
    set('rest', m.rest ? m.rest + ' мин' : 'сразу в воду');
    set('total', mins(40 + m.packMin + m.travel + 5 + m.rest));
  }
  t.addEventListener('input', function(){ touched = true; route(); }); route();
})();
