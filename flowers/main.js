(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var WA = 'https://wa.me/77000000000?text=';
  document.querySelectorAll('a.wa[data-msg]').forEach(function(a){ a.href = WA + encodeURIComponent(a.dataset.msg); });

  /* Цены живут только в разметке: букеты на карточках, остальное в прайсе (data-price). */
  function digits(el){ return +el.textContent.replace(/\D/g, ''); }
  function price(key){ return digits(document.querySelector('[data-price="' + key + '"]')); }
  function money(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0₸'; }
  document.querySelectorAll('[data-show]').forEach(function(el){ el.textContent = money(price(el.dataset.show)); });

  /* Упаковка по температуре. Сумма маршрута: сборка + упаковка + дорога + у двери + отогреться. */
  var BUILD = 40, DOOR = 5;
  /* head: бумага закрывает букет целиком, вместе с цветами. */
  var MODES = [
    {from:5,   pack:'Крафт',                         packMin:5,  travel:60, door:'Можно нести в руках',  rest:0,  how:'Букет открытый, цветы видно.'},
    {from:-14, pack:'Бумага, цветы закрыты',              packMin:10, travel:45, door:'Сразу занести в дом',  rest:15, how:'Закрываем цветы целиком.', head:true},
    {from:-99, pack:'Бумага в два слоя, цветы закрыты',   packMin:12, travel:30, door:'Сразу занести в дом',  rest:30, how:'Закрываем цветы целиком: белая бумага, сверху крафт.', head:true}
  ];
  function why(m){
    return m.how + (m.rest ? ' Дома ' + m.rest + ' минут пусть согреется в бумаге, потом откройте и поставьте в воду.' : ' Дома сразу поставьте букет в воду.');
  }
  var t = $('t');
  function mode(){ var i = 0; while(+t.value < MODES[i].from) i++; return i; }
  function deg(v){ return (v < 0 ? '−' + -v : v > 0 ? '+' + v : '0') + '\u00a0°C'; }
  function mins(n){ var h = Math.floor(n / 60), m = n % 60; return [h && h + ' ч', m && m + ' мин'].filter(Boolean).join(' '); }

  /* Время мастерской: Петропавловск, UTC+5, на каких бы часах ни жил телефон.
     Собрать и довезти обещаем за два часа, открываемся в 8:00, возим до 22:00. */
  var FIRST = 10, LAST = 22, LEAD = 120, CLOSE = 21; /* собираем до закрытия мастерской */
  var MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
  var WEEK = 'Воскресенье Понедельник Вторник Среда Четверг Пятница Суббота'.split(' ');
  function now(){ return new Date(Date.now() + 5 * 3600e3); }
  function iso(d){ return d.toISOString().slice(0, 10); }
  function minuteOf(d){ return d.getUTCHours() * 60 + d.getUTCMinutes(); }
  function days(){
    var n = now(), out = [];
    for(var i = 0; i < 4; i++){
      var d = new Date(n.getTime() + i * 864e5);
      out.push({id:iso(d), name:['Сегодня', 'Завтра'][i] || WEEK[d.getUTCDay()], date:d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]});
    }
    return out;
  }
  function free(day, hour){ var n = now(); return day > iso(n) || day === iso(n) && hour * 60 >= minuteOf(n) + LEAD; }

  var day = '', hour = 0, moved = false;
  /* Прошедшее время не остаётся выбранным: берётся ближайшее свободное. Возвращает true, если пришлось сдвинуть. */
  function settle(){
    var list = days(), was = day + hour;
    if(!list.some(function(d){ return d.id === day; }) || !free(day, LAST)) { day = free(list[0].id, LAST) ? list[0].id : list[1].id; hour = FIRST; }
    if(!hour) hour = FIRST;
    while(hour < LAST && !free(day, hour)) hour++;
    return was !== day + hour;
  }
  function chip(name, value, text, small, checked, disabled){
    var l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    l.className = 'chip'; i.type = 'radio'; i.name = name; i.value = value; i.checked = checked; i.disabled = disabled;
    s.textContent = text;
    if(small){ var m = document.createElement('small'); m.textContent = small; s.appendChild(m); }
    l.appendChild(i); l.appendChild(s); return l;
  }
  var drawn = '';
  function drawTime(){
    var list = days(), key = list.map(function(d){ return d.id + free(d.id, LAST); }).join() + day + hour;
    for(var h = FIRST; h <= LAST; h++) key += free(day, h) ? 1 : 0;
    if(key === drawn) return;
    drawn = key;
    var act = document.activeElement, focus = act && (act.name === 'day' || act.name === 'hour') ? act.name : '';
    $('days').textContent = ''; $('hours').textContent = '';
    list.forEach(function(d){ var ok = free(d.id, LAST); $('days').appendChild(chip('day', d.id, d.name, ok ? d.date : 'уже не успеем', d.id === day, !ok)); });
    for(h = FIRST; h <= LAST; h++) $('hours').appendChild(chip('hour', h, h + ':00', '', h === hour, !free(day, h)));
    if(focus) document.querySelector('input[name=' + focus + ']:checked').focus({preventScroll:true});
  }

  function lines(box, list, make){ box.textContent = ''; list.forEach(function(x){ box.appendChild(make(x)); }); }
  function text(tag, value){ var el = document.createElement(tag); el.textContent = value; return el; }
  function set(id, value){ var el = $(id); if(el.textContent !== value) el.textContent = value; }

  function update(){
    if(settle()) moved = true;
    drawTime();
    var picked = document.querySelector('input[name=buket]:checked'), m = MODES[mode()], v = deg(+t.value);
    var name = picked ? '«' + picked.value + '»' : '', cost = picked ? digits(picked.parentNode.querySelector('.price')) : 0;

    /* мороз и маршрут */
    set('t-out', v); t.setAttribute('aria-valuetext', v + ', ' + m.pack.toLowerCase());
    set('pack-name', m.pack); set('pack-why', why(m));
    $('pack-pic').dataset.mode = mode();
    set('pack', m.pack); set('pack-time', m.packMin + ' мин'); set('limit', m.travel + ' мин'); set('door', m.door); set('mashina', m.head ? 'В тёплой машине, до' : 'В машине, до');
    set('rest-name', m.rest ? 'Согреться в бумаге' : 'Дома'); set('rest', m.rest ? m.rest + ' мин' : 'сразу в воду');
    set('total', mins(BUILD + m.packMin + m.travel + DOOR + m.rest));
    set('slip-buket', name);
    $('pack-empty').hidden = !!picked; $('pack-img').hidden = !picked;
    if(picked){ var src = picked.parentNode.querySelector('img').getAttribute('src'); if($('pack-img').getAttribute('src') !== src) $('pack-img').src = src; }

    /* день, час, район */
    var d = days().filter(function(x){ return x.id === day; })[0], start = Math.min(hour * 60 - DOOR - m.travel, CLOSE * 60) - BUILD - m.packMin;
    start -= start % 5; /* время начала до пяти минут, как говорят люди */
    var when = d.name.toLowerCase() + ', ' + d.date + ', к ' + hour + ':00';
    set('start', (moved ? 'Прежнее время уже не успеть, поставили ближайшее. ' : '') + 'Чтобы успеть к ' + hour + ':00, начнём собирать в ' + Math.floor(start / 60) + ':' + ('0' + start % 60).slice(-2) + '.');
    var zone = document.querySelector('input[name=zone]:checked'), ship = price(zone.value);
    var card = $('card').checked, words = $('card-text').value.trim().replace(/\s+/g, ' ');
    $('card-field').hidden = !card;

    /* итог: одна и та же сумма в счёте, в сообщении и в нижней полосе */
    var bill = [[picked ? 'Букет ' + name : 'Букет не выбран', picked ? money(cost) : '', '#bukety'], ['Доставка' + (zone.value === 'city' ? ' ' : ', ') + zone.dataset.name, money(ship)]], sum = cost + ship;
    if(card){ bill.push(['Открытка', money(price('card'))]); sum += price('card'); }
    if(m.head) bill.push([m.pack, 'входит в цену']);
    var billFocus = $('bill').contains(document.activeElement);
    lines($('bill'), bill, function(r){
      var row = text('div', ''), left = text('span', r[0]);
      row.className = 'row';
      if(r[2]){ left.appendChild(document.createTextNode(' ')); var a = text('a', picked ? 'Изменить' : 'Выбрать'); a.href = r[2]; a.setAttribute('aria-label', a.textContent + ' букет'); left.appendChild(a); }
      row.appendChild(left); row.appendChild(text('b', r[1])); return row;
    });
    if(billFocus) $('bill').querySelector('a').focus({preventScroll:true});
    set('sum-name', picked ? 'Итого' : 'Пока без букета'); set('sum', money(sum));

    var msg = [
      'Букет: ' + (picked ? name + ', ' + money(cost) : 'ещё не выбран'),
      'Доставка: ' + when + ', ' + (zone.value === 'city' ? '' : 'район ') + zone.dataset.name + ', ' + money(ship)
    ];
    if(card) msg.push('Открытка: ' + money(price('card')) + (words ? ', текст: ' + words : ', текст пришлю'));
    msg.push('Упаковка при ' + v + ': ' + m.pack.charAt(0).toLowerCase() + m.pack.slice(1) + ', входит в цену букета');
    if(picked) msg.push('Итого: ' + money(sum));
    lines($('msg-body'), msg, function(x){ return text('p', x); });

    /* В WhatsApp уходит ровно то, что написано на экране. */
    var send = $('send');
    set('send', picked ? 'Открыть заявку в WhatsApp' : 'Сначала выберите букет');
    if(picked){
      send.href = WA + encodeURIComponent(Array.prototype.map.call($('msg').querySelectorAll('p'), function(p){ return p.textContent.replace(/\u00a0/g, ' '); }).join('\n'));
      send.target = '_blank'; send.rel = 'noopener';
    } else { send.setAttribute('href', '#bukety'); send.removeAttribute('target'); }

    set('panel-name', name); set('panel-sum', past ? money(sum) : money(cost));
    set('panel-go', past ? 'К заявке' : 'Дальше: доставка'); $('panel-go').setAttribute('href', past ? '#zayavka' : '#zima');
    $('panel').hidden = !picked || inside;
    document.body.classList.toggle('has-panel', !$('panel').hidden);
  }

  /* Нижняя полоса ведёт по дорожке и прячется, пока человек в ней. */
  var inside = false, past = false, put = $('put');
  function where(){
    var r = put.getBoundingClientRect(), i = r.top < innerHeight * .75 && r.bottom > 80, p = r.bottom <= 80;
    if(i !== inside || p !== past){ inside = i; past = p; update(); }
  }
  addEventListener('scroll', where, {passive:true}); addEventListener('resize', where);

  document.addEventListener('change', function(e){
    var el = e.target;
    if(el.name === 'day'){ day = el.value; moved = settle(); }
    if(el.name === 'hour'){ hour = +el.value; moved = settle(); }
    update();
    if(el.id === 'card' && el.checked) $('card-text').focus({preventScroll:true});
  });
  t.addEventListener('input', update);
  $('card-text').addEventListener('input', update);
  $('form').addEventListener('submit', function(e){ e.preventDefault(); });
  function tick(){ update(); }
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) tick(); });
  /* Страница могла долго лежать открытой: если время ушло, сначала показываем новое. */
  $('send').addEventListener('click', function(e){
    var changed = settle();
    if(changed){ e.preventDefault(); moved = true; $('hours').scrollIntoView({block:'center'}); }
    update();
  });

  /* Название в примерке сменили: заявка собирается заново. */
  new MutationObserver(update).observe(document.querySelector('.wordmark'), {childList:true, characterData:true, subtree:true});

  settle(); where(); update();
  addEventListener('pageshow', function(){ update(); where(); }); /* браузер вернул прежний выбор после «назад» */
})();
