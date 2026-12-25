// Vitriny magazinchika po sferam biznesa: interyer za steklom, emblemy, cveta fasada.
// Tolko Canvas 2D, bez bibliotek. Interfeys: globalThis.VITRINY = { spisok, risovat, emblema }
(() => {
  'use strict';
  const W = 1024, H = 512, POL = 420, PI = Math.PI, TAU = PI * 2;

  // ---------- cveta fasada ----------
  const spisok = [
    { id: 'beauty',  podpis: 'Салон красоты',   brend: 'Бирюза',         stena: '#0f5254', otdelka: '#f3e6cf', markiza: ['#1f8a85', '#f7ecd9'], dver: '#c58a5c', vyveska: '#092729', bukvy: '#d3f8ec' },
    { id: 'barber',  podpis: 'Барбершоп',       brend: 'Вихор',          stena: '#1c2f56', otdelka: '#efe4d0', markiza: ['#ab2730', '#f5ebda'], dver: '#8c2029', vyveska: '#0e172c', bukvy: '#ffe6c2' },
    { id: 'sto',     podpis: 'СТО',             brend: 'Ключ на 17',     stena: '#a8741d', otdelka: '#2c2d31', markiza: ['#2c2d31', '#f2c04c'], dver: '#33353a', vyveska: '#19191c', bukvy: '#ffdc82' },
    { id: 'parts',   podpis: 'Запчасти',        brend: 'Артикул',        stena: '#8a3a22', otdelka: '#f0e2cc', markiza: ['#39404a', '#eadbc3'], dver: '#2f353e', vyveska: '#1f1410', bukvy: '#ffd6b4' },
    { id: 'flowers', podpis: 'Цветы',           brend: 'Полынь',         stena: '#23482f', otdelka: '#f6ead8', markiza: ['#d38490', '#fcf0e3'], dver: '#c06d7b', vyveska: '#11261a', bukvy: '#ffe0e0' },
    { id: 'dental',  podpis: 'Стоматология',    brend: 'Эмаль',          stena: '#2b648c', otdelka: '#f7f4ec', markiza: ['#78bccb', '#fcfaf3'], dver: '#eef2ee', vyveska: '#0f2c3d', bukvy: '#e2f7ff' },
    { id: 'mebel',   podpis: 'Мебель',          brend: 'Верстак',        stena: '#64432a', otdelka: '#efdfc2', markiza: ['#6f7a48', '#f4e7cd'], dver: '#4d5a35', vyveska: '#25180e', bukvy: '#ffe4b4' },
    { id: 'remont',  podpis: 'Ремонт техники',  brend: 'Отвёртка',       stena: '#47366a', otdelka: '#f3e7d4', markiza: ['#dd9d3a', '#f7ecd8'], dver: '#d8963a', vyveska: '#1c1430', bukvy: '#ffe9b8' },
    { id: 'tancy',   podpis: 'Танцы',           brend: 'Счёт восемь',    stena: '#651a35', otdelka: '#f2dcc4', markiza: ['#32152a', '#e8b98f'], dver: '#c4974f', vyveska: '#280915', bukvy: '#ffd3dc' },
    { id: 'deti',    podpis: 'Детский центр',   brend: 'Кубарем',        stena: '#2c8270', otdelka: '#fbf1df', markiza: ['#e2593f', '#ffd879'], dver: '#eeb53f', vyveska: '#113a33', bukvy: '#fff0ba' },
    { id: 'otdelka', podpis: 'Отделка',         brend: 'Ровно',          stena: '#8b7751', otdelka: '#fbf5e9', markiza: ['#2f6169', '#f6edda'], dver: '#2c5a62', vyveska: '#2a2417', bukvy: '#fff1d2' },
    { id: 'obshee',  podpis: 'Любой бизнес',    brend: 'ernar.web',      stena: '#34363c', otdelka: '#f4ede2', markiza: ['#ff8a3a', '#fff6ea'], dver: '#f77e30', vyveska: '#17181b', bukvy: '#fff0e2' },
  ];

  // ---------- matematika i cvet ----------
  const lerp = (a, b, k) => a + (b - a) * k;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => { const p = hex(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };
  const svet = (h, k) => mix(h, '#fff3d6', k), temn = (h, k) => mix(h, '#2a0f08', k);

  // ---------- pomoschniki risovaniya ----------
  function lin(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(s => g.addColorStop(s[0], s[1])); return g; }
  function rad(c, x, y, r0, r1, st, fx = x, fy = y) { const g = c.createRadialGradient(fx, fy, r0, x, y, r1); st.forEach(s => g.addColorStop(s[0], s[1])); return g; }
  // skruglyonnyy pryamougolnik svoimi rukami: v staryh Safari net roundRect
  function krugly(c, x, y, w, h, r) {
    w = Math.max(0, w); h = Math.max(0, h);
    const q = (Array.isArray(r) ? r : [r, r, r, r]).map(v => Math.min(v, w / 2, h / 2));
    c.moveTo(x + q[0], y); c.lineTo(x + w - q[1], y); c.arcTo(x + w, y, x + w, y + q[1], q[1]);
    c.lineTo(x + w, y + h - q[2]); c.arcTo(x + w, y + h, x + w - q[2], y + h, q[2]);
    c.lineTo(x + q[3], y + h); c.arcTo(x, y + h, x, y + h - q[3], q[3]);
    c.lineTo(x, y + q[0]); c.arcTo(x, y, x + q[0], y, q[0]); c.closePath();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); krugly(c, x, y, w, h, r); }
  function box(c, x, y, w, h, r, f) { if (w <= 0 || h <= 0) return; rr(c, x, y, w, h, r); c.fillStyle = f; c.fill(); }
  function poly(c, p, f) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } }
  function ell(c, x, y, a, b, f, rot = 0) { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fillStyle = f; c.fill(); }
  function liniya(c, p, w, col, cap = 'round') { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); }
  function v(c, x, y, s, fn, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (Array.isArray(s)) c.scale(s[0], s[1]); else c.scale(s, s); fn(c); c.restore(); }
  function sten(c, col, blur, dx, dy, fn) { // ten na stene; razmytie domnozhaem na masshtab holsta
    const m = c.getTransform(), s = Math.hypot(m.a, m.b);
    c.save(); c.shadowColor = col; c.shadowBlur = blur * s; c.shadowOffsetX = dx * s; c.shadowOffsetY = dy * s; fn(c); c.restore();
  }
  function tenPol(c, x, y, a, b, k = .5) { // myagkaya ten pod predmetom
    c.save(); c.translate(x, y); c.scale(1, b / a);
    c.fillStyle = rad(c, 0, 0, 0, a, [[0, `rgba(45,14,4,${k})`], [.55, `rgba(45,14,4,${k * .6})`], [1, 'rgba(45,14,4,0)']]);
    c.fillRect(-a, -a, a * 2, a * 2); c.restore();
  }
  function siyanie(c, x, y, r, col, k) { c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, x, y, 0, r, [[0, rgba(col, k)], [.35, rgba(col, k * .38)], [1, rgba(col, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  // metally: gradient poperyok cilindra
  const STAL = ['#6b6a70', '#f6f3ee', '#c9c5c2', '#8d8a8c', '#5c5a60', '#b9b4b0'];
  const LATUN = ['#8a5a22', '#fff0c2', '#eabf6d', '#b98436', '#7c4c1a', '#dba758'];
  const CHERN = ['#17130f', '#6a5d54', '#3a322d', '#241e1a', '#120e0c', '#4a4039'];
  const poperek = (c, x, w, m) => lin(c, x, 0, x + w, 0, [[0, m[0]], [.2, m[1]], [.38, m[2]], [.62, m[3]], [.84, m[4]], [1, m[5]]]);
  const vdol = (c, y, h, m) => lin(c, 0, y, 0, y + h, [[0, m[5]], [.2, m[1]], [.45, m[2]], [.75, m[3]], [1, m[4]]]);
  function trubka(c, w, m, put) { // gnutaya metallicheskaya trubka
    c.lineCap = 'round'; c.lineJoin = 'round';
    [[w, m[4]], [w * .74, m[2]], [w * .26, m[1]]].forEach((q, i) => { c.save(); if (i) c.translate(-w * .06 * i, -w * .07 * i); c.beginPath(); put(c); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); c.restore(); });
  }
  function shar(c, x, y, r, col, bl = .85) {
    ell(c, x, y, r, r, rad(c, x, y, 0, r * 1.05, [[0, svet(col, .55)], [.35, svet(col, .12)], [.75, temn(col, .22)], [1, temn(col, .5)]], x - r * .35, y - r * .4));
    c.save(); c.globalAlpha = bl; ell(c, x - r * .38, y - r * .45, r * .22, r * .13, '#ffffff', -.6); c.restore();
  }
  // plavnaya konechnost peremennoy tolschiny: tochki [x, y, radius]
  function konech(c, p, f) {
    const q = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
      for (let k = 0; k < 10; k++) { const t = k / 10, t2 = t * t, t3 = t2 * t; q.push([0, 1, 2].map(j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3))); }
    }
    q.push(p[p.length - 1]);
    const L = [], R = [];
    q.forEach((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; L.push([o[0] - dy / n * o[2], o[1] + dx / n * o[2]]); R.push([o[0] + dy / n * o[2], o[1] - dx / n * o[2]]); });
    poly(c, L.concat(R.reverse()), f);
    [q[0], q[q.length - 1]].forEach(o => ell(c, o[0], o[1], o[2], o[2], f));
  }
  function zvezda(c, x, y, r, n, k, f, rot = -PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, q = i % 2 ? r * k : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(c, p, f); }
  function iskra(c, x, y, r, a = 1) { // chetyryohluchevoy blik
    c.save(); c.globalAlpha = a; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fillStyle = '#ffffff'; c.fill(); c.restore();
  }

  // ---------- komnata ----------
  // o: stena, uzor, panel (cvet niza steny), panelY, pol, lampy [[x, y, razmer]], abazhur
  function komnata(c, o) {
    const s = o.stena || '#eebd7c';
    c.fillStyle = lin(c, 0, 0, 0, POL, [[0, temn(s, .03)], [.5, svet(s, .06)], [1, temn(s, .14)]]); c.fillRect(0, 0, W, POL);
    const r = rng(7);
    if (o.uzor === 'doski') for (let i = 0; i < 17; i++) { const x = i * 64 - 20; c.fillStyle = r() > .5 ? 'rgba(255,240,205,.10)' : 'rgba(110,50,15,.05)'; c.fillRect(x, 0, 64, POL); c.fillStyle = 'rgba(105,48,14,.28)'; c.fillRect(x, 0, 1.6, POL); c.fillStyle = 'rgba(255,245,215,.35)'; c.fillRect(x + 1.6, 0, 1.6, POL); }
    if (o.uzor === 'polosy') for (let i = 0; i < 16; i += 2) { c.fillStyle = 'rgba(255,248,225,.20)'; c.fillRect(i * 64, 0, 64, POL); }
    if (o.uzor === 'kirpich' || o.uzor === 'plitka') {
      const a = o.uzor === 'plitka', w = a ? 44 : 58, h = a ? 30 : 23;
      for (let j = 0; j * h < POL; j++) for (let i = -1; i * w < W; i++) {
        const x = i * w + (j % 2 ? w / 2 : 0), k = r();
        c.fillStyle = k > .5 ? `rgba(255,246,222,${.05 + (k - .5) * .34})` : `rgba(120,46,14,${.03 + k * .2})`; c.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3);
        c.fillStyle = 'rgba(255,250,232,.28)'; c.fillRect(x + 1.5, j * h + 1.5, w - 3, 1.5);
      }
    }
    if (o.uzor === 'ramki') for (let i = 0; i < 4; i++) { const x = 24 + i * 250; c.lineWidth = 3; c.strokeStyle = 'rgba(120,62,22,.26)'; c.strokeRect(x + 1.5, 61.5, 222, 230); c.strokeStyle = 'rgba(255,250,230,.65)'; c.strokeRect(x, 60, 222, 230); }
    if (o.panel) {
      const y = o.panelY || 318;
      c.fillStyle = lin(c, 0, y, 0, POL, [[0, svet(o.panel, .16)], [1, temn(o.panel, .3)]]); c.fillRect(0, y, W, POL - y);
      for (let i = 0; i < 9; i++) { const x = i * 120 - 14; c.lineWidth = 2; c.strokeStyle = 'rgba(30,10,4,.28)'; c.strokeRect(x, y + 18, 98, POL - y - 40); c.strokeStyle = 'rgba(255,240,210,.25)'; c.strokeRect(x + 2, y + 20, 98, POL - y - 40); }
      c.fillStyle = 'rgba(60,24,8,.3)'; c.fillRect(0, y + 6, W, 6);
      c.fillStyle = lin(c, 0, y - 5, 0, y + 6, [[0, '#fff3da'], [1, '#c79a66']]); c.fillRect(0, y - 5, W, 11);
    }
    // svet ot lamp na stene
    o.lampy.forEach(l => { siyanie(c, l[0], l[1] + 40, 350, '#ffc877', .8); siyanie(c, l[0], l[1] + 30, 160, '#ffe0a8', .5); });
    // pol
    const p = o.pol || '#b97a45';
    c.fillStyle = lin(c, 0, POL, 0, H, [[0, svet(p, .2)], [.4, p], [1, temn(p, .5)]]); c.fillRect(0, POL, W, H - POL);
    c.save(); c.beginPath(); c.rect(0, POL, W, H - POL); c.clip();
    if (o.plity) { // shahmatnaya plitka v perspektive
      const xs = (i, y) => 512 + (i - 8) * 92 * (y - 270) / 150, ys = [POL, 440, 469, 512];
      for (let j = 0; j < 3; j++) for (let i = -4; i < 20; i++) if ((i + j) & 1) poly(c, [[xs(i, ys[j]), ys[j]], [xs(i + 1, ys[j]), ys[j]], [xs(i + 1, ys[j + 1]), ys[j + 1]], [xs(i, ys[j + 1]), ys[j + 1]]], o.plity);
    } else for (let i = -12; i < 13; i++) { liniya(c, [[512 + i * 62, POL], [512 + i * 118, H]], 1.6, 'rgba(60,20,4,.35)', 'butt'); if (r() > .4) poly(c, [[512 + i * 62, POL], [574 + i * 62, POL], [630 + i * 118, H], [512 + i * 118, H]], `rgba(255,220,160,${r() * .13})`); }
    o.lampy.forEach(l => { c.save(); c.translate(l[0], POL + 34); c.scale(1, .2); siyanie(c, 0, 0, 210, '#ffd896', .55); c.restore(); });
    c.fillStyle = lin(c, 0, POL, 0, POL + 16, [[0, 'rgba(60,20,5,.45)'], [1, 'rgba(60,20,5,0)']]); c.fillRect(0, POL, W, 16);
    c.restore();
    c.fillStyle = lin(c, 0, POL - 15, 0, POL + 1, [[0, '#fff2d8'], [.25, '#f1d8b0'], [1, '#b98a59']]); c.fillRect(0, POL - 15, W, 16);
  }
  function lampa(c, x, y, s, cv, vid) {
    v(c, x, y, s, () => {
      liniya(c, [[0, -y / s], [0, -44]], 2.6, '#3a2214');
      box(c, -6, -50, 12, 16, 3, poperek(c, -6, 12, LATUN));
      if (vid === 'shar') {
        ell(c, 0, 0, 34, 34, rad(c, 0, 0, 0, 34, [[0, '#ffffff'], [.6, '#fff4cf'], [1, '#ffd992']]));
        c.lineWidth = 2; c.strokeStyle = 'rgba(190,120,50,.5)'; c.stroke();
      } else {
        ell(c, 0, 10, 24, 10, '#fff8dc');
        c.beginPath(); c.moveTo(-10, -36); c.bezierCurveTo(-30, -32, -46, -12, -50, 10); c.quadraticCurveTo(0, 22, 50, 10); c.bezierCurveTo(46, -12, 30, -32, 10, -36); c.closePath();
        c.fillStyle = lin(c, -50, 0, 50, 0, [[0, temn(cv, .35)], [.28, svet(cv, .45)], [.5, cv], [1, temn(cv, .45)]]); c.fill();
        c.beginPath(); c.ellipse(0, 11, 49, 7, 0, 0, TAU); c.fillStyle = '#ffeebb'; c.fill(); ell(c, 0, 12, 30, 5, '#ffffff');
      }
    });
    siyanie(c, x, y + 12, 105 * s, '#ffd591', .5); siyanie(c, x, y + 12, 40 * s, '#fff2d0', .8);
  }
  function final(c, o) { // obschiy tyoplyy svet i zatemnenie k krayam
    c.save(); c.globalCompositeOperation = 'soft-light';
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, 'rgba(255,205,140,.2)'], [.6, 'rgba(255,190,110,.14)'], [1, 'rgba(120,40,10,.35)']]); c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.globalCompositeOperation = 'multiply'; c.translate(512, 230); c.scale(1, .56);
    c.fillStyle = rad(c, 0, 0, 360, 720, [[0, '#ffffff'], [.6, '#f3d2ac'], [1, '#9a5a34']]); c.fillRect(-520, -420, 1040, 940); c.restore();
  }

  // ---------- melochi ----------
  function polka(c, x, y, w, cv = '#a4632f') {
    c.fillStyle = lin(c, 0, y + 12, 0, y + 34, [[0, 'rgba(70,26,6,.42)'], [1, 'rgba(70,26,6,0)']]); c.fillRect(x + 5, y + 12, w - 10, 22);
    box(c, x, y, w, 13, 2, lin(c, 0, y, 0, y + 13, [[0, svet(cv, .55)], [.25, cv], [1, temn(cv, .4)]]));
  }
  function flakon(c, x, y, w, h, cv, kr = '#e8bd72') {
    box(c, x - w * .2, y - h, w * .4, h * .3, 2, poperek(c, x - w * .2, w * .4, [temn(kr, .4), svet(kr, .7), kr, temn(kr, .2), temn(kr, .45), kr]));
    box(c, x - w / 2, y - h * .74, w, h * .74, [w * .32, w * .32, 3, 3], lin(c, x - w / 2, 0, x + w / 2, 0, [[0, temn(cv, .3)], [.25, svet(cv, .6)], [.5, cv], [1, temn(cv, .42)]]));
    box(c, x - w * .3, y - h * .46, w * .6, h * .24, 1.5, 'rgba(255,250,235,.8)');
  }
  function polotenca(c, x, y, w, cv, n = 3) { for (let i = 0; i < n; i++) { const q = cv[i % cv.length], yy = y - 15 * (i + 1); box(c, x, yy, w, 14, 6, lin(c, 0, yy, 0, yy + 14, [[0, svet(q, .5)], [.5, q], [1, temn(q, .35)]])); ell(c, x + w - 7, yy + 7, 4, 4, temn(q, .25)); } }
  function list(c, x, y, a, l, w, cv) {
    v(c, x, y, 1, () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w, -l * .3, -w * .8, -l * .8, 0, -l); c.bezierCurveTo(w * .8, -l * .8, w, -l * .3, 0, 0); c.fillStyle = lin(c, -w, 0, w, 0, [[0, temn(cv, .25)], [.49, cv], [.51, svet(cv, .28)], [1, svet(cv, .05)]]); c.fill(); }, a);
  }
  function rastenie(c, x, y, s, gor = '#f4e3c8', zern = 3) {
    v(c, x, y, s, () => {
      const r = rng(zern); tenPol(c, 4, 0, 60, 13, .5);
      for (let i = 0; i < 17; i++) { const a = lerp(-1.35, 1.35, (i * 7 % 17) / 16) + (r() - .5) * .2; list(c, a * 8, -58, a, 78 + r() * 62 - Math.abs(a) * 22, 12 + r() * 7, mix('#2f5a34', '#86a656', r())); }
      poly(c, [[-35, -66], [35, -66], [26, 0], [-26, 0]], lin(c, -35, 0, 35, 0, [[0, temn(gor, .18)], [.28, svet(gor, .6)], [.6, gor], [1, temn(gor, .42)]]));
      box(c, -38, -72, 76, 14, 4, lin(c, -38, 0, 38, 0, [[0, temn(gor, .1)], [.28, '#fffaf0'], [1, temn(gor, .34)]]));
    });
  }
  function stol(c, x, y, w, cv, nizh = 470) { // prilavok ili stol speredi
    tenPol(c, x + w / 2, nizh, w * .56, 24, .6);
    c.fillStyle = lin(c, 0, y, 0, nizh, [[0, temn(cv, .22)], [1, temn(cv, .55)]]); c.fillRect(x + 12, y + 10, w - 24, nizh - y - 10);
    const n = Math.max(2, Math.round(w / 130)), q = (w - 24) / n;
    for (let i = 0; i < n; i++) { rr(c, x + 20 + i * q, y + 32, q - 16, nizh - y - 44, 4); c.fillStyle = 'rgba(20,6,0,.18)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,225,170,.24)'; c.stroke(); }
    c.fillStyle = lin(c, 0, y + 18, 0, y + 38, [[0, 'rgba(25,8,0,.6)'], [1, 'rgba(25,8,0,0)']]); c.fillRect(x + 12, y + 18, w - 24, 20);
    box(c, x, y, w, 19, 4, lin(c, 0, y, 0, y + 19, [[0, svet(cv, .75)], [.2, svet(cv, .34)], [.7, cv], [1, temn(cv, .4)]]));
  }
  function kozha(c, x, y, w, h, r, cv) { // myagkaya obivka s blikom sverhu
    box(c, x, y, w, h, r, lin(c, x, y, x + w * .35, y + h, [[0, svet(cv, .34)], [.3, cv], [1, temn(cv, .5)]]));
    c.save(); rr(c, x, y, w, h, r); c.clip(); c.fillStyle = lin(c, 0, y, 0, y + Math.min(18, h * .4), [[0, 'rgba(255,240,215,.5)'], [1, 'rgba(255,240,215,0)']]); c.fillRect(x, y, w, h); c.restore();
  }
  function gayka(c, l, f) { // rozhkovyy klyuch vdol osi x, centr v nule
    const R = l * .15, t = l * .058, X = l / 2 - R, g = R * .46, u = .3, a = Math.asin(t / R), P = (x, y) => [X + x * Math.cos(u) - y * Math.sin(u), x * Math.sin(u) + y * Math.cos(u)];
    const q = Math.asin(g / R);
    c.beginPath(); c.arc(-X, 0, R, a, TAU - a); c.arc(X, 0, R, PI + a, TAU + u - q);
    [[-R * .1, -g], [-R * .36, 0], [-R * .1, g]].forEach(p => c.lineTo(...P(p[0], p[1]))); c.arc(X, 0, R, u + q, PI - a); c.closePath();
    for (let i = 0; i < 6; i++) { const w = -i * PI / 3, x = -X + Math.cos(w) * R * .56, y = Math.sin(w) * R * .56; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath();
    c.fillStyle = f; c.fill('evenodd');
  }
  function otvertka(c, l, cv) { // vniz zhalom, ruchka sverhu, nachalo u zhala
    box(c, -l * .018, -l * .6, l * .036, l * .6, 1, poperek(c, -l * .018, l * .036, STAL));
    poly(c, [[-l * .034, -l * .05], [l * .034, -l * .05], [l * .02, 0], [-l * .02, 0]], '#8d8a8c');
    box(c, -l * .06, -l, l * .12, l * .42, l * .045, lin(c, -l * .06, 0, l * .06, 0, [[0, temn(cv, .4)], [.25, svet(cv, .6)], [.5, cv], [1, temn(cv, .5)]]));
    [-.022, .012].forEach(k => box(c, l * k, -l * .95, l * .012, l * .3, l * .006, 'rgba(30,5,0,.35)'));
    box(c, -l * .048, -l * .62, l * .096, l * .05, 3, '#2a211c');
  }

  // ==================== 1. SALON ====================
  function fen(c) { // smotrit vlevo, centr okolo nulya, shirina ~150
    const g = lin(c, 0, -45, 0, 45, [[0, '#8fe0d6'], [.25, '#2aa39c'], [.7, '#147470'], [1, '#0a4a4a']]);
    v(c, 24, 26, 1, () => box(c, -16, 0, 32, 84, 13, poperek(c, -16, 32, ['#0a4a4a', '#7fd8cf', '#1d8d87', '#147470', '#083c3c', '#1d8d87'])), -.22);
    poly(c, [[-40, -24], [-92, -33], [-92, 33], [-40, 24]], lin(c, 0, -33, 0, 33, [[0, '#6a5d54'], [.25, '#3a322d'], [1, '#120e0c']])); box(c, -97, -36, 11, 72, 4, vdol(c, -36, 72, LATUN));
    c.beginPath(); c.moveTo(-46, -28); c.bezierCurveTo(-10, -50, 40, -52, 60, -24); c.bezierCurveTo(74, -6, 74, 8, 60, 26); c.bezierCurveTo(40, 50, -10, 48, -46, 28); c.closePath(); c.fillStyle = g; c.fill();
    c.beginPath(); c.ellipse(4, -29, 36, 6, .06, 0, TAU); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
    ell(c, 30, 0, 21, 25, LATUN[3]); ell(c, 30, 0, 17, 21, '#0c3f3f'); for (let i = -2; i < 3; i++) box(c, 15, i * 7 - 1.4, 30, 2.8, 1.4, '#7fd8cf');
  }
  function beauty(c) {
    komnata(c, { stena: '#f1c593', uzor: 'polosy', panel: '#1b7f7b', lampy: L, pol: '#c08a58' });
    lampa(c, 96, 122, .9, '#e2b35e'); lampa(c, 600, 104, .85, '#e2b35e'); lampa(c, 952, 112, .85, '#e2b35e');
    // polki s flakonami
    [[214, 0], [306, 1]].forEach(([y, k]) => { polka(c, 28, y, 158, '#e0b987'); ['#2aa39c', '#f6e7d6', '#e29a86', '#0f5b5c', '#f3cf8e'].forEach((q, i) => flakon(c, 48 + i * 29, y, 21, 40 + ((i * 3 + k * 2) % 4) * 9, q)); });
    // tumba
    tenPol(c, 404, 466, 230, 22, .55);
    [[204, 1], [604, -1]].forEach(([x, k]) => liniya(c, [[x + 14 * k, 440], [x, 468]], 9, '#a9773a'));
    box(c, 192, 372, 424, 76, 6, lin(c, 0, 372, 0, 448, [[0, '#fff8ec'], [1, '#dcb995']]));
    for (let i = 0; i < 3; i++) { rr(c, 202 + i * 137, 388, 130, 52, 4); c.fillStyle = '#f7e6d0'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(130,74,32,.45)'; c.stroke(); shar(c, 267 + i * 137, 414, 6, '#d29b45'); }
    // zerkalo
    const zx = 326, zy = 236, R = 134;
    sten(c, 'rgba(90,34,8,.55)', 34, 14, 18, () => ell(c, zx, zy, R, R, '#b98436'));
    ell(c, zx, zy, R, R, lin(c, zx - R, zy - R, zx + R, zy + R, [[0, '#fff3cc'], [.3, '#dca955'], [.55, '#fbe3a4'], [.8, '#a56e28'], [1, '#e9bf70']]));
    ell(c, zx, zy, R - 30, R - 30, '#8a5a22');
    c.save(); c.beginPath(); c.arc(zx, zy, R - 34, 0, TAU); c.clip();
    c.fillStyle = lin(c, zx - 90, zy - 100, zx + 80, zy + 100, [[0, '#f4fffb'], [.4, '#a9d9d2'], [.75, '#6fb3ae'], [1, '#c4e3d8']]); c.fillRect(zx - R, zy - R, R * 2, R * 2);
    c.fillStyle = 'rgba(27,100,98,.5)'; c.fillRect(zx - R, zy + 52, R * 2, 90); siyanie(c, zx + 38, zy - 40, 60, '#fff0c4', .9);
    poly(c, [[zx - 70, zy - 110], [zx - 24, zy - 110], [zx - 96, zy + 110], [zx - 142, zy + 110]], 'rgba(255,255,255,.42)'); poly(c, [[zx - 10, zy - 110], [zx + 4, zy - 110], [zx - 68, zy + 110], [zx - 82, zy + 110]], 'rgba(255,255,255,.34)');
    c.restore();
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU - PI / 2, x = zx + Math.cos(a) * (R - 15), y = zy + Math.sin(a) * (R - 15); ell(c, x, y, 11, 11, rad(c, x, y, 0, 11, [[0, '#ffffff'], [.6, '#fff7d8'], [1, '#ffcf72']])); siyanie(c, x, y, 34, '#ffe2a0', .6); }
    // na tumbe
    box(c, 182, 360, 444, 15, 4, lin(c, 0, 360, 0, 375, [[0, '#ffffff'], [.4, '#f7e3cb'], [1, '#c4966a']]));
    ['#e29a86', '#2aa39c', '#f3cf8e'].forEach((q, i) => flakon(c, 204 + i * 27, 360, 23, 46 + i % 2 * 14, q));
    // fen na podstavke
    ell(c, 552, 360, 46, 7, '#a56e28'); box(c, 520, 290, 8, 70, 2, poperek(c, 520, 8, LATUN));
    sten(c, 'rgba(70,26,6,.45)', 14, 6, 9, () => v(c, 548, 238, 1.12, fen));
    // kreslo
    v(c, 800, 470, 1.1, () => {
      const q = '#17827e'; tenPol(c, 0, 0, 120, 19, .62);
      ell(c, 0, -7, 76, 13, lin(c, -76, 0, 76, 0, [[0, '#8a5a22'], [.25, '#fff0c2'], [.55, '#c6923f'], [1, '#7c4c1a']])); ell(c, 0, -11, 66, 9, LATUN[2]);
      box(c, -10, -92, 20, 82, 3, poperek(c, -10, 20, LATUN));
      sten(c, 'rgba(70,26,6,.5)', 24, 10, 10, () => box(c, -84, -306, 168, 190, [72, 72, 30, 30], q));
      box(c, -84, -306, 168, 190, [72, 72, 30, 30], rad(c, -20, -230, 10, 170, [[0, '#4bc0b6'], [.45, q], [1, '#0a4a4c']]));
      c.save(); rr(c, -84, -306, 168, 190, [72, 72, 30, 30]); c.clip(); // vertikalnye valiki velyura
      for (let i = -3; i <= 3; i++) { c.fillStyle = lin(c, i * 26 - 13, 0, i * 26 + 13, 0, [[0, 'rgba(3,40,42,.5)'], [.35, 'rgba(160,240,226,.28)'], [1, 'rgba(3,40,42,.42)']]); c.fillRect(i * 26 - 13, -306, 26, 200); } c.restore();
      c.lineWidth = 5; c.strokeStyle = LATUN[2]; rr(c, -84, -306, 168, 190, [72, 72, 30, 30]); c.stroke();
      kozha(c, -92, -146, 184, 58, 24, q);
      [-1, 1].forEach(k => { kozha(c, k * 98 - 18, -196, 36, 108, 17, '#1b8f89'); });
    });
    rastenie(c, 972, 476, .86, '#f6e7d2');
  }
  const L = [[96, 122], [600, 104], [952, 112]];

  // ==================== 2. BARBERSHOP ====================
  function hrom(c, x, y, w, h, r, m = STAL) {
    box(c, x, y, w, h, r, poperek(c, x, w, m));
    box(c, x, y, w, h, r, lin(c, 0, y, 0, y + h, [[0, 'rgba(255,255,255,.6)'], [.3, 'rgba(255,255,255,0)'], [.7, 'rgba(60,24,8,0)'], [1, 'rgba(40,14,4,.5)']]));
  }
  function stolb(c, cx, y0, y1, R) { // stolb barbershopa: vintovye polosy na cilindre
    const h = y1 - y0;
    sten(c, 'rgba(70,24,6,.6)', 30, 18, 14, () => box(c, cx - R, y0 - 30, R * 2, h + 60, 16, '#8a3a2a'));
    siyanie(c, cx, (y0 + y1) / 2, 210, '#ffe6c0', .55);
    c.save(); rr(c, cx - R, y0 - 4, R * 2, h + 8, 4); c.clip(); c.fillStyle = '#fffaf0'; c.fillRect(cx - R, y0 - 4, R * 2, h + 8);
    const P = 132, rise = 96;
    [[0, .3, '#dc1f2c'], [.5, .8, '#17409c']].forEach(b => { for (let k = -2; k < 5; k++) { const p = [], q = y0 + k * P; for (let i = 0; i <= 24; i++) { const a = i / 24 - .5; p.push([cx + R * Math.sin(a * PI), q + b[0] * P - a * rise]); } for (let i = 24; i >= 0; i--) { const a = i / 24 - .5; p.push([cx + R * Math.sin(a * PI), q + b[1] * P - a * rise]); } poly(c, p, b[2]); } });
    c.fillStyle = lin(c, cx - R, 0, cx + R, 0, [[0, 'rgba(50,14,10,.66)'], [.16, 'rgba(60,20,10,.12)'], [.34, 'rgba(255,255,255,.12)'], [.62, 'rgba(60,20,10,0)'], [.86, 'rgba(50,14,10,.32)'], [1, 'rgba(40,10,6,.74)']]); c.fillRect(cx - R, y0 - 4, R * 2, h + 8);
    c.fillStyle = lin(c, 0, y0, 0, y1, [[0, 'rgba(40,10,6,.5)'], [.09, 'rgba(40,10,6,0)'], [.9, 'rgba(40,10,6,0)'], [1, 'rgba(40,10,6,.5)']]); c.fillRect(cx - R, y0 - 4, R * 2, h + 8); c.restore();
    box(c, cx - R * .74, y0 + 8, R * .22, h - 16, R * .11, lin(c, 0, y0, 0, y1, [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,.3)']]));
    hrom(c, cx - R - 10, y0 - 24, R * 2 + 20, 26, 7, LATUN); hrom(c, cx - R - 10, y1 - 2, R * 2 + 20, 26, 7, LATUN);
    c.beginPath(); c.ellipse(cx, y0 - 23, R - 2, 27, 0, PI, 0); c.closePath(); c.fillStyle = poperek(c, cx - R, R * 2, LATUN); c.fill(); shar(c, cx, y0 - 56, 15, '#dba758');
    c.beginPath(); c.moveTo(cx - R, y1 + 23); c.bezierCurveTo(cx - R, y1 + 46, cx - 14, y1 + 42, cx - 10, y1 + 56); c.lineTo(cx + 10, y1 + 56); c.bezierCurveTo(cx + 14, y1 + 42, cx + R, y1 + 46, cx + R, y1 + 23); c.closePath(); c.fillStyle = poperek(c, cx - R, R * 2, LATUN); c.fill(); shar(c, cx, y1 + 62, 11, '#dba758');
  }
  function kresloBarber(c) { // vid sboku, licom vlevo; nachalo na polu
    const q = '#8a2622', T = 'rgba(60,20,4,.5)';
    tenPol(c, 0, 0, 160, 22, .66);
    ell(c, 0, -9, 88, 16, poperek(c, -88, 176, STAL)); ell(c, 0, -15, 72, 11, '#dcd7d2');
    hrom(c, -34, -54, 68, 40, [10, 10, 4, 4]); hrom(c, -18, -120, 36, 72, 4);
    [[-62, -118], [-84, -138]].forEach(([a, b]) => trubka(c, 10, STAL, k => { k.moveTo(a, -118); k.bezierCurveTo(a - 34, -112, b - 8, -84, b - 4, -40); })); // podnozhka
    v(c, -138, -36, 1, () => { box(c, -50, -9, 104, 20, 8, vdol(c, -9, 20, STAL)); box(c, -42, -14, 88, 11, 5, '#2a211c'); for (let i = 0; i < 9; i++) box(c, -36 + i * 9, -14, 3, 9, 1, '#6a5d54'); }, -.16);
    // spinka
    sten(c, T, 20, 12, 8, () => v(c, 66, -140, 1, () => box(c, -28, -176, 48, 186, 22, q), .2));
    v(c, 66, -140, 1, () => {
      box(c, 16, -180, 20, 188, 9, poperek(c, 16, 20, STAL)); kozha(c, -32, -186, 56, 200, 24, q);
      for (let i = 1; i < 5; i++) { const y = -186 + i * 40; c.beginPath(); c.moveTo(-32, y); c.quadraticCurveTo(-4, y + 9, 22, y); c.lineWidth = 3.4; c.strokeStyle = 'rgba(30,2,0,.5)'; c.stroke(); c.beginPath(); c.moveTo(-30, y + 5); c.quadraticCurveTo(-4, y + 14, 20, y + 5); c.lineWidth = 2; c.strokeStyle = 'rgba(255,180,150,.42)'; c.stroke(); }
      box(c, -8, -200, 12, 22, 2, poperek(c, -8, 12, STAL)); kozha(c, -34, -232, 50, 42, 17, q);
    }, .2);
    hrom(c, -92, -122, 172, 14, 5); kozha(c, -106, -170, 190, 52, 22, q);
    liniya(c, [[-88, -132], [68, -132]], 2, 'rgba(255,190,160,.4)');
    trubka(c, 12, STAL, k => { k.moveTo(-64, -134); k.bezierCurveTo(-92, -170, -92, -208, -62, -214); k.lineTo(62, -214); });
    kozha(c, -86, -236, 134, 25, 12, '#742019');
  }
  function barber(c) {
    komnata(c, { stena: '#dfa868', uzor: 'kirpich', panel: '#24365f', lampy: [[372, 120], [846, 118]], pol: '#c9a27a', plity: 'rgba(50,28,24,.72)' });
    // zerkalo v rame i polka
    sten(c, 'rgba(70,24,6,.5)', 22, 8, 12, () => box(c, 436, 92, 262, 214, 12, '#5b2f16'));
    box(c, 436, 92, 262, 214, 12, lin(c, 436, 92, 698, 306, [[0, '#a8683a'], [.5, '#5b2f16'], [1, '#8a5128']]));
    c.save(); rr(c, 450, 106, 234, 186, 5); c.clip(); c.fillStyle = lin(c, 450, 106, 684, 292, [[0, '#fff6df'], [.5, '#e9cfa9'], [1, '#c59a70']]); c.fillRect(450, 106, 234, 186); siyanie(c, 640, 130, 90, '#fff0c4', .8);
    poly(c, [[500, 100], [556, 100], [470, 300], [414, 300]], 'rgba(255,255,255,.45)'); poly(c, [[576, 100], [592, 100], [506, 300], [490, 300]], 'rgba(255,255,255,.35)'); c.restore();
    lampa(c, 372, 120, .95, '#2b2320'); lampa(c, 846, 118, .95, '#2b2320');
    // polki sprava
    [[232, 0], [308, 1]].forEach(([y, k]) => { polka(c, 806, y, 194, '#8a4f28'); if (k) { polotenca(c, 818, y, 74, ['#fff3e0', '#b3352f', '#fff3e0']); flakon(c, 920, y, 24, 50, '#c87f2e', '#2a211c'); flakon(c, 950, y, 22, 40, '#24365f'); flakon(c, 978, y, 24, 54, '#6b2a1c', '#2a211c'); } else ['#6b2a1c', '#e2b35e', '#24365f', '#3f5a3a', '#c87f2e', '#f3e2c8'].forEach((q, i) => flakon(c, 826 + i * 31, y, 24, 46 + (i * 5 % 3) * 9, q, i % 2 ? '#2a211c' : '#e8bd72')); });
    // komod pod zerkalom
    stol(c, 772, 372, 236, '#8a4f28', 462); flakon(c, 800, 372, 26, 52, '#f3e2c8'); v(c, 902, 371, 1, () => { box(c, -34, -36, 68, 36, 6, lin(c, 0, -36, 0, 0, [[0, '#6a5d54'], [1, '#1c1613']])); [-20, -4, 12].forEach((x, i) => { box(c, x, -66 - i * 5, 7, 40, 2, i === 1 ? '#c02a2c' : '#e6dfd6'); }); });
    stolb(c, 190, 168, 372, 62);
    v(c, 580, 480, 1.1, kresloBarber);
  }

  // ==================== 3. STO ====================
  function mashina(c) { // licom vpravo, dlina 440, niz kolyos y=0
    const K = '#d8342a';
    const kuzov = () => { c.beginPath(); c.moveTo(14, -36); c.lineTo(7, -92); c.quadraticCurveTo(6, -116, 24, -124); c.lineTo(54, -176); c.quadraticCurveTo(64, -194, 92, -196); c.lineTo(204, -196); c.quadraticCurveTo(236, -195, 258, -174); c.lineTo(302, -128); c.quadraticCurveTo(386, -122, 416, -98); c.quadraticCurveTo(434, -84, 432, -54); c.quadraticCurveTo(431, -34, 412, -34); c.lineTo(28, -34); c.quadraticCurveTo(16, -34, 14, -36); c.closePath(); };
    sten(c, 'rgba(70,24,6,.5)', 24, 8, 12, () => { kuzov(); c.fillStyle = K; c.fill(); });
    kuzov(); c.fillStyle = lin(c, 0, -196, 0, -34, [[0, '#ff9a7c'], [.12, '#f0553f'], [.42, '#e23c2e'], [.5, '#ff7a5e'], [.58, K], [1, '#7c120f']]); c.fill();
    c.save(); kuzov(); c.clip(); c.fillStyle = 'rgba(30,8,6,.55)'; c.fillRect(0, -46, 440, 14); c.fillStyle = 'rgba(255,235,215,.5)'; c.fillRect(20, -118, 396, 3); c.restore();
    // okna
    const st = lin(c, 0, -182, 40, -126, [[0, '#fff4d8'], [.45, '#a8cbd0'], [1, '#41606c']]);
    c.beginPath(); c.moveTo(48, -128); c.lineTo(72, -172); c.quadraticCurveTo(78, -182, 94, -182); c.lineTo(148, -182); c.lineTo(148, -128); c.closePath(); c.fillStyle = st; c.fill();
    c.beginPath(); c.moveTo(160, -128); c.lineTo(160, -182); c.lineTo(204, -182); c.quadraticCurveTo(228, -181, 244, -167); c.lineTo(282, -128); c.closePath(); c.fillStyle = st; c.fill();
    poly(c, [[186, -182], [204, -182], [176, -128], [160, -128], [160, -136]], 'rgba(255,255,255,.5)'); poly(c, [[108, -182], [124, -182], [94, -128], [78, -128]], 'rgba(255,255,255,.4)');
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(80,8,6,.65)'; c.beginPath(); c.moveTo(154, -188); c.lineTo(154, -46); c.moveTo(290, -128); c.quadraticCurveTo(294, -80, 280, -46); c.stroke();
    box(c, 164, -108, 26, 7, 3, STAL[1]); box(c, 56, -108, 26, 7, 3, STAL[1]); kozha(c, 268, -146, 24, 18, 7, '#c22a22');
    ell(c, 412, -86, 13, 17, '#fff7dc', .3); siyanie(c, 416, -86, 60, '#fff0b8', .8); box(c, 6, -106, 11, 28, 4, '#ff5a30'); box(c, 392, -58, 46, 13, 6, vdol(c, -58, 13, STAL)); box(c, 2, -58, 44, 13, 6, vdol(c, -58, 13, STAL));
    [94, 340].forEach(x => { c.beginPath(); c.arc(x, -42, 52, PI, 0); c.closePath(); c.fillStyle = '#2a0c0a'; c.fill(); koleso(c, x, -41, 41, 1); });
  }
  function koleso(c, x, y, r, prosto) { // koleso speredi: shina, litoy disk
    v(c, x, y, r / 100, () => {
      ell(c, 0, 0, 100, 100, rad(c, 0, 0, 58, 100, [[0, '#4e4845'], [.35, '#2a2624'], [.7, '#3d3835'], [.88, '#1a1716'], [1, '#0d0b0b']], -14, -18));
      if (!prosto) { c.lineWidth = 4.2; c.strokeStyle = '#0a0808'; c.beginPath(); for (let i = 0; i < 84; i++) { const a = i / 84 * TAU; c.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); c.lineTo(Math.cos(a + .035) * 100.8, Math.sin(a + .035) * 100.8); } c.lineCap = 'butt'; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,225,190,.24)';[74, 84, 89].forEach(q => { c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); }); }
      c.lineWidth = 5; c.strokeStyle = 'rgba(255,225,185,.42)'; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 80, -2.5, -1.2); c.stroke();
      ell(c, 0, 0, 68, 68, lin(c, -60, -60, 60, 60, [[0, '#ffffff'], [.4, '#a49e9b'], [.6, '#f2ece6'], [1, '#6f6866']])); ell(c, 0, 0, 61, 61, rad(c, 0, 0, 5, 61, [[0, '#5a504b'], [1, '#1d1715']]));
      if (!prosto) { ell(c, 0, 0, 44, 44, '#8d8681'); ell(c, 0, 0, 41, 41, lin(c, -40, -40, 40, 40, [[0, '#d5cec8'], [.5, '#7b7470'], [1, '#b5aea8']])); box(c, 22, -30, 26, 44, 8, '#d23327'); }
      for (let i = 0; i < 5; i++) v(c, 0, 0, 1, () => { // spicy-vilki
        [-1, 1].forEach(k => { poly(c, [[k * 3, -12], [k * 11, -14], [k * 21, -63], [k * 10, -64]], lin(c, -20, 0, 20, 0, [[0, '#ffffff'], [.5, '#d2cbc5'], [1, '#8d8681']])); });
      }, i / 5 * TAU);
      ell(c, 0, 0, 20, 20, lin(c, -18, -18, 18, 18, [[0, '#ffffff'], [.5, '#bdb6b0'], [1, '#6f6866']])); ell(c, 0, 0, 9, 9, '#e0672d');
      if (!prosto) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - .3; ell(c, Math.cos(a) * 15, Math.sin(a) * 15, 2.6, 2.6, '#3a322d'); }
    });
  }
  function shina(c, x, y, w, h) { // shina lezhit, vid sboku
    box(c, x, y, w, h, h * .42, lin(c, x, 0, x + w, 0, [[0, '#0d0b0b'], [.2, '#5a524d'], [.45, '#37312e'], [.8, '#1c1816'], [1, '#0d0b0b']]));
    c.save(); rr(c, x, y, w, h, h * .42); c.clip();
    c.beginPath(); for (let i = 0; i <= 26; i++) { const a = (i / 26 - .5) * PI, q = x + w / 2 + Math.sin(a) * w * .5; c.moveTo(q - 4, y + h * .2); c.lineTo(q + 3, y + h * .5); c.lineTo(q - 4, y + h * .8); } c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke();
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x, y + h * .47, w, 3); c.fillStyle = 'rgba(255,225,185,.34)'; c.fillRect(x + h * .4, y + 2, w - h * .8, 3.4); c.fillStyle = lin(c, 0, y + h * .7, 0, y + h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]); c.fillRect(x, y + h * .7, w, h * .3); c.restore();
  }
  function sto(c) {
    komnata(c, { stena: '#e8b56f', uzor: 'plitka', panel: '#3e4650', panelY: 330, lampy: [[340, 104], [820, 104]], pol: '#9c8570' });
    // schit s instrumentom
    sten(c, 'rgba(70,24,6,.45)', 18, 6, 9, () => box(c, 664, 128, 306, 158, 6, '#4a525c'));
    box(c, 664, 128, 306, 158, 6, lin(c, 664, 128, 970, 286, [[0, '#6b7580'], [1, '#39414a']]));
    c.fillStyle = 'rgba(15,18,22,.5)'; c.beginPath(); for (let j = 0; j < 8; j++) for (let i = 0; i < 17; i++) { c.moveTo(675 + i * 17.8, 139 + j * 19); c.arc(673 + i * 17.8, 139 + j * 19, 2, 0, TAU); } c.fill();
    [130, 116, 102, 90, 78].forEach((l, i) => { v(c, 694 + i * 33, 146 + l / 2, 1, () => { v(c, 3, -4, 1, () => gayka(c, l, 'rgba(10,8,8,.5)')); gayka(c, l, lin(c, 0, -14, 0, 14, [[0, '#ffffff'], [.5, '#d8d2cc'], [1, '#8a8480']])); }, PI / 2); });
    v(c, 872, 268, 1, () => otvertka(c, 116, '#f0a92c')); v(c, 902, 268, 1, () => otvertka(c, 104, '#d8342a'));
    box(c, 934, 160, 11, 108, 4, poperek(c, 934, 11, ['#7a3f18', '#f3bd7c', '#c98443', '#a5642c', '#6b3412', '#a5642c'])); box(c, 916, 144, 48, 24, 5, vdol(c, 144, 24, STAL));
    lampa(c, 820, 104, .8, '#f0b432'); lampa(c, 340, 104, .8, '#f0b432');
    // shkaf-telezhka
    tenPol(c, 820, 470, 170, 20, .6);
    [[718], [912]].forEach(([x]) => { ell(c, x, 462, 12, 12, '#1c1816'); ell(c, x, 462, 5, 5, '#b9b4b0'); });
    box(c, 690, 324, 252, 130, 8, lin(c, 690, 0, 942, 0, [[0, '#ff6a4c'], [.2, '#dd382c'], [1, '#86150f']])); box(c, 682, 314, 268, 16, 5, lin(c, 0, 314, 0, 330, [[0, '#55504c'], [1, '#1c1816']]));
    for (let i = 0; i < 4; i++) { const y = 336 + i * 28; box(c, 700, y, 232, 24, 3, lin(c, 0, y, 0, y + 24, [[0, '#ff8063'], [.15, '#e0402f'], [1, '#ab2018']])); box(c, 712, y + 6, 208, 7, 3, vdol(c, y + 6, 7, STAL)); }
    [['#f0b432', 716], ['#2f5f8a', 752]].forEach(([q, x]) => { box(c, x, 268, 32, 46, [5, 12, 4, 4], lin(c, x, 0, x + 32, 0, [[0, svet(q, .5)], [.5, q], [1, temn(q, .45)]])); box(c, x + 4, 260, 11, 10, 2, '#2a211c'); box(c, x + 5, 284, 22, 18, 2, '#fff1d8'); }); shina(c, 806, 280, 120, 34);
    // podyomnik i mashina
    siyanie(c, 320, 400, 260, '#ffd896', .4); tenPol(c, 320, 468, 330, 22, .55);
    const post = x => { box(c, x - 40, 456, 80, 13, 3, '#24303c'); box(c, x - 17, 112, 34, 348, 4, lin(c, x - 17, 0, x + 17, 0, [[0, '#1c4a78'], [.25, '#8fc0e6'], [.5, '#3378b4'], [1, '#143658']])); box(c, x - 4, 120, 8, 330, 2, '#0d2338'); box(c, x - 22, 104, 44, 14, 4, '#f0b432'); };
    post(66); post(588);
    v(c, 106, 318, 1, mashina);
    box(c, 40, 316, 574, 24, 4, lin(c, 0, 316, 0, 340, [[0, '#ffe08a'], [.2, '#f0b432'], [1, '#9a6410']]));
    c.save(); rr(c, 40, 316, 574, 24, 4); c.clip(); for (let i = 0; i < 20; i++) poly(c, [[44 + i * 32, 322], [58 + i * 32, 322], [46 + i * 32, 336], [32 + i * 32, 336]], '#2a211c'); c.restore();
    c.fillStyle = lin(c, 0, 340, 0, 372, [[0, 'rgba(50,18,4,.45)'], [1, 'rgba(50,18,4,0)']]); c.fillRect(84, 340, 486, 32);
    koleso(c, 188, 420, 50); shina(c, 356, 436, 128, 32); shina(c, 360, 404, 120, 32);
  }

  // ==================== 4. ZAPCHASTI ====================
  function korobka(c, x, y, w, h, cv) {
    box(c, x, y - h, w, h, 2, lin(c, x, y - h, x + w, y, [[0, svet(cv, .34)], [.4, cv], [1, temn(cv, .3)]])); c.fillStyle = 'rgba(255,240,205,.55)'; c.fillRect(x, y - h, w, 2); c.fillStyle = 'rgba(90,40,10,.28)'; c.fillRect(x + w * .42, y - h, w * .16, h * .4);
    box(c, x + w * .1, y - h * .42, w * .38, h * .28, 1.5, 'rgba(255,250,238,.88)'); c.fillStyle = 'rgba(60,25,8,.55)'; for (let i = 0; i < 5; i++) c.fillRect(x + w * (.14 + i * .06), y - h * .37, w * .025, h * .17);
  }
  function parts(c) {
    komnata(c, { stena: '#e9b06d', uzor: 'kirpich', lampy: [[150, 118], [560, 112], [900, 112]], pol: '#a07a58' });
    // stellazh
    c.fillStyle = 'rgba(90,40,12,.32)'; c.fillRect(506, 96, 500, 326);
    const r = rng(12), q = ['#d79a58', '#e0672d', '#c98849', '#2f5f8a', '#e8b878', '#c98849', '#b3352f', '#e3ab66'];
    [188, 280, 372].forEach((y, j) => { let x = 520; while (x < 978) { const w = Math.min(48 + r() * 42, 994 - x), h = 40 + r() * 34; if (w > 24) korobka(c, x, y, w - 4, h, q[(r() * 8) | 0]); x += w; } box(c, 504, y, 504, 11, 2, vdol(c, y, 11, ['#2a3440', '#8c9cab', '#566676', '#3a4754', '#222b35', '#8c9cab'])); c.fillStyle = lin(c, 0, y + 11, 0, y + 30, [[0, 'rgba(50,18,4,.45)'], [1, 'rgba(50,18,4,0)']]); c.fillRect(512, y + 11, 488, 19); });
    [504, 752, 996].forEach(x => box(c, x, 88, 13, 376, 2, poperek(c, x, 13, ['#222b35', '#8c9cab', '#566676', '#3a4754', '#222b35', '#566676'])));
    lampa(c, 150, 118, .85, '#39404a'); lampa(c, 560, 112, .8, '#39404a'); lampa(c, 900, 112, .8, '#39404a');
    // stopka shin
    tenPol(c, 640, 474, 170, 26, .72);
    [[0, 0], [5, 1], [-4, 2], [2, 3]].forEach(([d, i]) => shina(c, 530 + d, 412 - i * 57, 224, 60));
    ell(c, 644, 252, 100, 16, '#4a433f'); ell(c, 644, 252, 62, 10, '#0d0b0b'); c.beginPath(); c.ellipse(644, 251, 98, 15, 0, PI * 1.05, PI * 1.7); c.lineWidth = 3; c.strokeStyle = 'rgba(255,230,190,.55)'; c.stroke();
    // amortizator i kanistry
    v(c, 838, 470, 1.04, () => { tenPol(c, 0, 0, 60, 12, .6); box(c, -7, -230, 14, 76, 2, poperek(c, -7, 14, STAL)); box(c, -17, -128, 34, 118, 6, poperek(c, -17, 34, CHERN)); ell(c, 0, -10, 15, 12, '#8d8a8c'); ell(c, 0, -10, 6, 5, '#1c1816'); ell(c, 0, -232, 14, 12, '#8d8a8c'); ell(c, 0, -232, 6, 5, '#1c1816');
      for (let i = 0; i < 7; i++) trubka(c, 12, ['#7a1a10', '#ffb090', '#e2452c', '#c9341f', '#7a1a10', '#e2452c'], k => { k.moveTo(-31, -88 - i * 19); k.quadraticCurveTo(0, -78 - i * 19, 31, -98 - i * 19); }); box(c, -37, -224, 74, 11, 4, vdol(c, -224, 11, STAL)); box(c, -35, -84, 70, 11, 4, vdol(c, -84, 11, STAL)); });
    [['#e0672d', 896, 104], ['#2f5f8a', 958, 90]].forEach(([k, x, h]) => { tenPol(c, x + 27, 472, 42, 9, .6); box(c, x, 472 - h, 56, h, [8, 22, 5, 5], lin(c, x, 0, x + 56, 0, [[0, temn(k, .1)], [.2, svet(k, .55)], [.45, k], [1, temn(k, .5)]])); box(c, x + 7, 460 - h, 18, 15, 3, '#2a211c'); box(c, x + 8, 472 - h * .62, 40, h * .4, 3, '#fff1d8'); box(c, x + 14, 472 - h * .5, 28, 6, 3, k); });
    // glavnoe koleso
    tenPol(c, 264, 480, 200, 24, .75);
    sten(c, 'rgba(60,20,4,.55)', 30, 16, 10, () => ell(c, 256, 302, 176, 176, '#1a1716')); koleso(c, 256, 302, 180);
  }

  // ==================== 5. CVETY ====================
  function roza(c, x, y, r, cv, a0 = 0) {
    ell(c, x + r * .08, y + r * .14, r * 1.06, r * 1.02, 'rgba(50,10,10,.28)');
    [[7, .62, .56, .28], [6, .42, .46, .08], [5, .22, .36, -.08]].forEach(([n, d, q, t], j) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + j * .5, px = x + Math.cos(a) * r * d, py = y + Math.sin(a) * r * d, k = t > 0 ? temn(cv, t) : svet(cv, -t); ell(c, px, py, r * q, r * q * .84, rad(c, px, py, 0, r * q, [[0, temn(k, .12)], [.62, k], [1, svet(k, .5)]], px - Math.cos(a) * r * .2, py - Math.sin(a) * r * .2), a + PI / 2); } });
    c.lineCap = 'round'; c.lineWidth = Math.max(1, r * .08); c.strokeStyle = temn(cv, .42); c.beginPath(); for (let i = 0; i < 16; i++) { const a = a0 + i * .62, q = r * .025 * i; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .9); } c.stroke();
  }
  function romashka(c, x, y, r, cv = '#fffaf0', a0 = 0, sr = '#f0b02c') { for (let i = 0; i < 12; i++) { const a = a0 + i / 12 * TAU; ell(c, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .42, r * .17, i % 2 ? cv : temn(cv, .1), a); } shar(c, x, y, r * .3, sr, .4); }
  function tyulpan(c, x, y, r, cv, a = 0) { v(c, x, y, r / 20, () => { c.beginPath(); c.moveTo(-17, -20); c.bezierCurveTo(-24, 8, -14, 22, 0, 22); c.bezierCurveTo(14, 22, 24, 8, 17, -20); c.quadraticCurveTo(10, -14, 8, -6); c.quadraticCurveTo(6, -20, 0, -27); c.quadraticCurveTo(-6, -20, -8, -6); c.quadraticCurveTo(-10, -14, -17, -20); c.fillStyle = lin(c, -20, 0, 20, 0, [[0, temn(cv, .2)], [.3, svet(cv, .4)], [.6, cv], [1, temn(cv, .35)]]); c.fill(); c.beginPath(); c.moveTo(0, -26); c.bezierCurveTo(-13, -8, -10, 14, 0, 21); c.bezierCurveTo(10, 14, 13, -8, 0, -26); c.fillStyle = lin(c, 0, -26, 0, 22, [[0, svet(cv, .45)], [1, cv]]); c.fill(); }, a); }
  // buket: kupol cvetov nad vedrom; vid 0 rozy, 1 tyulpany, 2 romashki s lavandoy, 3 piony i zelen
  function buket(c, x, y, s, vid, cveta, posuda, zern) {
    v(c, x, y, s, () => {
      const r = rng(zern); tenPol(c, 6, 0, 78, 17, .66);
      for (let i = 0; i < 26; i++) { const a = lerp(-1.5, 1.5, (i * 11 % 26) / 25); list(c, a * 14, -92, a * .95, 112 + r() * 42 - Math.abs(a) * 14, 12 + r() * 8, mix('#28502e', '#8aa85a', r())); }
      if (vid === 2) for (let i = 0; i < 13; i++) { const a = lerp(-1, 1, i / 12) + (r() - .5) * .1, l = 134 + r() * 38; v(c, 0, -80, 1, () => { liniya(c, [[0, 0], [0, -l]], 2, '#5d7a3c'); for (let k = 0; k < 9; k++) ell(c, k % 2 ? 4 : -4, -l + k * 6.5, 5.4, 4, k % 3 ? '#7c5fb4' : '#a98ad6'); }, a); }
      const p = []; const R = 82, n = vid === 1 ? 12 : 21;
      for (let i = 0; i < n; i++) { const d = Math.sqrt((i + .4) / n), a = i * 2.39996; p.push([Math.cos(a) * d * R, -146 + Math.sin(a) * d * 60, d, i]); }
      p.sort((a, b) => b[2] - a[2]);
      p.forEach(([px, py, d, i]) => { const k = cveta[i % cveta.length], q = (vid === 1 ? 23 : vid === 2 ? 23 : 25) * (1.1 - d * .2) * (.92 + r() * .16); if (vid === 1) { const w = px * 1.12, h = py - 12, g = px / R * .55; liniya(c, [[w * .3, -96], [w, h + 14]], 4, '#54783a'); ell(c, w + 3, h + 5, 25, 30, 'rgba(38,28,8,.42)', g); tyulpan(c, w, h, 24, d > .6 ? temn(k, .12) : k, g); } else if (vid === 2) romashka(c, px, py, q, k, r() * 3); else roza(c, px, py, q, k, r() * 6); });
      if (vid === 3) for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 50 + r() * 44; for (let k = 0; k < 3; k++) ell(c, Math.cos(a) * d + k * 5 - 5, -150 + Math.sin(a) * d * .72 + (k % 2) * 6, 3.6, 3.6, '#fffaf0'); }
      if (posuda === 'vedro') {
        poly(c, [[-49, -96], [49, -96], [38, 0], [-38, 0]], poperek(c, -49, 98, ['#7a7672', '#fbf6ee', '#cfc7be', '#a29a92', '#6f6862', '#b9b0a6'])); [-70, -28].forEach(q => { c.fillStyle = 'rgba(70,50,40,.35)'; c.fillRect(-45, q, 90, 2.5); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-45, q + 2.5, 90, 2); }); box(c, -52, -101, 104, 9, 4, vdol(c, -101, 9, STAL));
      } else { const k = posuda; c.beginPath(); c.moveTo(-30, -100); c.bezierCurveTo(-30, -78, -52, -66, -50, -36); c.bezierCurveTo(-48, -10, -34, 0, -26, 0); c.lineTo(26, 0); c.bezierCurveTo(34, 0, 48, -10, 50, -36); c.bezierCurveTo(52, -66, 30, -78, 30, -100); c.closePath(); c.fillStyle = lin(c, -50, 0, 50, 0, [[0, temn(k, .22)], [.27, svet(k, .7)], [.5, k], [1, temn(k, .5)]]); c.fill(); box(c, -34, -104, 68, 9, 4, svet(k, .35)); ell(c, -26, -46, 5, 18, 'rgba(255,255,255,.7)', .15); }
      c.fillStyle = lin(c, 0, -98, 0, -76, [[0, 'rgba(40,20,5,.42)'], [1, 'rgba(40,20,5,0)']]); c.fillRect(-46, -94, 92, 18);
    });
  }
  function flowers(c) {
    komnata(c, { stena: '#f0c78f', uzor: 'doski', lampy: [[250, 108], [512, 100], [776, 108]], pol: '#a9713f' });
    // polki i podvesnaya zelen
    polka(c, 24, 214, 176, '#9a6234'); polka(c, 826, 214, 176, '#9a6234');
    [[58, 1], [112, 2], [166, 4], [860, 5], [914, 6], [968, 8]].forEach(([x, z], i) => rastenie(c, x, 213, .5, ['#e08a62', '#f6e7d2', '#4d7a6a'][i % 3], z));
    lampa(c, 250, 108, .85, '#5c7a4a'); lampa(c, 512, 100, .85, '#5c7a4a'); lampa(c, 776, 108, .85, '#5c7a4a');
    // stupenka szadi
    stol(c, 210, 344, 604, '#b0743e', 440);
    buket(c, 344, 346, 1, 2, ['#fffaf0', '#fff1d0'], '#3f8a8a', 21);
    buket(c, 668, 346, 1.02, 1, ['#f2a21f', '#ffd257', '#ee6a34'], 'vedro', 9);
    buket(c, 132, 478, 1.28, 1, ['#e2486e', '#f58aa2', '#c22c5c'], 'vedro', 5);
    buket(c, 506, 482, 1.42, 0, ['#d3223c', '#e8475a', '#b01832', '#f06a72'], '#f6ead8', 3);
    buket(c, 884, 478, 1.3, 3, ['#f7a9b8', '#fde0dc', '#ef7f9c'], '#5a86a8', 14);
  }

  // ==================== 6. STOMATOLOGIYA ====================
  function zubPut(c) { // vysota ~200, centr v nule
    c.moveTo(0, -78); c.bezierCurveTo(-24, -102, -84, -106, -92, -48); c.bezierCurveTo(-98, -4, -70, 14, -66, 48); c.bezierCurveTo(-62, 86, -54, 104, -40, 102); c.bezierCurveTo(-22, 100, -26, 34, 0, 32); c.bezierCurveTo(26, 34, 22, 100, 40, 102); c.bezierCurveTo(54, 104, 62, 86, 66, 48); c.bezierCurveTo(70, 14, 98, -4, 92, -48); c.bezierCurveTo(84, -106, 24, -102, 0, -78); c.closePath();
  }
  function dental(c) {
    komnata(c, { stena: '#dca468', uzor: 'plitka', panel: '#2f7f90', panelY: 330, lampy: [[44, 116], [590, 108], [952, 116]], pol: '#d3b48e' });
    lampa(c, 44, 116, .8, '#fff', 'shar'); lampa(c, 590, 108, .75, '#fff', 'shar'); lampa(c, 952, 116, .8, '#fff', 'shar');
    
    // zub na podiume
    tenPol(c, 300, 474, 190, 20, .55); box(c, 170, 436, 260, 34, 10, lin(c, 170, 0, 430, 0, [[0, '#2b7f94'], [.25, '#a9e0e6'], [.55, '#5fb0be'], [1, '#246878']])); ell(c, 300, 437, 130, 13, '#d6f3f3');
    ell(c, 300, 437, 84, 8, 'rgba(30,90,104,.45)'); ell(c, 300, 272, 204, 178, lin(c, 0, 76, 0, 448, [[0, '#2c7f92'], [1, '#1c5a6c']])); c.lineWidth = 6; c.strokeStyle = '#ffe9b8'; c.stroke(); siyanie(c, 300, 272, 214, '#9fe6ea', .55); tenPol(c, 300, 474, 190, 20, .55); box(c, 170, 436, 260, 34, 10, lin(c, 170, 0, 430, 0, [[0, '#2b7f94'], [.25, '#a9e0e6'], [.55, '#5fb0be'], [1, '#246878']])); ell(c, 300, 437, 130, 13, '#d6f3f3'); ell(c, 300, 437, 84, 8, 'rgba(30,90,104,.45)');
    v(c, 300, 276, 1.56, () => {
      sten(c, 'rgba(90,40,10,.5)', 30, 8, 12, () => { c.beginPath(); zubPut(c); c.fillStyle = '#fff'; c.fill(); });
      c.beginPath(); zubPut(c); c.fillStyle = rad(c, -10, -20, 10, 150, [[0, '#ffffff'], [.5, '#fbfdfb'], [.78, '#d3e8ea'], [1, '#8fbcc6']], -30, -50); c.fill();
      c.save(); c.beginPath(); zubPut(c); c.clip(); c.fillStyle = lin(c, 40, 0, 96, 0, [[0, 'rgba(90,160,175,0)'], [1, 'rgba(90,160,175,.5)']]); c.fillRect(0, -110, 100, 220); c.fillStyle = lin(c, 0, 20, 0, 104, [[0, 'rgba(255,190,110,0)'], [1, 'rgba(255,180,100,.34)']]); c.fillRect(-100, 20, 200, 90); c.restore();
      c.beginPath(); c.moveTo(-28, -76); c.quadraticCurveTo(0, -48, 30, -76); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = 'rgba(120,175,185,.4)'; c.stroke();
      c.beginPath(); c.moveTo(-76, -34); c.bezierCurveTo(-74, -66, -58, -80, -40, -80); c.lineWidth = 11; c.strokeStyle = '#ffffff'; c.stroke(); ell(c, -72, -12, 5, 8, '#ffffff', .2);
    });
    iskra(c, 434, 150, 36); iskra(c, 470, 212, 16); iskra(c, 146, 196, 22, .95); siyanie(c, 434, 150, 54, '#ffffff', .6);
    // kreslo vraza
    v(c, 768, 474, 1.06, () => {
      const q = '#2f93a6'; tenPol(c, 0, 0, 190, 20, .6);
      box(c, -72, -20, 144, 20, 9, lin(c, 0, -20, 0, 0, [[0, '#ffffff'], [1, '#a9b3b2']])); box(c, -30, -84, 60, 70, 10, lin(c, -30, 0, 30, 0, [[0, '#c6cfce'], [.3, '#ffffff'], [1, '#94a09f']]));
      // stoyka so svetilnikom
      trubka(c, 9, STAL, k => { k.moveTo(96, -40); k.lineTo(96, -262); k.quadraticCurveTo(94, -292, 60, -294); k.lineTo(-22, -278); });
      sten(c, 'rgba(70,30,8,.45)', 20, 8, 10, () => konech(c, [[-176, -76, 19], [-118, -92, 22], [-44, -116, 25], [22, -120, 27], [84, -176, 26], [118, -226, 22]], q));
      konech(c, [[-176, -70, 17], [-118, -86, 20], [-44, -108, 22], [22, -110, 24], [92, -168, 24], [126, -218, 20]], '#e9f1ef');
      konech(c, [[-176, -78, 17], [-118, -94, 20], [-44, -118, 23], [20, -124, 24], [78, -178, 24], [112, -228, 20]], lin(c, 0, -240, 0, -70, [[0, '#8fdde4'], [.4, '#43adbd'], [1, '#1f6d7e']]));
      konech(c, [[-166, -90, 2.4], [-112, -107, 3], [-44, -134, 3.4], [10, -140, 3]], 'rgba(255,255,255,.55)'); [[-82, -128, -76, -82], [6, -146, 14, -101]].forEach(p => liniya(c, [[p[0], p[1]], [p[2], p[3]]], 2.6, 'rgba(10,60,72,.5)'));
      v(c, 122, -246, 1, () => kozha(c, -30, -19, 58, 36, 16, '#43adbd'), -.9); kozha(c, -34, -168, 92, 18, 9, '#e9f1ef');
      v(c, -34, -274, 1, () => { box(c, -52, -14, 104, 28, 13, lin(c, 0, -14, 0, 14, [[0, '#ffffff'], [1, '#a9b3b2']])); ell(c, 0, 13, 42, 6, '#fffef2'); siyanie(c, 0, 16, 90, '#fff6d8', .9); }, .14);
      c.save(); c.globalCompositeOperation = 'lighter'; poly(c, [[-76, -262], [6, -252], [48, -140], [-138, -110]], lin(c, 0, -262, 0, -110, [[0, 'rgba(255,248,215,.42)'], [1, 'rgba(255,248,215,0)']])); c.restore();
      // stolik s instrumentom
      box(c, -204, -148, 88, 9, 4, vdol(c, -148, 9, STAL)); trubka(c, 7, STAL, k => { k.moveTo(-160, -140); k.lineTo(-160, -128); k.lineTo(-60, -60); });[-190, -172, -154, -136].forEach((x, i) => { box(c, x, -178 + i % 2 * 5, 5, 32, 2, i % 2 ? '#43adbd' : '#f4efe8'); });
    });
    rastenie(c, 966, 474, .82, '#ffffff', 6);
  }

  // ==================== 7. MEBEL ====================
  function mebel(c) {
    komnata(c, { stena: '#ecbd80', uzor: 'ramki', panel: '#75804c', panelY: 336, lampy: [[56, 112], [716, 108]], pol: '#a66a38' });
    lampa(c, 716, 108, .95, '#4d5a35'); lampa(c, 56, 112, .9, '#4d5a35');
    ell(c, 640, 476, 370, 26, '#d9b98d'); ell(c, 640, 475, 352, 22, '#f1dcb8'); ell(c, 640, 475, 322, 18, '#a8622e'); ell(c, 640, 475, 312, 16, '#f1dcb8');
    // shkaf s raspahnutymi dvercami
    const x = 210, y = 92, w = 280, h = 366, o = '#8f522a';
    tenPol(c, 350, 468, 280, 22, .7); sten(c, 'rgba(60,20,4,.55)', 30, 12, 12, () => box(c, x, y, w, h, 4, o));
    box(c, x, y, w, h, 4, lin(c, x, 0, x + w, 0, [[0, '#c07a42'], [.5, o], [1, '#6b3818']])); box(c, x - 14, y - 14, w + 28, 20, 4, lin(c, 0, y - 14, 0, y + 6, [[0, '#e0a468'], [.4, '#a05f31'], [1, '#5e3014']]));
    const ix = x + 12, iy = y + 12, iw = w - 24, ih = h - 24;
    c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip();
    c.fillStyle = lin(c, 0, iy, 0, iy + ih, [[0, '#ffe9b8'], [.5, '#f3bf7a'], [1, '#c98443']]); c.fillRect(ix, iy, iw, ih); siyanie(c, x + w / 2, iy, 190, '#fff3cc', .8);
    c.fillStyle = lin(c, 0, iy, 0, iy + ih, [[0, '#c98a50'], [1, '#7d4720']]); c.fillRect(ix + iw * .58, iy, 9, ih);
    box(c, ix, iy + 24, iw * .58, 7, 3, vdol(c, iy + 24, 7, LATUN));
    // odezhda na veshalkah
    [['#b3352f', 150], ['#f6ead8', 168], ['#2f5f6a', 142], ['#e0a03a', 160], ['#39404a', 150]].forEach(([q, l], i) => { const px = ix + 20 + i * 27, py = iy + 40; c.beginPath(); c.arc(px, py - 10, 6, PI * .9, PI * 2.2); c.lineWidth = 2.4; c.strokeStyle = '#6f6862'; c.stroke(); c.beginPath(); c.moveTo(px - 4, py - 4); c.quadraticCurveTo(px - 16, py + 4, px - 17, py + 18); c.lineTo(px - 18, py + l); c.quadraticCurveTo(px, py + l + 7, px + 18, py + l); c.lineTo(px + 17, py + 18); c.quadraticCurveTo(px + 16, py + 4, px + 4, py - 4); c.closePath(); c.fillStyle = lin(c, px - 18, 0, px + 18, 0, [[0, temn(q, .12)], [.3, svet(q, .36)], [.6, q], [1, temn(q, .42)]]); c.fill(); });
    // yaschiki i polki
    for (let i = 0; i < 2; i++) { const yy = iy + 232 + i * 54; box(c, ix + 4, yy, iw * .58 - 8, 50, 3, lin(c, 0, yy, 0, yy + 50, [[0, '#c98a50'], [1, '#8a4f28']])); box(c, ix + 50, yy + 20, 48, 7, 3, vdol(c, yy + 20, 7, LATUN)); }
    [78, 160, 246].forEach(k => box(c, ix + iw * .58 + 9, iy + k, iw * .42, 8, 1, lin(c, 0, iy + k, 0, iy + k + 8, [[0, '#ffdca4'], [1, '#8a4f28']])));
    const px = ix + iw * .58 + 18; polotenca(c, px, iy + 78, 78, ['#f6ead8', '#75804c', '#e0a03a']); polotenca(c, px, iy + 160, 78, ['#2f5f6a', '#f6ead8', '#b3352f', '#f6ead8']); box(c, px + 4, iy + 194, 70, 52, 5, lin(c, 0, iy + 194, 0, iy + 246, [[0, '#d9b078'], [1, '#9a6a34']])); box(c, px + 28, iy + 210, 22, 7, 3, '#6b3818'); box(c, px, iy + 296, 78, 46, 5, '#39404a'); box(c, px, iy + 286, 78, 14, 4, '#566270');
    c.restore();
    [[x, -1], [x + w, 1]].forEach(([dx, k]) => { // dvercy v perspektive
      const z = dx + k * 98, g = lin(c, dx, 0, z, 0, k < 0 ? [[0, '#8a4f28'], [1, '#d08a50']] : [[0, '#9a5a2e'], [1, '#c57f46']]);
      poly(c, [[dx, y + 4], [z, y - 20], [z, y + h + 20], [dx, y + h - 2]], g); c.lineWidth = 3; c.strokeStyle = 'rgba(255,220,165,.55)'; c.beginPath(); c.moveTo(z, y - 20); c.lineTo(z, y + h + 20); c.stroke();
      const t = (a, b) => { const X = dx + k * 98 * a, u = lerp(y + 4, y - 20, a), d = lerp(y + h - 2, y + h + 20, a); return [X, lerp(u, d, b)]; };
      [[.07, .46], [.54, .93]].forEach(([a, b]) => { poly(c, [t(.16, a), t(.84, a), t(.84, b), t(.16, b)], 'rgba(70,28,8,.28)'); c.lineWidth = 2.4; c.strokeStyle = 'rgba(50,18,4,.55)'; c.stroke(); poly(c, [t(.21, a + .02), t(.8, a + .02), t(.8, b - .015), t(.21, b - .015)], lin(c, dx, 0, z, 0, [[0, '#a5632f'], [1, '#dc9a5e']])); });
      const m = t(.92, .5); box(c, m[0] - 4, m[1] - 24, 8, 48, 4, poperek(c, m[0] - 4, 8, LATUN));
    });
    // kreslo
    v(c, 762, 478, 1.1, () => {
      const q = '#e0a02c'; tenPol(c, 0, 0, 150, 20, .66);[[-78, -1], [78, 1]].forEach(([a, k]) => liniya(c, [[a, -30], [a + 12 * k, -3]], 10, '#6b3818'));
      sten(c, 'rgba(60,20,4,.5)', 22, 10, 8, () => box(c, -88, -232, 176, 200, [54, 54, 20, 20], q));
      box(c, -88, -232, 176, 200, [54, 54, 20, 20], rad(c, -20, -180, 10, 180, [[0, '#ffd77a'], [.5, q], [1, '#94590f']]));
      for (let j = 0; j < 3; j++) for (let i = 0; i < (j % 2 ? 3 : 4); i++) { const a = (j % 2 ? -44 : -66) + i * 44, b = -196 + j * 32; ell(c, a, b, 13, 10, 'rgba(120,64,6,.22)'); shar(c, a, b, 4, '#b9780f'); }
      kozha(c, -78, -112, 156, 46, 20, '#eeb142'); kozha(c, -80, -76, 160, 46, 12, q);[-1, 1].forEach(k => kozha(c, k * 94 - 24, -146, 48, 118, [24, 24, 10, 10], '#e6a733'));
      v(c, 22, -122, 1, () => { kozha(c, -36, -34, 72, 66, 12, '#4d6a4a'); c.lineWidth = 3; c.strokeStyle = 'rgba(255,240,200,.6)'; [-14, 0, 14].forEach(k => { c.beginPath(); c.moveTo(-28, k); c.lineTo(28, k); c.stroke(); }); }, .26);
    });
    // torsher
    tenPol(c, 948, 474, 56, 10, .5); ell(c, 948, 470, 34, 7, '#7c4c1a'); box(c, 944, 236, 8, 234, 2, poperek(c, 944, 8, LATUN)); poly(c, [[918, 150], [978, 150], [1002, 240], [894, 240]], lin(c, 894, 0, 1002, 0, [[0, '#f5cb84'], [.45, '#fffbe6'], [1, '#eab765']])); siyanie(c, 948, 204, 130, '#ffe2a0', .7);
  }

  // ==================== 8. REMONT TEHNIKI ====================
  function telefon(c, w, h, ekran) { // centr v nule
    const r = w * .15; box(c, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, r + 4, lin(c, -w / 2, 0, w / 2, 0, [[0, '#8d8a90'], [.08, '#ffffff'], [.2, '#7c7a80'], [.85, '#4a484e'], [1, '#d8d4d2']])); box(c, -w / 2, -h / 2, w, h, r, '#0e0c10');
    const b = w * .045; c.save(); rr(c, -w / 2 + b, -h / 2 + b, w - b * 2, h - b * 2, r - b); c.clip(); ekran(c, -w / 2 + b, -h / 2 + b, w - b * 2, h - b * 2); c.restore(); box(c, -w * .13, -h / 2 + b * 1.9, w * .26, w * .07, w * .035, '#0e0c10');
  }
  function remont(c) {
    komnata(c, { stena: '#e9b777', uzor: 'gladko', lampy: [[60, 112], [512, 104], [966, 112]], pol: '#8a5a38' });
    // perforirovannyy schit
    sten(c, 'rgba(70,24,6,.42)', 20, 6, 10, () => box(c, 560, 92, 380, 144, 8, '#6a5490')); box(c, 560, 92, 380, 144, 8, lin(c, 560, 92, 940, 236, [[0, '#8670b0'], [1, '#4c3b74']]));
    c.fillStyle = 'rgba(25,12,45,.5)'; c.beginPath(); for (let j = 0; j < 7; j++) for (let i = 0; i < 20; i++) { c.moveTo(575 + i * 19, 104 + j * 20); c.arc(573 + i * 19, 104 + j * 20, 2.2, 0, TAU); } c.fill();
    ['#e2453a', '#f0a92c', '#2f9a8a', '#f3e2c8'].forEach((q, i) => v(c, 598 + i * 32, 222, 1, () => otvertka(c, 112 - i * 7, q)));
    [104, 90].forEach((l, i) => v(c, 744 + i * 34, 164, 1, () => gayka(c, l, lin(c, 0, -14, 0, 14, [[0, '#ffffff'], [1, '#a39d98']])), PI / 2));
    // ploskogubcy
    v(c, 872, 160, 1, () => { [-1, 1].forEach(k => { konech(c, [[k * 3, -4, 6], [k * 17, 24, 8], [k * 13, 62, 6]], '#e2453a'); poly(c, [[k * 1, -52], [k * 7, -48], [k * 13, -8], [0, 4]], k < 0 ? '#efe9e3' : '#a39d98'); }); ell(c, 0, -4, 8, 8, '#5c5a60'); });
    lampa(c, 60, 112, .85, '#dd9d3a'); lampa(c, 512, 104, .8, '#dd9d3a'); lampa(c, 966, 112, .8, '#dd9d3a');
    polka(c, 30, 250, 116, '#9a6234'); [['#d79a58', 36, 44, 40], ['#6a5490', 84, 52, 56]].forEach(([q, x, w, h]) => korobka(c, x, 250, w, h, q));
    stol(c, 16, 420, 992, '#a5662f', 506);
    // noutbuk
    tenPol(c, 700, 424, 230, 16, .6);
    v(c, 700, 414, 1, () => {
      sten(c, 'rgba(60,20,4,.45)', 22, 8, 6, () => box(c, -162, -212, 324, 210, 12, '#54505a')); box(c, -162, -212, 324, 210, 12, lin(c, -162, 0, 162, 0, [[0, '#c9c5c8'], [1, '#77737c']])); box(c, -154, -204, 308, 194, 7, '#14111a');
      c.save(); c.beginPath(); c.rect(-146, -196, 292, 178); c.clip(); c.fillStyle = lin(c, -146, -196, 146, -18, [[0, '#2f7fa0'], [.5, '#3aa79a'], [1, '#f0b24a']]); c.fillRect(-146, -196, 292, 178);
      // shkala proverki
      c.lineWidth = 15; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(0, -108, 52, 0, TAU); c.stroke(); c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(0, -108, 52, -PI / 2, PI * .95); c.stroke(); v(c, 0, -108, 1, () => gayka(c, 66, '#ffffff'), -PI / 4); [[-128, 60], [-128, 44], [84, 48], [84, 30]].forEach(([x, w], i) => box(c, x, -174 + (i % 2) * 18, w, 9, 4, 'rgba(255,255,255,.65)')); poly(c, [[60, -196], [146, -196], [146, -110], [10, -18], [-40, -18]], 'rgba(255,255,255,.10)'); c.restore();
      poly(c, [[-168, -3], [168, -3], [206, 13], [-206, 13]], lin(c, 0, -3, 0, 13, [[0, '#9a969e'], [1, '#e6e2e2']])); box(c, -206, 11, 412, 9, 4, lin(c, 0, 11, 0, 20, [[0, '#ffffff'], [1, '#77737c']])); poly(c, [[-140, 0], [140, 0], [152, 7], [-152, 7]], '#2a2630');
    });
    // telefon na podstavke
    tenPol(c, 300, 428, 160, 16, .65); siyanie(c, 292, 262, 230, '#8fd0ff', .28);
    box(c, 214, 408, 160, 18, 8, lin(c, 0, 408, 0, 426, [[0, '#6a5d54'], [1, '#17130f']]));
    sten(c, 'rgba(60,20,4,.55)', 26, 14, 8, () => v(c, 292, 256, 1, () => box(c, -82, -158, 164, 316, 26, '#17130f'), -.05));
    v(c, 292, 256, 1, () => telefon(c, 164, 318, (c, x, y, w, h) => {
      c.fillStyle = lin(c, x, y, x + w, y + h, [[0, '#4fc3f0'], [.45, '#5b6fe0'], [.8, '#b45ac8'], [1, '#ff8f6a']]); c.fillRect(x, y, w, h); ell(c, x + w * .2, y + h * .82, 90, 70, 'rgba(255,190,130,.4)');
      const ik = ['#ffffff', '#ffd257', '#54d6a0', '#ff7a6a']; for (let i = 0; i < 4; i++) box(c, x + 11 + i * 34, y + h - 44, 28, 28, 8, ik[i]);
      // treschina
      const px = x + w * .68, py = y + h * .34, r = rng(31), luch = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + r() * .25, p = [[px, py]]; let d = 0; for (let k = 0; k < 5; k++) { d += 16 + r() * 24; const q = a + (r() - .5) * .3; p.push([px + Math.cos(q) * d, py + Math.sin(q) * d]); } luch.push(p); }
      luch.forEach((p, i) => { const n = luch[(i + 1) % 13]; poly(c, [p[0], p[1], p[2], n[2], n[1]], `rgba(255,255,255,${.06 + r() * .26})`); }); luch.forEach((p, i) => { const n = luch[(i + 1) % 13]; v(c, 1.6, 1.8, 1, () => liniya(c, p, 2.4, 'rgba(20,10,60,.45)')); liniya(c, p, i % 2 ? 2 : 3, '#ffffff');[1, 2].forEach(k => liniya(c, [p[k], n[k]], 1.8, 'rgba(255,255,255,.85)')); }); ell(c, px, py, 7, 7, '#ffffff');
    }), -.05);
    // krupnaya otvyortka i vinty
    sten(c, 'rgba(50,16,2,.5)', 10, 6, 7, () => v(c, 408, 416, 1, () => otvertka(c, 250, '#e2453a'), .34));
    [[438, 418], [462, 424], [130, 424], [156, 418]].forEach(p => { ell(c, p[0], p[1], 8, 5, '#6b6a70'); ell(c, p[0], p[1] - 2, 8, 5, '#f6f3ee'); liniya(c, [[p[0] - 4, p[1] - 2], [p[0] + 4, p[1] - 2]], 1.8, '#5c5a60'); });
    box(c, 56, 372, 90, 50, 6, lin(c, 0, 372, 0, 422, [[0, '#f5bb55'], [1, '#a86a18']])); box(c, 56, 366, 90, 14, 5, '#3a2a55'); box(c, 86, 356, 30, 12, 5, '#3a2a55');
  }

  // ==================== 9. TANCY ====================
  function para(c, k) { // dvoe tancuyut; nogi na y=0, rost ~290. k: cveta
    const kozh = k.kozha, kost = k.kostyum;
    // ona
    konech(c, [[62, -98, 12], [84, -52, 8.5], [116, -36, 5.5], [134, -34, 4]], kozh); konech(c, [[52, -98, 12], [50, -48, 8], [47, -10, 5]], kozh); poly(c, [[42, -14], [53, -14], [57, 0], [30, 0], [41, -7]], k.tufli); poly(c, [[128, -39], [140, -39], [157, -48], [150, -29], [136, -28], [130, -30]], k.tufli);
    konech(c, [[68, -206, 7], [104, -190, 6], [134, -212, 4.5], [146, -222, 4]], kozh);
    konech(c, [[42, -208, 7], [22, -244, 6], [12, -284, 4.5]], kozh);
    konech(c, [[54, -226, 6], [55, -206, 7]], kozh); ell(c, 57, -243, 14, 17, kozh, .15);
    c.beginPath(); c.moveTo(43, -236); c.bezierCurveTo(38, -266, 76, -268, 74, -240); c.bezierCurveTo(74, -230, 68, -226, 66, -236); c.bezierCurveTo(60, -250, 50, -250, 43, -236); c.fillStyle = k.volosy; c.fill(); ell(c, 78, -252, 9, 9, k.volosy);
    c.beginPath(); c.moveTo(36, -211); c.quadraticCurveTo(54, -198, 73, -211); c.bezierCurveTo(78, -190, 68, -176, 68, -158); // plate
    c.bezierCurveTo(92, -138, 138, -122, 160, -84); c.bezierCurveTo(146, -92, 140, -70, 122, -80); c.bezierCurveTo(108, -62, 94, -76, 82, -66); c.bezierCurveTo(66, -58, 52, -76, 36, -64); c.bezierCurveTo(20, -58, 8, -74, -8, -66); c.bezierCurveTo(8, -100, 32, -130, 42, -158); c.bezierCurveTo(42, -176, 32, -190, 36, -211); c.closePath(); c.fillStyle = k.plate; c.fill();
    if (k.skladki) { c.save(); c.clip(); [[-2, 24], [22, 34], [46, 46], [74, 56], [104, 62], [138, 66]].forEach(([a, b]) => { c.beginPath(); c.moveTo(b, -158); c.quadraticCurveTo(lerp(a, b, .4), -112, a, -60); c.quadraticCurveTo(lerp(a, b, .4) + 13, -112, b, -158); c.lineWidth = 6; c.strokeStyle = k.skladki; c.stroke(); }); c.restore(); box(c, 41, -164, 28, 8, 3, k.poyas); }
    // on
    konech(c, [[-46, -152, 15], [-22, -88, 11], [-30, -40, 8.5], [-26, -8, 6.5]], kost); konech(c, [[-64, -152, 15], [-80, -84, 11.5], [-98, -36, 8.5], [-112, -8, 6.5]], kost);
    [[-26, 0], [-112, 0]].forEach(([x]) => { c.beginPath(); c.moveTo(x - 8, 0); c.lineTo(x - 8, -10); c.quadraticCurveTo(x + 4, -12, x + 22, -2); c.lineTo(x + 22, 0); c.closePath(); c.fillStyle = k.botinki || kost; c.fill(); });
    c.beginPath(); c.moveTo(-86, -220); c.quadraticCurveTo(-78, -234, -58, -234); c.quadraticCurveTo(-36, -234, -28, -221); c.bezierCurveTo(-30, -196, -36, -176, -33, -148); c.lineTo(-78, -148); c.bezierCurveTo(-76, -176, -82, -196, -86, -220); c.closePath(); c.fillStyle = k.pidzhak || kost; c.fill();
    if (k.rubashka) { poly(c, [[-66, -234], [-44, -234], [-52, -186]], k.rubashka); poly(c, [[-62, -231], [-48, -231], [-48, -222], [-62, -222]], '#b3352f'); }
    konech(c, [[-36, -221, 9], [-12, -250, 7.5], [6, -278, 6]], k.pidzhak || kost); konech(c, [[-79, -219, 9.5], [-112, -192, 7.5], [-142, -206, 6]], k.pidzhak || kost); ell(c, 10, -288, 6.5, 7.5, kozh); ell(c, -149, -210, 7, 6, kozh);
    konech(c, [[-55, -246, 7], [-55, -234, 8]], kozh); ell(c, -52, -259, 14.5, 18, kozh, .08);
    c.beginPath(); c.moveTo(-68, -254); c.bezierCurveTo(-74, -286, -36, -288, -36, -266); c.bezierCurveTo(-46, -270, -54, -268, -58, -260); c.lineTo(-61, -250); c.closePath(); c.fillStyle = k.volosy; c.fill();
  }
  function disko(c, x, y, R) { // zerkalnyy shar
    liniya(c, [[x, 0], [x, y - R]], 4, '#6a4a30'); box(c, x - 13, y - R - 14, 26, 20, 4, poperek(c, x - 13, 26, LATUN));
    sten(c, 'rgba(60,8,20,.5)', 36, 12, 16, () => ell(c, x, y, R, R, '#5a2a3a')); ell(c, x, y, R, R, '#3c1c2c');
    const r = rng(17), n = 13, cv = ['#ffffff', '#ffe9c4', '#ffb7a0', '#f58aa8', '#c98ad0', '#ffd27a'];
    for (let j = 0; j < n; j++) {
      const a0 = (j / n - .5) * PI, a1 = ((j + 1) / n - .5) * PI, am = (a0 + a1) / 2, m = Math.max(4, Math.round(Math.cos(am) * 26));
      for (let i = 0; i < m; i++) { let l0 = (i / m + (j % 2) * .5 / m - .5) * PI, l1 = l0 + PI / m; if (l0 >= PI / 2) continue; l1 = Math.min(l1, PI / 2); const X = (l, a) => [x + R * Math.sin(l) * Math.cos(a), y + R * Math.sin(a)];
        const lm = (l0 + l1) / 2, s = Math.max(0, Math.cos(am + .6) * Math.cos(lm + .6)), k = Math.min(1, s * .85 + (r() > .74 ? .5 : 0) + r() * .16), q = .06; const u = lerp(l0, l1, q), w = lerp(l1, l0, q), t = lerp(a0, a1, q), b = lerp(a1, a0, q);
        poly(c, [X(u, t), X(w, t), X(w, b), X(u, b)], mix('#7a4862', cv[(r() * 6) | 0], k)); }
    }
    c.fillStyle = rad(c, x, y, R * .3, R, [[0, 'rgba(50,5,25,0)'], [.7, 'rgba(50,5,25,.08)'], [1, 'rgba(50,5,25,.62)']], x - R * .3, y - R * .35); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    siyanie(c, x - R * .4, y - R * .42, R * 1.1, '#fff3d6', .7); iskra(c, x - R * .42, y - R * .42, R * .5); iskra(c, x + R * .45, y + R * .1, R * .24, .9); iskra(c, x - R * .1, y + R * .6, R * .2, .8);
  }
  function tancy(c) {
    komnata(c, { stena: '#e8a878', uzor: 'gladko', lampy: [[110, 112], [540, 100], [958, 112]], pol: '#b4713f' });
    // zerkalnaya stena
    for (let i = 0; i < 4; i++) { const x = 30 + i * 244; box(c, x, 84, 232, 310, 3, '#a9623a'); c.fillStyle = lin(c, x, 84, x + 232, 394, [[0, '#ffe9c8'], [.35, '#f3bf98'], [.6, '#e9a586'], [1, '#c67a62']]); c.fillRect(x + 6, 90, 220, 298); poly(c, [[x + 90, 90], [x + 150, 90], [x + 40, 388], [x + 6, 388], [x + 6, 320]], 'rgba(255,255,255,.18)'); }
    // luchi i zaychiki ot shara
    const bx = 716, by = 208; c.save(); c.globalCompositeOperation = 'lighter'; [2.62, 2.95, 3.4, .1, .5, 1.05, 2.05].forEach((a, i) => { const k = .05 + i % 2 * .03, l = 760; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - k) * l, by + Math.sin(a - k) * l); c.lineTo(bx + Math.cos(a + k) * l, by + Math.sin(a + k) * l); c.closePath(); c.fillStyle = rad(c, bx, by, 60, l * .8, [[0, i % 2 ? 'rgba(255,160,180,.42)' : 'rgba(255,235,190,.42)'], [1, 'rgba(255,200,150,0)']]); c.fill(); });
    const r = rng(23); for (let i = 0; i < 74; i++) { const a = r() * TAU, d = 150 + r() * 620, x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * .6; if (y < 80 || y > 500) continue; const s = 5 + r() * 8; const k = .16 + r() * .3, q = `255,${190 + r() * 40 | 0},${140 + r() * 70 | 0}`; v(c, x, y, [1, y > POL ? .4 : 1], () => { box(c, -s, -s * .8, s * 2, s * 1.6, 3, `rgba(${q},${k})`); box(c, -s * 1.5, -s * 1.3, s * 3, s * 2.6, 6, `rgba(${q},${k * .35})`); }, a * .3); } c.restore();
    // stanok
    box(c, 0, 316, W, 9, 4, vdol(c, 316, 9, ['#7a3f18', '#ffd9a0', '#c98443', '#a5642c', '#6b3412', '#ffd9a0']));[80, 520, 940].forEach(x => box(c, x, 322, 8, 98, 2, poperek(c, x, 8, LATUN)));
    lampa(c, 110, 112, .75, '#8f2447'); lampa(c, 958, 112, .75, '#8f2447');
    disko(c, bx, by, 118);
    // para
    tenPol(c, 340, 480, 210, 20, .7);
    v(c, 342, 480, 1.26, () => para(c, { kozha: '#e8a878', kostyum: '#241624', pidzhak: lin(c, -90, 0, -26, 0, [[0, '#4a3048'], [.4, '#2c1a2c'], [1, '#160c18']]), rubashka: '#fff6ea', volosy: '#2c1410', plate: lin(c, 0, -210, 60, -60, [[0, '#ff6a70'], [.4, '#d81f45'], [1, '#8a0c32']]), skladki: 'rgba(90,0,34,.32)', poyas: '#ffd27a', tufli: '#d81f45', botinki: '#120a12' }));
    // kolonka
    tenPol(c, 890, 476, 90, 14, .6); box(c, 834, 318, 110, 154, 8, lin(c, 834, 0, 944, 0, [[0, '#5a4650'], [.3, '#33242c'], [1, '#170e13']]));[[354, 22], [420, 38]].forEach(([y, q]) => { ell(c, 889, y, q, q, '#c4974f'); ell(c, 889, y, q - 4, q - 4, rad(c, 889, y, 2, q, [[0, '#6a5560'], [.4, '#2a1c22'], [1, '#120a0e']])); shar(c, 889, y, q * .3, '#5a4650'); });
  }

  // ==================== 10. DETI ====================
  function meh(c, x, y, a, b, cv, r, rot = 0) { // plyushevyy ellips
    v(c, x, y, 1, () => {
      ell(c, 0, 0, a, b, rad(c, 0, 0, 0, Math.max(a, b), [[0, svet(cv, .34)], [.5, cv], [1, temn(cv, .32)]], -a * .3, -b * .35));
      [[temn(cv, .3), 1], [svet(cv, .4), 0]].forEach(([q, kr]) => { c.beginPath(); const n = kr ? (a + b) * 1.5 : (a + b) * 1.1; for (let i = 0; i < n; i++) { const t = kr ? i / n * TAU : r() * TAU, d = kr ? .96 : Math.sqrt(r()) * .9, px = Math.cos(t) * a * d, py = Math.sin(t) * b * d; c.moveTo(px, py); c.lineTo(px + Math.cos(t + .5) * (kr ? 3.6 : 5), py + Math.sin(t + .5) * (kr ? 3.6 : 5) + 1.5); } c.lineWidth = 1.6; c.lineCap = 'round'; c.strokeStyle = q; c.globalAlpha = kr ? .9 : .42; c.stroke(); c.globalAlpha = 1; });
    }, rot);
  }
  function mishka(c) { // sidit, nachalo na polu, rost ~320
    const q = '#b26a30', s = '#f2cf98', r = rng(8); tenPol(c, 0, 0, 180, 24, .66);
    meh(c, -72, -288, 34, 34, q, r); meh(c, 72, -288, 34, 34, q, r); meh(c, -70, -284, 19, 19, s, r); meh(c, 70, -284, 19, 19, s, r);
    meh(c, -98, -122, 30, 58, q, r, .55); meh(c, 98, -122, 30, 58, q, r, -.55);
    meh(c, 0, -98, 92, 98, q, r); meh(c, 0, -88, 58, 66, s, r);
    meh(c, -88, -40, 52, 42, q, r, -.3); meh(c, 88, -40, 52, 42, q, r, .3);
    [[-104, -42], [104, -42]].forEach(([x, y]) => { meh(c, x, y, 30, 30, s, r); ell(c, x, y + 5, 11, 9, '#8a4a20');[-12, 0, 12].forEach(k => ell(c, x + k, y - 11 - (k ? 0 : 4), 4.4, 5, '#8a4a20')); });
    ell(c, 0, -176, 66, 14, 'rgba(60,24,4,.4)'); meh(c, 0, -240, 90, 78, q, r); meh(c, 0, -216, 42, 32, s, r);
    [-34, 34].forEach(x => { ell(c, x, -254, 11, 12.5, '#24120a'); ell(c, x - 3, -259, 4, 4.4, '#ffffff'); });
    c.beginPath(); c.moveTo(-15, -234); c.quadraticCurveTo(0, -242, 15, -234); c.quadraticCurveTo(12, -219, 0, -217); c.quadraticCurveTo(-12, -219, -15, -234); c.fillStyle = '#3a1a0c'; c.fill(); ell(c, -4, -233, 5, 2.4, 'rgba(255,255,255,.6)');
    c.beginPath(); c.moveTo(0, -217); c.lineTo(0, -208); c.moveTo(-15, -208); c.quadraticCurveTo(-8, -198, 0, -208); c.quadraticCurveTo(8, -198, 15, -208); c.lineWidth = 3.4; c.strokeStyle = '#3a1a0c'; c.stroke();
    // bant
    [-1, 1].forEach(k => { c.beginPath(); c.moveTo(0, -168); c.bezierCurveTo(k * 20, -194, k * 58, -198, k * 56, -168); c.bezierCurveTo(k * 58, -138, k * 20, -142, 0, -168); c.fillStyle = lin(c, 0, -194, 0, -142, [[0, '#ff7a62'], [1, '#b8261f']]); c.fill(); liniya(c, [[k * 10, -168], [k * 34, -172]], 2.4, 'rgba(100,8,4,.5)'); }); kozha(c, -12, -181, 24, 26, 8, '#e2453a');
  }
  function kubik(c, x, y, a, cv, zn, rot = 0) { // nizhniy levyy ugol licevoy grani
    v(c, x + a / 2, y - a / 2, 1, () => {
      const h = a / 2, d = a * .2; poly(c, [[-h, -h], [-h + d, -h - d * .8], [h + d, -h - d * .8], [h, -h]], svet(cv, .55)); poly(c, [[h, -h], [h + d, -h - d * .8], [h + d, h - d * .8], [h, h]], temn(cv, .4));
      box(c, -h, -h, a, a, a * .06, lin(c, -h, -h, h, h, [[0, svet(cv, .3)], [1, temn(cv, .12)]])); box(c, -h + a * .1, -h + a * .1, a * .8, a * .8, a * .06, '#fff4dc'); zn(c, a * .27, cv);
    }, rot);
  }
  const zn = {
    zvezda: (c, r, q) => zvezda(c, 0, r * .08, r * 1.15, 5, .48, q), krug: (c, r, q) => ell(c, 0, 0, r * .95, r * .95, q), treug: (c, r, q) => poly(c, [[0, -r], [r * 1.05, r * .8], [-r * 1.05, r * .8]], q),
    serdce: (c, r, q) => { c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.7, -r * .1, -r * .9, -r * 1.3, 0, -r * .45); c.bezierCurveTo(r * .9, -r * 1.3, r * 1.7, -r * .1, 0, r); c.fillStyle = q; c.fill(); },
  };
  function deti(c) {
    komnata(c, { stena: '#f7cc88', uzor: 'polosy', panel: '#3f9a86', panelY: 340, lampy: [[60, 118], [512, 104], [964, 118]], pol: '#cf9354' });
    // raduga na stene
    ['#e2593f', '#f2a03a', '#ffe08a', '#5fae7c', '#3f8fae'].forEach((q, i) => { c.beginPath(); c.arc(664, 336, 190 - i * 21, PI, 0); c.lineWidth = 21; c.lineCap = 'butt'; c.strokeStyle = rgba(q, .8); c.stroke(); });
    // flazhki
    c.beginPath(); c.moveTo(0, 86); c.quadraticCurveTo(256, 150, 512, 92); c.quadraticCurveTo(768, 150, 1024, 86); c.lineWidth = 3; c.strokeStyle = '#8a5128'; c.stroke();
    const F = ['#e2593f', '#ffd257', '#3f8fae', '#5fae7c', '#f28aa0']; for (let i = 0; i < 18; i++) { const t = (i % 9 + .5) / 9, L0 = i < 9, a = L0 ? [0, 86, 256, 150, 512, 92] : [512, 92, 768, 150, 1024, 86], B = (p, q, s) => (1 - t) * (1 - t) * p + 2 * t * (1 - t) * q + t * t * s, x = B(a[0], a[2], a[4]), y = B(a[1], a[3], a[5]), q = F[i % 5]; poly(c, [[x - 19, y], [x + 19, y], [x, y + 42]], lin(c, x - 19, 0, x + 19, 0, [[0, svet(q, .4)], [1, temn(q, .15)]])); }
    lampa(c, 60, 128, .8, '#fff', 'shar'); lampa(c, 964, 128, .8, '#fff', 'shar');
    // kubiki
    tenPol(c, 620, 474, 190, 22, .6);
    kubik(c, 506, 470, 108, '#3f8fae', zn.zvezda); kubik(c, 636, 472, 108, '#e2593f', zn.serdce); kubik(c, 568, 354, 104, '#f2b02c', zn.krug, -.05); kubik(c, 580, 236, 84, '#4fa574', zn.treug, .1);
    // piramidka
    v(c, 852, 474, 1.12, () => { tenPol(c, 0, 0, 104, 15, .6); box(c, -84, -17, 168, 17, 8, lin(c, 0, -17, 0, 0, [[0, '#f0c284'], [1, '#9a5f2c']])); [['#e2453a', 76], ['#f28a2c', 66], ['#ffcf3c', 56], ['#58ad6c', 46], ['#3b93c4', 37]].forEach(([q, a], i) => { const y = -17 - (i + 1) * 36; box(c, -a, y, a * 2, 38, 19, lin(c, -a, y, a, y + 14, [[0, temn(q, .1)], [.28, svet(q, .55)], [.5, q], [1, temn(q, .42)]])); ell(c, -a * .5, y + 9, a * .22, 4, 'rgba(255,255,255,.65)'); }); shar(c, 0, -216, 24, '#e2453a'); });
    // myach
    tenPol(c, 78, 478, 82, 14, .6); v(c, 76, 412, 66 / 60, () => { c.save(); c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.clip(); c.fillStyle = '#fff6e2'; c.fillRect(-60, -60, 120, 120); ['#e2453a', '#ffcf3c', '#3b93c4'].forEach((q, i) => { c.beginPath(); c.moveTo(-8, -20); const a = i * TAU / 3 - .5; c.lineTo(-8 + Math.cos(a) * 130, -20 + Math.sin(a) * 130); c.lineTo(-8 + Math.cos(a + 1.05) * 130, -20 + Math.sin(a + 1.05) * 130); c.fillStyle = q; c.fill(); }); ell(c, -8, -20, 11, 10, '#fff6e2'); c.fillStyle = rad(c, 0, 0, 0, 62, [[0, 'rgba(255,255,255,.55)'], [.4, 'rgba(255,255,255,0)'], [1, 'rgba(70,16,4,.6)']], -22, -28); c.fillRect(-60, -60, 120, 120); c.restore(); ell(c, -26, -34, 12, 7, 'rgba(255,255,255,.85)', -.6); });
    v(c, 300, 480, 1.06, mishka);
  }

  // ==================== 11. OTDELKA ====================
  function lyustra(c) { // nachalo v centre vazy, rukava v storony
    const M = ['#4a2408', '#ffe6a8', '#b97a2c', '#7c4a16', '#3e1e06', '#a86c26'], chash = (x, y, s) => { box(c, x - 14 * s, y - 6, 28 * s, 9, 4, vdol(c, y - 6, 9, M)); c.beginPath(); c.moveTo(x - 17 * s, y - 52 * s); c.lineTo(x + 17 * s, y - 52 * s); c.quadraticCurveTo(x + 27 * s, y - 24 * s, x + 30 * s, y - 6); c.lineTo(x - 30 * s, y - 6); c.quadraticCurveTo(x - 27 * s, y - 24 * s, x - 17 * s, y - 52 * s); c.fillStyle = lin(c, x - 30 * s, 0, x + 30 * s, 0, [[0, '#f0b45c'], [.4, '#fffdf0'], [.65, '#ffeebc'], [1, '#d8923c']]); c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(140,80,20,.6)'; c.stroke(); siyanie(c, x, y - 26 * s, 62 * s, '#ffe2a0', .75); };
    const kapli = (x, y, n) => { for (let i = 0; i < n; i++) { const Y = y + i * 11; poly(c, [[x, Y], [x + 4.5, Y + 6], [x, Y + 12], [x - 4.5, Y + 6]], i % 2 ? '#ffffff' : '#ffe6b0'); c.lineWidth = 1; c.strokeStyle = 'rgba(150,90,30,.6)'; c.stroke(); } const Y = y + n * 11; c.beginPath(); c.moveTo(x, Y); c.quadraticCurveTo(x + 9, Y + 16, x, Y + 24); c.quadraticCurveTo(x - 9, Y + 16, x, Y); c.fillStyle = lin(c, x - 7, 0, x + 7, 0, [[0, '#c98443'], [.4, '#ffffff'], [1, '#f0c078']]); c.fill(); c.stroke(); };
    box(c, -7, -150, 14, 130, 3, poperek(c, -7, 14, M));
    const ruk = (k, a, y) => { trubka(c, 10, M, q => { q.moveTo(0, 6); q.bezierCurveTo(k * a * .4, 58, k * a * .92, 54, k * a, y); }); };
    [[1, 72, -34], [-1, 72, -34]].forEach(p => ruk(...p)); [-72, 72].forEach(x => chash(x, -34, .86));
    // girlyandy hrustalya
    [[-168, 0], [0, 168]].forEach(([a, b]) => { const s = a ? -1 : 1; for (let j = 0; j < 2; j++) for (let i = 1; i < 14; i++) { const t = i / 14, x = s * lerp(8, 166, t), y = lerp(-104 + j * 42, -8, t) + Math.sin(t * PI) * (34 + j * 14); ell(c, x, y, 4.2, 4.2, i % 2 ? '#fffdf2' : '#ffdf9c'); c.lineWidth = 1; c.strokeStyle = 'rgba(150,90,30,.55)'; c.stroke(); } });
    [[1, 174, -8], [-1, 174, -8]].forEach(p => ruk(...p)); [-174, 174].forEach(x => { chash(x, -8, 1.1); kapli(x, -2, 2); }); [-72, 72].forEach(x => kapli(x, 48, 2)); [-122, 122].forEach(x => kapli(x, 50, 1));
    shar(c, 0, -108, 17, '#b0702a'); ell(c, 0, -60, 24, 9, M[3]); shar(c, 0, 14, 28, '#b0702a'); ell(c, 0, 40, 12, 7, M[3]); kapli(0, 46, 3); chash(0, -28, 1);
  }
  function stremyanka(c) { // nachalo na polu
    tenPol(c, 10, 0, 130, 18, .6);
    [[-34, 96], [38, 128]].forEach(([a, b]) => liniya(c, [[a, -262], [b, -14]], 9, '#8d8a8c')); liniya(c, [[62, -90], [114, -90]], 6, '#77747a');
    [[-40, -88], [36, 60]].forEach(([a, b]) => { liniya(c, [[a, -268], [b, 0]], 16, '#6b6a70', 'butt'); liniya(c, [[a - 1.5, -268], [b - 1.5, 0]], 10, '#f6f3ee', 'butt'); liniya(c, [[a + 3, -268], [b + 3, 0]], 4, '#b9b4b0', 'butt'); box(c, b - 13, -10, 26, 12, 3, '#e08a2c'); });
    for (let i = 0; i < 5; i++) { const y = -216 + i * 46, t = (y + 268) / 268, a = lerp(-40, -88, t), b = lerp(36, 60, t); box(c, a - 6, y, b - a + 12, 13, 3, vdol(c, y, 13, STAL)); c.fillStyle = 'rgba(60,24,6,.35)'; c.fillRect(a, y + 13, b - a, 4); }
    box(c, -58, -282, 112, 19, 5, lin(c, 0, -282, 0, -263, [[0, '#ffc46a'], [.4, '#f0962c'], [1, '#a85a10']]));
  }
  function valik(c, cv) { // katok sverhu, ruchka vniz; centr katka v nule
    trubka(c, 11, STAL, k => { k.moveTo(84, 0); k.lineTo(104, 0); k.quadraticCurveTo(112, 0, 112, 12); k.lineTo(112, 52); k.quadraticCurveTo(112, 62, 100, 64); k.lineTo(10, 74); k.quadraticCurveTo(0, 76, 0, 88); k.lineTo(0, 112); });
    box(c, -14, 108, 28, 108, [8, 8, 14, 14], poperek(c, -14, 28, ['#8a3410', '#ffc79a', '#f08038', '#d8641f', '#7a2c0c', '#d8641f'])); box(c, -17, 104, 34, 14, 5, '#3a322d');
    box(c, 80, -20, 12, 40, 4, '#55504c'); box(c, -86, -31, 170, 62, 15, lin(c, 0, -31, 0, 31, [[0, svet(cv, .3)], [.28, svet(cv, .5)], [.6, cv], [1, temn(cv, .48)]]));
    c.save(); rr(c, -86, -31, 170, 62, 15); c.clip(); const r = rng(4); c.beginPath(); for (let i = 0; i < 260; i++) { const x = -86 + r() * 170, y = -31 + r() * 62; c.moveTo(x, y); c.lineTo(x + 3, y + 4); } c.lineWidth = 1.3; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke(); c.restore();
  }
  function otdelka(c) {
    const K = '#2f8086';
    komnata(c, { stena: '#dba566', uzor: 'gladko', lampy: [[452, 190]], pol: '#c18a55' });
    // potolok: naklonnaya ploskost so svetyaschimsya konturom
    poly(c, [[0, 0], [W, 0], [W, 72], [900, 132], [124, 132], [0, 72]], lin(c, 0, 40, 0, 132, [[0, '#e8c79a'], [1, '#fff6e2']]));
    poly(c, [[0, 72], [124, 132], [124, POL - 14], [0, 470]], lin(c, 0, 0, 124, 0, [[0, '#b98352'], [1, '#e3b67e']])); poly(c, [[W, 72], [900, 132], [900, POL - 14], [W, 470]], lin(c, W, 0, 900, 0, [[0, '#a9764a'], [1, '#dcae78']]));
    [[[0, 72], [124, 132]], [[124, 132], [900, 132]], [[900, 132], [W, 72]]].forEach(p => { c.save(); c.globalCompositeOperation = 'lighter'; [[34, .12], [20, .2], [11, .4]].forEach(q => liniya(c, p, q[0], `rgba(255,215,140,${q[1]})`)); c.restore(); liniya(c, p, 5.5, '#fffef6'); });
    c.fillStyle = lin(c, 0, 134, 0, 230, [[0, 'rgba(255,240,195,.7)'], [1, 'rgba(255,220,150,0)']]); c.fillRect(124, 134, 776, 70);
    // svezhaya kraska na stene
    c.save(); c.beginPath(); c.rect(124, 150, 776, 256); c.clip();
    const r = rng(6), kr = (x, w, y0, y1, rv) => { c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y0); for (let i = 0; i <= 14; i++) c.lineTo(x + w * i / 14, y0 + (rv ? r() * 16 : 0)); c.lineTo(x + w, y1); c.closePath(); c.fillStyle = lin(c, 0, 150, 0, 406, [[0, svet(K, .24)], [1, temn(K, .08)]]); c.fill(); };
    kr(650, 90, 184, 406, 1); kr(736, 90, 170, 406, 1); kr(822, 82, 188, 406, 1); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(736, 190, 4, 216); c.fillRect(822, 196, 4, 210); c.restore();
    // stremyanka, vedro
    v(c, 138, 484, 1.02, stremyanka);
    // lyustra
    siyanie(c, 440, 240, 270, '#ffd591', .4); liniya(c, [[440, 104], [440, 150]], 7, '#6b3c14'); ell(c, 440, 106, 38, 10, '#6b3c14'); ell(c, 440, 102, 38, 9, '#c08a3c'); v(c, 440, 280, 1.1, lyustra);
    // valik
    sten(c, 'rgba(20,30,20,.5)', 18, 10, 12, () => v(c, 764, 236, 1.0, () => valik(c, K), 0));
    // vedra s kraskoy
    [[636, K, 1], [900, '#e08a4a', .92]].forEach(([x, q, s]) => v(c, x, 478, s, () => { tenPol(c, 0, 0, 74, 14, .62); poly(c, [[-50, -84], [50, -84], [43, 0], [-43, 0]], poperek(c, -50, 100, ['#a9a29a', '#ffffff', '#ece4da', '#cfc5b8', '#8d847a', '#cfc5b8'])); box(c, -34, -62, 68, 40, 4, q); ell(c, 0, -85, 52, 12, '#d8d0c6'); ell(c, 0, -85, 46, 9, svet(q, .15)); ell(c, -12, -87, 18, 3, svet(q, .6)); c.beginPath(); c.moveTo(16, -78); c.quadraticCurveTo(18, -40, 23, -44); c.quadraticCurveTo(28, -40, 30, -79); c.fillStyle = q; c.fill(); c.beginPath(); c.arc(0, -84, 52, PI * 1.06, PI * 1.94); c.lineWidth = 3; c.strokeStyle = '#77747a'; c.stroke(); }));
  }

  // ==================== 12. LYUBOY BIZNES ====================
  function kartinka(c, x, y, w, h) { // zakat v gorah, vmesto foto
    c.save(); rr(c, x, y, w, h, Math.min(w, h) * .07); c.clip(); c.fillStyle = lin(c, 0, y, 0, y + h, [[0, '#2f4a8a'], [.45, '#e8709a'], [.75, '#ffb35c'], [1, '#ffe08a']]); c.fillRect(x, y, w, h);
    ell(c, x + w * .64, y + h * .48, h * .16, h * .16, '#fff4c8'); siyanie(c, x + w * .64, y + h * .48, h * .5, '#ffd896', .7);
    const g = (p, f) => poly(c, [[x, y + h]].concat(p.map(q => [x + w * q[0], y + h * q[1]]), [[x + w, y + h]]), f); g([[0, .62], [.18, .42], [.34, .62], [.52, .5], [.74, .7], [1, .52]], '#8a4a86'); g([[0, .8], [.22, .62], [.42, .8], [.66, .68], [.84, .82], [1, .74]], '#4a2f66'); g([[0, .94], [.3, .84], [.6, .93], [1, .86]], '#241c44'); c.restore();
  }
  function stranica(c, x, y, w, h) { // ekran monitora
    const O = '#ff702d', T = '#23242a', S = '#d9d5d0'; c.fillStyle = '#fffdf9'; c.fillRect(x, y, w, h); const u = w / 100;
    ell(c, x + 5 * u, y + 4.6 * u, 1.9 * u, 1.9 * u, O); box(c, x + 8.4 * u, y + 3.7 * u, 11 * u, 1.9 * u, u, T); [56, 65, 74].forEach(k => box(c, x + k * u, y + 3.9 * u, 6 * u, 1.4 * u, .7 * u, S)); box(c, x + 84 * u, y + 2.6 * u, 12 * u, 4 * u, 2 * u, T);
    c.fillStyle = lin(c, x, y, x + w, y, [[0, '#fff0e4'], [1, '#ffe0cb']]); c.fillRect(x, y + 9.2 * u, w, 30 * u);
    box(c, x + 5 * u, y + 13.4 * u, 34 * u, 4.4 * u, 1.2 * u, T); box(c, x + 5 * u, y + 19.6 * u, 26 * u, 4.4 * u, 1.2 * u, T); box(c, x + 5 * u, y + 26 * u, 30 * u, 1.3 * u, .6 * u, '#b9aca2');
    box(c, x + 5 * u, y + 30 * u, 19 * u, 6 * u, 3 * u, O); box(c, x + 9.5 * u, y + 32.3 * u, 10 * u, 1.5 * u, .7 * u, '#ffffff'); kartinka(c, x + 47 * u, y + 11.4 * u, 48 * u, 25.6 * u);
    [['#2f8f8a', 5], ['#f0b432', 36], ['#5b6fe0', 67]].forEach(([q, k]) => { box(c, x + k * u, y + 42 * u, 28 * u, 17 * u, 1.6 * u, '#f3eee8'); box(c, x + k * u, y + 42 * u, 28 * u, 10 * u, 1.6 * u, lin(c, x + k * u, y + 42 * u, x + (k + 28) * u, y + 52 * u, [[0, svet(q, .3)], [1, q]])); box(c, x + (k + 2) * u, y + 54 * u, 15 * u, 1.6 * u, .8 * u, T); });
  }
  function stranicaTel(c, x, y, w, h) {
    const O = '#ff702d', T = '#23242a'; c.fillStyle = '#fffdf9'; c.fillRect(x, y, w, h); const u = w / 100; c.fillStyle = lin(c, 0, y, 0, y + 120 * u, [[0, '#ffe0cb'], [1, '#fff4ea']]); c.fillRect(x, y, w, 122 * u);
    ell(c, x + 13 * u, y + 27 * u, 5.5 * u, 5.5 * u, O); [0, 1, 2].forEach(i => box(c, x + 78 * u, y + (22 + i * 4.6) * u, 14 * u, 2.4 * u, 1.2 * u, T)); kartinka(c, x + 8 * u, y + 40 * u, 84 * u, 58 * u); box(c, x + 8 * u, y + 105 * u, 74 * u, 9 * u, 3 * u, T); box(c, x + 8 * u, y + 118 * u, 52 * u, 9 * u, 3 * u, T);
    box(c, x + 8 * u, y + 135 * u, 84 * u, 19 * u, 9.5 * u, O); box(c, x + 30 * u, y + 142.5 * u, 40 * u, 4.4 * u, 2 * u, '#ffffff'); [['#2f8f8a', 8], ['#f0b432', 53]].forEach(([q, k]) => box(c, x + k * u, y + 162 * u, 39 * u, 50 * u, 5 * u, lin(c, 0, y + 162 * u, 0, y + 212 * u, [[0, svet(q, .35)], [1, q]])));
  }
  function obshee(c) {
    komnata(c, { stena: '#efbf83', uzor: 'doski', lampy: [[84, 114], [640, 100], [952, 114]], pol: '#8f6540' });
    polka(c, 706, 216, 270, '#8f5a30');
    [['#ff702d', 14, 62], ['#fff1dc', 18, 70], ['#2f8f8a', 13, 58], ['#39404a', 20, 66], ['#f0b432', 15, 60]].reduce((x, [q, w, h]) => { box(c, x, 216 - h, w, h, 2, lin(c, x, 0, x + w, 0, [[0, svet(q, .3)], [1, temn(q, .25)]])); c.fillStyle = 'rgba(255,245,220,.6)'; c.fillRect(x + 3, 224 - h, w - 6, 4); return x + w + 2; }, 722);
    rastenie(c, 870, 215, .5, '#ff702d', 9); shar(c, 938, 194, 22, '#f0b432');
    lampa(c, 84, 114, .85, '#ff702d'); lampa(c, 640, 100, .8, '#ff702d'); lampa(c, 952, 114, .8, '#ff702d');
    stol(c, 14, 424, 996, '#a5662f', 508);
    // monitor
    const x = 128, y = 100, w = 456, h = 288; tenPol(c, 356, 430, 170, 13, .6); siyanie(c, 356, 250, 340, '#fff3e0', .3);
    poly(c, [[312, 380], [400, 380], [412, 424], [300, 424]], lin(c, 300, 0, 412, 0, [[0, '#8d8a90'], [.3, '#ffffff'], [.6, '#c9c5c8'], [1, '#7c7a80']])); box(c, 262, 420, 188, 11, 5, vdol(c, 420, 11, STAL));
    sten(c, 'rgba(60,22,4,.55)', 30, 12, 14, () => box(c, x, y, w, h, 16, '#17181b')); box(c, x, y, w, h, 16, lin(c, x, y, x + w, y + h, [[0, '#55555c'], [.1, '#1d1e22'], [1, '#101114']]));
    c.save(); rr(c, x + 11, y + 11, w - 22, h - 26, 5); c.clip(); stranica(c, x + 11, y + 11, w - 22, h - 26); poly(c, [[x + 330, y], [x + 400, y], [x + 220, y + h], [x + 150, y + h]], 'rgba(255,255,255,.10)'); c.restore();
    // telefon
    tenPol(c, 716, 432, 96, 13, .65); box(c, 652, 418, 124, 14, 7, lin(c, 0, 418, 0, 432, [[0, '#6a5d54'], [1, '#17130f']])); sten(c, 'rgba(60,22,4,.5)', 24, 12, 8, () => v(c, 714, 294, 1, () => box(c, -62, -126, 124, 252, 22, '#17181b'), .05));
    v(c, 714, 294, 1, () => telefon(c, 124, 252, stranicaTel), .05);
    // klaviatura, mysh, chashka, rastenie
    poly(c, [[236, 438], [476, 438], [492, 462], [220, 462]], lin(c, 0, 438, 0, 462, [[0, '#ffffff'], [1, '#cfc7be']])); for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) box(c, 238 - j * 4 + i * (15.8 + j * .5), 441 + j * 7, 13, 5, 1.5, '#8d857d'); box(c, 220, 461, 272, 5, 2, '#a39a90');
    ell(c, 546, 454, 21, 12, 'rgba(50,18,4,.4)'); ell(c, 543, 449, 20, 12, lin(c, 0, 437, 0, 461, [[0, '#ffffff'], [1, '#b9b0a6']]));
    v(c, 858, 432, 1, () => { tenPol(c, 4, 0, 52, 9, .6); c.beginPath(); c.arc(36, -36, 18, -1.5, 1.5); c.lineWidth = 9; c.strokeStyle = '#d8541a'; c.stroke(); box(c, -36, -70, 72, 70, [5, 5, 18, 18], lin(c, -36, 0, 36, 0, [[0, '#c94a14'], [.27, '#ffb58a'], [.5, '#ff702d'], [1, '#a83a0c']])); ell(c, 0, -69, 35, 7, '#ffd2b4'); ell(c, 0, -68, 30, 5, '#4a2010'); [-10, 8].forEach((q, i) => { c.beginPath(); c.moveTo(q, -80); c.bezierCurveTo(q - 14, -96, q + 14, -106, q, -124 - i * 6); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.42)'; c.stroke(); }); });
    rastenie(c, 958, 434, .92, '#fff4e2', 12);
  }

  const SCENY = { beauty, barber, sto, parts, flowers, dental, mebel, remont, tancy, deti, otdelka, obshee };
  function risovat(ctx, id, w, h) {
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.scale(w / W, h / H);
    ctx.fillStyle = '#e8b56f'; ctx.fillRect(0, 0, W, H);
    (SCENY[id] || SCENY.obshee)(ctx); final(ctx); ctx.restore();
  }

  // ==================== EMBLEMY ====================
  // edinicy: holst 100 x 100 s centrom v nule, vsyo vnutri kruga radiusa 39; dyrki cherez evenodd
  const B = '#ffffff';
  const dyry = (c, fn) => { c.beginPath(); fn(c); c.fillStyle = B; c.fill('evenodd'); };
  const kr = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); c.closePath(); };
  const EMB = {
    beauty(c) { // fen
      v(c, 1.5, -5.5, .97, () => {
        dyry(c, () => { c.moveTo(-13, -13); c.bezierCurveTo(-2, -19, 14, -21, 23, -13); c.bezierCurveTo(31, -5, 31, 5, 23, 13); c.bezierCurveTo(14, 21, -2, 19, -13, 13); c.closePath(); [[13, 10.5], [20, 7.5]].forEach(q => krugly(c, q[0], -q[1], 3, q[1] * 2, 1.5)); });
        poly(c, [[-16, -10], [-33, -15], [-33, 15], [-16, 10]], B); poly(c, [[-4, 12], [11, 12], [17, 39], [4, 41]], B); liniya(c, [[6.2, 38.6], [14.6, 37.2]], 5, B);
      });
    },
    barber(c) { // nozhnicy
      v(c, 0, .5, .92, () => { [-1, 1].forEach(k => { v(c, 0, 4, [k, 1], () => { c.beginPath(); c.moveTo(-3.4, 1); c.lineTo(11, -39); c.quadraticCurveTo(17, -30, 13, -20); c.lineTo(4.5, 3); c.lineTo(-8, 17); c.lineTo(-13, 12); c.closePath(); c.fillStyle = B; c.fill(); c.lineWidth = 6; c.strokeStyle = B; c.beginPath(); c.ellipse(-14, 21, 8.6, 10, .6, 0, TAU); c.stroke(); }); }); });
    },
    sto(c) { v(c, 0, 0, 1, () => gayka(c, 77, B), -PI / 4); },
    parts(c) { // koleso
      dyry(c, () => { kr(c, 0, 0, 38); kr(c, 0, 0, 24); }); c.lineWidth = 4.4; c.strokeStyle = B; for (let i = 0; i < 5; i++) v(c, 0, 0, 1, () => poly(c, [[-3, -5], [3, -5], [5, -25], [-5, -25]], B), i / 5 * TAU); dyry(c, () => { kr(c, 0, 0, 9); kr(c, 0, 0, 3.4); });
    },
    flowers(c) { // cvetok so steblem
      v(c, 0, -11, 1, () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - PI / 2; dyry(c, () => { c.ellipse(Math.cos(a) * 16.5, Math.sin(a) * 16.5, 10.5, 7.6, a, 0, TAU); }); } ell(c, 0, 0, 6.2, 6.2, B); });
      c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(1, 26, 0, 38); c.lineWidth = 4.4; c.lineCap = 'butt'; c.strokeStyle = B; c.stroke(); [-1, 1].forEach(k => { c.beginPath(); c.moveTo(0, 35); c.quadraticCurveTo(k * 5, 19, k * 21, 19); c.quadraticCurveTo(k * 18, 33, 0, 35); c.fillStyle = B; c.fill(); });
    },
    dental(c) { v(c, 0, 1, .34, () => { c.beginPath(); zubPut(c); c.fillStyle = B; c.fill(); }); },
    mebel(c) { // kreslo
      c.translate(0, -.5); c.scale(.94, .94); box(c, -20, -30, 40, 30, [12, 12, 2, 2], B); [-1, 1].forEach(k => { box(c, k * 26 - 7.5, -9, 15, 32, [7.5, 7.5, 3, 3], B); box(c, k * 23 - 3, 25, 6, 8, 2, B); }); box(c, -16, 3, 32, 9, 3, B); box(c, -16, 14.5, 32, 8.5, 2, B);
    },
    remont(c) { // telefon s klyuchom
      dyry(c, () => { krugly(c, -20, -34, 40, 68, 8); krugly(c, -15, -27, 30, 47, 2); kr(c, 0, 27, 3.4); }); v(c, 0, -3.5, 1, () => gayka(c, 38, B), -PI / 4);
    },
    tancy(c) { v(c, -.6, 29.8, .208, () => para(c, { kozha: B, kostyum: B, volosy: B, plate: B, tufli: B })); },
    deti(c) { // golova mishki
      c.translate(0, 0); c.scale(.92, .92); [-1, 1].forEach(k => dyry(c, () => { kr(c, k * 23, -20, 12); kr(c, k * 23, -20, 5.4); })); dyry(c, () => { c.ellipse(0, 5, 32, 28, 0, 0, TAU); c.closePath(); kr(c, -12, -2, 3.6); kr(c, 12, -2, 3.6); c.moveTo(14, 15); c.ellipse(0, 15, 14, 10.5, 0, 0, TAU); c.closePath(); }); ell(c, 0, 11, 5.4, 3.8, B); liniya(c, [[0, 12], [0, 18.5]], 2.6, B); c.beginPath(); c.arc(0, 14.5, 6, .5, PI - .5); c.lineWidth = 2.6; c.stroke();
    },
    otdelka(c) { // valik
      c.translate(.5, -2.2); c.scale(.93, .93); box(c, -31, -29, 52, 19, 5, B); c.beginPath(); c.moveTo(24, -19.5); c.lineTo(30, -19.5); c.lineTo(30, -1); c.lineTo(-4, 5); c.lineTo(-4, 13); c.lineWidth = 4.6; c.lineJoin = 'round'; c.lineCap = 'butt'; c.strokeStyle = B; c.stroke(); box(c, -9.5, 12, 11, 25, 4, B);
    },
    obshee(c) { // kursor
      v(c, -1, 2, .97, () => { c.beginPath(); c.moveTo(-17, -35); c.lineTo(-17, 21); c.lineTo(-4.5, 10); c.lineTo(4, 31); c.lineTo(14, 27); c.lineTo(5.5, 6.5); c.lineTo(22, 5); c.closePath(); c.fillStyle = B; c.fill(); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = B; c.stroke(); });
    },
  };
  function emblema(ctx, id, s) {
    ctx.save(); ctx.translate(s / 2, s / 2); ctx.scale(s / 100, s / 100); (EMB[id] || EMB.obshee)(ctx); ctx.restore();
  }

  globalThis.VITRINY = { spisok, risovat, emblema };
})();
