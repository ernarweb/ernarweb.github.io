// Страница «Снежный шар»: своё название на вывеске, встряска телефоном, пальцем или кнопкой.
// Адрес для подарка: /shar/?n=Айгерим&s=beauty
(() => {
  'use strict';
  const $ = id => document.getElementById(id), kan = $('shar'), pole = $('nazvanie'), sfery = $('sfery'), par = new URLSearchParams(location.search);
  const SAYT = 'https://ernarweb.github.io/', PROBA = document.documentElement.hasAttribute('data-proba'), tiho = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chisto = v => [...String(v || '').replace(/(?!\u200d)[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>@]/gu, '').replace(/(?:\+?\d[\s().-]*){9,}|https?:\/\/|www\./gi, '').replace(/\s+/g, ' ')].slice(0, 34).join('');
  const est = id => VITRINY.spisok.some(x => x.id === id); let imya = chisto(par.get('n')).trim(), sfera = est(par.get('s')) ? par.get('s') : 'obshee'; const podarok = !!imya && !par.has('svoy');
  if (par.has('n')) document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));

  // ---------- мир: распаковка ----------
  async function mir(shag) {
    const t = $('mir'); let b; if (t) { const s = atob(t.textContent.trim()); b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); shag(1); }
    else { const r = await fetch('mir.gz'); if (!r.ok) throw new Error('мир не загрузился'); const vse = +r.headers.get('content-length') || 1.4e6, k = []; let n = 0; for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; k.push(value); n += value.length; shag(Math.min(1, n / vse)); } b = new Uint8Array(n); n = 0; for (const x of k) { b.set(x, n); n += x.length; } }
    if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const jn = new DataView(b.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + jn))), v = H.vershin, m = H.indeksov, hn = H.vys * H.vys * 4, q = H.obyom ** 3, o = new Uint8Array(4 + jn + v * 16 + m * 4 + hn + q * 5); o.set(b.subarray(0, 4 + jn)); let p = 4 + jn, w = 4 + jn; const V = new DataView(o.buffer);
    for (let k = 0; k < 3; k++) { let x = 0; for (let i = 0; i < v; i++) { const z = b[p + i] | b[p + v + i] << 8 | b[p + 2 * v + i] << 16; x += z >>> 1 ^ -(z & 1); V.setInt16(w + i * 16 + k * 2, x, true); } p += 3 * v; }
    for (let k = 6; k < 16; k++) { let x = 0; for (let i = 0; i < v; i++) { x = x + b[p + i] & 255; o[w + i * 16 + k] = x; } p += v; } w += v * 16;
    { let x = 0; for (let i = 0; i < m; i++) { const z = b[p + i] | b[p + m + i] << 8 | b[p + 2 * m + i] << 16; x += z & 1 ? -(z + 1 >> 1) : z >> 1; V.setUint32(w + i * 4, x, true); } p += 3 * m; w += m * 4; }
    o.set(b.subarray(p, p + hn), w); p += hn; w += hn; for (let k = 0; k < 5; k++) { let x = 0; for (let i = 0; i < q; i++) { x = x + b[p + i] & 255; o[w + i * 5 + k] = x; } p += q; } return o.buffer;
  }

  // ---------- сцена ----------
  const SV = { nebo: .66, vitrina: 1.35, fonar: 1.6, vyveska: 1.1, girlyanda: 1.5 }, TAB = ['С Новым годом!', 'ПЕТРОПАВЛОВСК 2027'];
  let s, sneg, mel = 1, W = 0, H = 0, t0 = 0, vr = 0; const sh = { ry: tiho ? 0 : -.9, wy: 0, rx: 0, wx: 0, rz: 0, wz: 0, x: 0, vx: 0, y: 0, vy: 0, z: 0, vz: 0, cel: null }, na = { x: 0, y: 0 }, kam = { x: 0, y: 0 }; let svet = 0, vkl = 0, pal, sled = [], ochered = [], smena = null, nabor = 0, buk = [], posl = 0;
  const pal_ = id => VITRINY.spisok.find(x => x.id === id), nadpis = () => imya || pal_(sfera).brend;
  const V0 = (x, y, z) => { const c = Math.cos(-sh.ry), d = Math.sin(-sh.ry); return [c * x + d * z, y, -d * x + c * z]; }; // мир → система шара
  const tolch = (x, y, z) => { if (sneg) sneg.tolchok(...V0(x, y, z)); };
  function tryahnut(sila = 1) { // серия рывков, как рукой
    if (!sneg) return; posl = performance.now(); try { navigator.vibrate?.([14, 60, 14, 60, 10]); } catch { } const T = vr; for (const [t, x, y, z] of [[0, 4.2, 1.6, .5], [.14, -4.6, .8, -.7], [.29, 4, -1, .9], [.44, -3.2, 1.8, -.4]]) ochered.push([T + t, () => { tolch(x * sila, y * sila, z * sila); if (!tiho) { sh.vx += x * .30 * sila; sh.vy += Math.abs(x) * .16 * sila; sh.wz -= x * .22 * sila; sh.wx += z * .3 * sila; } }]);
  }
  function smenit(id) { // свет гаснет, метель, загорается другой магазин
    if (id === sfera && smena === null) return tryahnut(.7); sfera = id; knopki(); ssylki(); tryahnut(.85); sh.cel = 0; smena = id; ochered.push([vr + .34, () => { if (smena === null) return; pal = pal_(smena); s.nadpisi(smena, TAB); smena = null; zazhech(.12); }]); vkl = -1; }
  function zazhech(pauza = 0) { buk = []; nabor = vr + pauza; vkl = 1; risVyv(true); }
  let vyvT = ''; function risVyv(sila) { const t = nadpis(); const g = vr - nabor; if (!sila && g > 1.6 && vyvT === t) return; vyvT = t; s.vyveska(t, (i, n) => { const a = i * Math.min(.055, .5 / n), k = g - a; if (k <= 0) return 0; return k > .34 ? 1 : (Math.sin(k * 90 + i * 5) > -.1 ? .35 + .65 * k / .34 : .05); }); }
  function kadr(tm) {
    requestAnimationFrame(kadr); if (document.hidden) return; const dt = Math.min(.05, (tm - t0) / 1000 || .016); t0 = tm; vr += dt; kach(dt); ochered = ochered.filter(([t, f]) => t > vr || (f(), false));
    // шар на пружинах: сдвиг, наклон, вращение с трением
    const p = (x, v, k, c) => v + (-k * x - c * v) * dt; sh.vx = p(sh.x, sh.vx, 190, 13); sh.x += sh.vx * dt; sh.vy = p(sh.y, sh.vy, 160, 15); sh.y = Math.max(0, sh.y + sh.vy * dt); sh.wz = p(sh.rz, sh.wz, 150, 10); sh.rz += sh.wz * dt; sh.wx = p(sh.rx, sh.wx, 150, 10); sh.rx += sh.wx * dt;
    let w0 = sh.wy; if (sh.cel !== null && !palec) { const d = Math.atan2(Math.sin(sh.cel - sh.ry), Math.cos(sh.cel - sh.ry)); sh.wy += (d * 9 - sh.wy * 5.2) * dt; if (Math.abs(d) < .004 && Math.abs(sh.wy) < .01) sh.cel = null; } else if (!palec) sh.wy *= Math.exp(-1.15 * dt); sh.ry += sh.wy * dt; if (Math.abs(sh.wy - w0) > .002) sneg.vrash(0, sh.wy - w0, 0);
    if (!tiho && !legko && !palec && sh.cel === null && Math.abs(sh.wy) < .03) sh.ry += Math.cos(vr * .33) * .022 * dt * 4;
    svet += ((vkl > 0 ? 1 : 0) - svet) * (1 - Math.exp(-dt * (vkl > 0 ? 7 : 22))); if (Math.abs((vkl > 0 ? 1 : 0) - svet) < .004) svet = vkl > 0 ? 1 : 0; for (const k of ['x', 'y']) if (Math.abs(na[k] - kam[k]) < .002) kam[k] = na[k]; for (const [a, b] of [['x', 'vx'], ['y', 'vy'], ['rz', 'wz'], ['rx', 'wx']]) if (Math.abs(sh[a]) < 4e-4 && Math.abs(sh[b]) < 4e-3) sh[a] = sh[b] = 0; if (!palec && sh.cel === null && Math.abs(sh.wy) < .004) sh.wy = 0; kam.x += (na.x - kam.x) * (1 - Math.exp(-dt * 5)); kam.y += (na.y - kam.y) * (1 - Math.exp(-dt * 5));
    risVyv(); sneg.shag(dt); s.snezhinki(sneg); s.kadr(sostoyanie(kan.width, kan.height)); if (!gotov) { gotov = true; document.body.classList.add('gotov'); }
  }
  let gotov = false;
  function sostoyanie(w, h, dop = {}) {
    const verh = dop.verh ?? ((document.body.classList.contains('podarok') ? $('komu') : pole).getBoundingClientRect().bottom + 12) / innerHeight, niz = dop.niz ?? $('niz').getBoundingClientRect().top / innerHeight, svob = (niz - verh) * h, r = Math.min(w * .425, svob * .425, h * .30), D = 6.2, ty = .1634 * (h / 2) / r, cy = verh + (niz - verh) * .475; // центр шара между полем и кнопками
    const a = kam.x * .16, b = .52 + kam.y * .5; const m = [.4, .7, .35, .5].map((v, i) => legko ? 1 : 1 + .05 * Math.sin(vr * (1.7 + i) + i));
    return Object.assign({ w, h, kam: { glaz: [Math.sin(a) * D, b, Math.cos(a) * D], cel: [0, -.10, 0], fov: Math.atan(ty) * 360 / Math.PI }, sdvig: [0, 1 - 2 * cy + .10 * r / (h / 2) * .4], ry: sh.ry, rx: sh.rx, rz: sh.rz, c: [sh.x, sh.y, 0], t: vr, tuman: .06 + .55 * sneg.buria, ekspoziciya: 1.15, siyanie: .045, apertura: .016, legko, pal, gorit: Math.min(1, svet * 1.1), svet: { nebo: SV.nebo, vitrina: SV.vitrina * svet, fonar: SV.fonar * m[1], vyveska: SV.vyveska * svet, girlyanda: SV.girlyanda } }, dop);
  }
  // ---------- качество под устройство ----------
  let ms = 16, kadrov = 0, pred = 0, bylo = [], hvatit = false, legko = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4; const dpr = Math.min(devicePixelRatio || 1, 2), malo = Math.min(innerWidth, innerHeight) < 600;
  function razmer() { W = innerWidth; H = innerHeight; const k = dpr * mel; kan.width = Math.round(W * k); kan.height = Math.round(H * k); }
  function kach(dt) { // медленно: сначала лёгкий режим, потом меньше точек; если не помогает (экран сам держит 30 кадров), вернуть как было
    ms += (dt * 1000 - ms) * .06; if (++kadrov < 60 || vr - pred < 1.6 || hvatit || ms < 21.5) return; pred = vr; bylo.push(ms); const n = bylo.length;
    if (n > 3 && ms > bylo[0] * .93) { hvatit = true; mel = 1; razmer(); return; }
    if (!legko) legko = true; else if (dpr * mel > .95) { mel = Math.max(.95 / dpr, mel * .8); razmer(); } else hvatit = true; }
  // ---------- палец ----------
  let palec = false, px = 0, py = 0, pt = 0, put = 0, py0 = 0; const DV = window.DeviceMotionEvent; let dvizh = false;
  kan.addEventListener('pointerdown', e => { if (!s) return; if (document.activeElement === pole) pole.blur(); palec = true; sh.cel = null; px = e.clientX; py = py0 = e.clientY; pt = e.timeStamp; put = 0; kan.setPointerCapture(e.pointerId); });
  kan.addEventListener('pointermove', e => { if (!palec) { if (e.pointerType === 'mouse') { na.x = e.clientX / innerWidth * 2 - 1; na.y = .4 - e.clientY / innerHeight * .8; } return; } const dx = e.clientX - px, dy = e.clientY - py, dt = Math.max(.004, (e.timeStamp - pt) / 1000), r = Math.min(innerWidth, 520) * .42; px = e.clientX; py = e.clientY; pt = e.timeStamp; put += Math.hypot(dx, dy); const w = dx / r / dt, d = w - sh.wy; sh.wy += d * .55; sh.ry += dx / r * .45; sneg.vrash(0, d * .32, 0); na.y = Math.max(-.7, Math.min(1.1, na.y + dy / r * .55)); if (Math.hypot(dx, dy) / r / dt > 9) { tolch(dx / r * 5, -dy / r * 5, 0); posl = performance.now(); } });
  const otpusk = e => { if (!palec) return; palec = false; sh.wy = Math.max(-7, Math.min(7, sh.wy)); if (put < 9 && e.type === 'pointerup') { razreshit(); tryahnut(); } podskazka(); };
  kan.addEventListener('pointerup', otpusk); kan.addEventListener('pointercancel', otpusk);
  // ---------- датчики телефона ----------
  const AYFON = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1); let sprosil = false, sr = [0, 0, 0], b0 = null;
  function naDvizh(e) { // встряска телефона толкает воду в шаре
    const a = e.acceleration && e.acceleration.x !== null ? e.acceleration : null, g = e.accelerationIncludingGravity; if (!a && (!g || g.x === null) || !sneg) return; dvizh = true;
    let v = a ? [a.x, a.y, a.z] : [g.x, g.y, g.z]; if (!a) { sr = sr.map((q, i) => q + (v[i] - q) * .1); v = v.map((q, i) => q - sr[i]); } if (AYFON) v = v.map(q => -q);
    const dt = Math.min(.05, (e.interval > 1 ? e.interval / 1000 : e.interval) || .016), l = Math.hypot(...v); if (l < 1.2) return; const k = dt * 3.2; tolch(v[0] * k, v[1] * k, v[2] * k);
    if (!tiho) { sh.vx += v[0] * dt * .55; sh.vy += Math.abs(v[1]) * dt * .30; sh.wz -= v[0] * dt * .5; } if (l > 11 && performance.now() - posl > 700) { posl = performance.now(); podskazka(); try { navigator.vibrate?.(12); } catch { } } }
  function naNaklon(e) { // наклон телефона чуть сдвигает взгляд
    if (e.beta === null) return; const g = Math.max(-35, Math.min(35, e.gamma || 0)), b = Math.max(-10, Math.min(95, e.beta)); b0 = b0 === null ? b : b0 + (b - b0) * .01; if (!palec) { na.x = -g / 30; na.y = Math.max(-.5, Math.min(.8, (b - b0) / 45)); } }
  function slushat() { for (const [n, f] of [['devicemotion', naDvizh], ['deviceorientation', naNaklon]]) { removeEventListener(n, f); addEventListener(n, f); } }
  function razreshit() { if (dvizh || sprosil || PROBA || !DV?.requestPermission) return; sprosil = true; DV.requestPermission().then(r => r === 'granted' && slushat(), () => { }); } // айфон спрашивает разрешение по нажатию
  if (DV && !PROBA) slushat();
  // ---------- поле, кнопки, ссылки ----------
  const podskazka = () => document.body.classList.add('ponyal'), palcem = matchMedia('(pointer: coarse)').matches; $('podsk').textContent = !palcem ? 'Покрутите шар мышкой или нажмите на него' : DV && !PROBA ? (AYFON ? 'Нажмите на шар, потом потрясите телефон' : 'Потрясите телефон или проведите по шару') : 'Проведите по шару пальцем или нажмите на него';
  const adres = () => `${SAYT}shar/?n=${encodeURIComponent(imya)}${sfera === 'obshee' ? '' : '&s=' + sfera}`;
  function ssylki() { const a = $('sayt'), n = nadpis(); a.href = `${SAYT}?${sfera === 'obshee' ? '' : `s=${sfera}&`}n=${encodeURIComponent(n)}`; a.querySelector('b').textContent = imya || 'на свой бизнес'; }
  function znachok(id, r = 44) { const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'); VITRINY.emblema(x, id, r * 2); return c; }
  function knopki() { for (const b of sfery.children) b.setAttribute('aria-pressed', b.dataset.id === sfera); }
  function ryad() { const p = [...VITRINY.spisok]; p.unshift(p.pop()); for (const x of p) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = x.id; b.append(znachok(x.id), x.podpis); b.onclick = () => { smenit(x.id); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: tiho ? 'auto' : 'smooth' }); }; sfery.append(b); } knopki(); }
  let tz = 0; pole.addEventListener('input', () => { const v = chisto(pole.value); if (v !== pole.value) pole.value = v; imya = v.trim(); ssylki(); sh.cel = 0; if (vkl > 0) { nabor = vr - 9; vyvT = ''; } clearTimeout(tz); tz = setTimeout(() => { if (s && imya) zazhech(); }, 900); });
  pole.addEventListener('keydown', e => { if (e.key === 'Enter') pole.blur(); }); pole.addEventListener('blur', () => { scrollTo(0, 0); if (s && imya) { clearTimeout(tz); zazhech(); tryahnut(.8); } });
  $('trya').onclick = () => { razreshit(); podskazka(); tryahnut(); };
  const skazat = (t, ssylka) => { const m = $('soob'); m.textContent = t; m.classList.toggle('ssylka', !!ssylka); m.classList.add('vidno'); clearTimeout(m.t); m.t = setTimeout(() => m.classList.remove('vidno'), ssylka ? 15000 : 2600); };
  $('otpr').onclick = async () => { if (!imya) { pole.focus(); return skazat('Сначала впишите название'); } const u = adres(), text = `С Новым годом! Снежный шар для «${imya}»: потрясите телефон`; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url: u }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); skazat(PROBA ? 'Ссылка заработает после публикации' : 'Ссылка скопирована'); } catch { skazat(u, true); } };
  if (podarok) { document.body.classList.add('podarok'); $('komu').textContent = `С Новым годом, ${imya}!`; $('svoy').onclick = () => { document.body.classList.remove('podarok'); pole.value = ''; imya = ''; ssylki(); zazhech(); pole.focus(); }; }
  pole.value = imya;
  // ---------- запуск ----------
  (async () => {
    ryad(); ssylki(); const hod = k => { $('hod').style.transform = `scaleX(${k})`; };
    const [b] = await Promise.all([mir(k => hod(.1 + .6 * k)), document.fonts.load('800 40px Inter', 'Вывеска Ққ').catch(() => { }), document.fonts.load('600 40px Inter', 'Вывеска').catch(() => { })]); hod(.8); await new Promise(r => setTimeout(r, 30));
    razmer(); const N = legko ? 5000 : malo ? 8000 : 13000; s = SHAR.sozdat(kan, b, { N, volokon: malo ? .7 : 1, sglazh: 4, rt: malo ? 1 : 1.15 }); hod(.9); await new Promise(r => setTimeout(r, 30)); SNEG.progrev(); sneg = SNEG.sozdat({ N, dolya: Math.min(.4, 1900 / N), seed: 5, vysota: s.vysota }); pal = pal_(sfera); s.nadpisi(sfera, TAB); hod(1);
    kan.addEventListener('webglcontextlost', () => { let k = 0; try { k = +sessionStorage.shar || 0; sessionStorage.shar = k + 1; } catch { k = 9; } if (k < 3) setTimeout(() => location.reload(), 400); }); // телефон отобрал видеопамять, пока вкладка была свёрнута
    addEventListener('resize', () => { if (Math.abs(innerWidth - W) > 1 || document.activeElement !== pole) razmer(); }); sh.cel = 0; vkl = 0; ochered.push([.5, () => zazhech()], [1.1, () => tryahnut(.75)]); requestAnimationFrame(t => { t0 = t; kadr(t); });
    globalThis.SHARIK = { s, get sneg() { return sneg; }, sh, tryahnut, smenit, get ms() { return ms; }, get mel() { return mel; }, get legko() { return legko; }, set legko(v) { legko = v; }, sostoyanie };
  })().catch(e => { console.error(e); document.body.classList.add('netu'); });
})();
