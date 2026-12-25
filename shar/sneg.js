// SNEG: sneg v vode vnutri steklyannogo shara.
// Voda: setka skorostey na granyah yacheek (perenos, zavihreniya, trenie, davlenie).
// Snezhinki: uvlekayutsya vodoy s zapazdyvaniem, padayut, lozhatsya, ischezayut, rozhdayutsya vverhu.
// Bez biblotek, bez Math.random i chasov: odinakovye vyzovy dayut odinakovyy sneg.
(function (G) {
  'use strict';

  const R_STEKLO = 0.975;   // steklo iznutri
  const R_SNEG = 0.962;     // dalshe tsentr snezhinki ne zahodit
  const ZEMLYA = -0.46;
  const V_MAX = 3.4;        // predel skorosti vody i snezhinok, radiusov v sekundu
  const VOZDUH = 0, LEZHIT = 1, SPIT = 2, ZHDET = 3, UHODIT = 4;   // UHODIT: letit i gasnet, chtoby poyavitsya v drugom meste

  // ---- plitka melkoy turbulentnosti: summa voln, u kazhdoy skorost poperek volny (divergentsiya = 0) ----
  const PL = 32, PM = PL - 1;
  function sdelatPlitku(sluch) {
    const d = new Float32Array(PL * PL * PL * 3), VOLN = 26;
    const c = new Float64Array(PL), s = new Float64Array(PL);
    for (let i = 0; i < PL; i++) { c[i] = Math.cos(i / PL * 2 * Math.PI); s[i] = Math.sin(i / PL * 2 * Math.PI); }
    for (let m = 0; m < VOLN; m++) {
      let kx, ky, kz, kk;
      do {
        kx = Math.floor(sluch() * 9) - 4; ky = Math.floor(sluch() * 9) - 4; kz = Math.floor(sluch() * 9) - 4;
        kk = kx * kx + ky * ky + kz * kz;
      } while (kk < 1 || kk > 17);
      let ax = sluch() - .5, ay = sluch() - .5, az = sluch() - .5;
      const pr = (ax * kx + ay * ky + az * kz) / kk;
      ax -= pr * kx; ay -= pr * ky; az -= pr * kz;
      const dl = Math.pow(kk, -0.42) / (Math.sqrt(ax * ax + ay * ay + az * az) + 1e-6);
      ax *= dl; ay *= dl; az *= dl;
      const f = Math.floor(sluch() * PL);
      for (let z = 0, q = 0; z < PL; z++) for (let y = 0; y < PL; y++) {
        let t = (kz * z + ky * y + f) & PM;
        for (let x = 0; x < PL; x++, q += 3) {
          const v = c[t]; t = (t + kx) & PM;
          d[q] += ax * v; d[q + 1] += ay * v; d[q + 2] += az * v;
        }
      }
    }
    let e = 0;
    for (let i = 0; i < d.length; i++) e += d[i] * d[i];
    e = 1 / Math.sqrt(e / d.length);
    for (let i = 0; i < d.length; i++) d[i] *= e;
    return d;
  }

  function sozdat(o) {
    o = o || {};
    const N = o.N || 4500, setka = o.setka || 18, DOLYA = o.dolya || .64;   // DOLYA: skolko snega vidno v pokoe; ostalnoe zhdet meteli
    let zerno = ((o.seed === undefined ? 1 : o.seed) * 2654435761 + 12345) >>> 0;
    function sl() {                       // mulberry32
      zerno = (zerno + 0x6D2B79F5) >>> 0;
      let t = Math.imul(zerno ^ (zerno >>> 15), 1 | zerno);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const plitka = sdelatPlitku(sl);

    // ---- karta vysot ----
    let vn = 2, vd = new Float32Array(4).fill(ZEMLYA);
    if (o.vysota && o.vysota.data) {
      vn = o.vysota.n; vd = new Float32Array(o.vysota.data);
      for (let i = 0; i < vd.length; i++) if (!(vd[i] > -1)) vd[i] = -1;
    }
    function vys(x, z) {
      let a = (x + 1) * .5 * vn - .5, b = (z + 1) * .5 * vn - .5;
      a = a < 0 ? 0 : a > vn - 1.001 ? vn - 1.001 : a;
      b = b < 0 ? 0 : b > vn - 1.001 ? vn - 1.001 : b;
      const i = a | 0, j = b | 0, q = j * vn + i; a -= i; b -= j;
      return (vd[q] * (1 - a) + vd[q + 1] * a) * (1 - b) + (vd[q + vn] * (1 - a) + vd[q + vn + 1] * a) * b;
    }

    // ================= VODA =================
    // odna yacheyka zapasa s kazhdoy storony; vse massivy M*M*M, M = n+1
    const h = 2 / setka, n = setka + 2, M = n + 1, MM = M * M, V = M * MM, O = -1 - h, ih = 1 / h;
    const zhid = new Uint8Array(V);
    for (let k = 1; k < n - 1; k++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const x = O + (i + .5) * h, y = O + (j + .5) * h, z = O + (k + .5) * h;
      if (x * x + y * y + z * z > R_STEKLO * R_STEKLO) continue;
      const e = h * .25;
      const v = (vys(x - e, z - e) + vys(x + e, z - e) + vys(x - e, z + e) + vys(x + e, z + e)) * .25;
      if (y > v) zhid[i + M * j + MM * k] = 1;
    }
    const SH = [1, M, MM];
    // yacheyki bez sosedey ubiraem
    for (let c = MM; c < V - MM; c++) if (zhid[c] &&
      !(zhid[c - 1] + zhid[c + 1] + zhid[c - M] + zhid[c + M] + zhid[c - MM] + zhid[c + MM])) zhid[c] = 0;
    const spK = [], spCh = [];
    for (let c = 0; c < V; c++) if (zhid[c]) {
      const i = c % M, j = ((c / M) | 0) % M, k = (c / MM) | 0;
      ((i + j + k) & 1 ? spCh : spK).push(c);
    }
    const yach = Int32Array.from(spK.concat(spCh)), YN = yach.length;   // snachala krasnye, potom chernye
    const obr = new Float32Array(V);                                    // 1 / chislo zhidkih sosedey
    for (let q = 0; q < YN; q++) {
      const c = yach[q];
      obr[c] = 1 / (zhid[c - 1] + zhid[c + 1] + zhid[c - M] + zhid[c + M] + zhid[c - MM] + zhid[c + MM]);
    }
    // grani po trem osyam
    let sk = [new Float32Array(V), new Float32Array(V), new Float32Array(V)];
    let sn = [new Float32Array(V), new Float32Array(V), new Float32Array(V)];
    const gran = [], gx = [], gy = [], gz = [], tren = [], doC = [], doS = [], doI = [];
    for (let a = 0; a < 3; a++) {
      const s = SH[a], sp = [], ok = new Uint8Array(V);
      for (let c = MM; c < V; c++) if (zhid[c] && zhid[c - s]) { sp.push(c); ok[c] = 1; }
      const L = sp.length;
      const X = new Float32Array(L), Y = new Float32Array(L), Z = new Float32Array(L), T = new Float32Array(L);
      const mesto = function (c, p) {
        p[0] = O + (c % M + (a === 0 ? 0 : .5)) * h;
        p[1] = O + (((c / M) | 0) % M + (a === 1 ? 0 : .5)) * h;
        p[2] = O + (((c / MM) | 0) + (a === 2 ? 0 : .5)) * h;
      };
      const p = [0, 0, 0];
      for (let q = 0; q < L; q++) {
        mesto(sp[q], p); X[q] = p[0]; Y[q] = p[1]; Z[q] = p[2];
        const r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
        const kSteklu = Math.max(0, 1 - (R_STEKLO - r) / (1.6 * h));
        const kZemle = Math.max(0, 1 - Math.max(0, p[1] - vys(p[0], p[2])) / (1.6 * h));
        T[q] = 0.13 + 0.32 * Math.max(kSteklu, kZemle);
      }
      gran.push(Int32Array.from(sp)); gx.push(X); gy.push(Y); gz.push(Z); tren.push(T);
      // grani u stekla: prodolzhaem skorost naruzhu, chtoby stupenki setki ne tormozili sneg
      const C = [], S = [0], I = [];
      for (let k = 1; k < n; k++) for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) {
        const c = i + M * j + MM * k;
        if (ok[c]) continue;
        mesto(c, p);
        if (p[0] * p[0] + p[1] * p[1] + p[2] * p[2] < .72 || p[1] < vys(p[0], p[2])) continue;
        const nach = I.length;
        for (let b = 0; b < 3; b++) { if (ok[c - SH[b]]) I.push(c - SH[b]); if (c + SH[b] < V && ok[c + SH[b]]) I.push(c + SH[b]); }
        if (I.length > nach) { C.push(c); S.push(I.length); }
      }
      doC.push(Int32Array.from(C)); doS.push(Int32Array.from(S)); doI.push(Int32Array.from(I));
    }
    const dav = new Float32Array(V), dvg = new Float32Array(V);
    // skorost v uglah yacheek, tri chisla podryad: otsyuda berut i sneg, i perenos
    const ugol = new Float32Array(V * 3);
    const spU = [];
    for (let k = 1; k < n; k++) for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) {
      const c = i + M * j + MM * k;
      if (zhid[c] || zhid[c - 1] || zhid[c - M] || zhid[c - MM] || zhid[c - 1 - M] || zhid[c - 1 - MM] || zhid[c - M - MM] || zhid[c - 1 - M - MM]) spU.push(c);
    }
    const ugly = Int32Array.from(spU), UN = ugly.length;
    const cx = new Float32Array(V), cy = new Float32Array(V), cz = new Float32Array(V);
    const wx = new Float32Array(V), wy = new Float32Array(V), wz = new Float32Array(V), wm = new Float32Array(V);
    let sila = 0;          // srednekvadratichnaya skorost vody
    let spokoyno = true;   // voda stoit: setku mozhno ne schitat

    function perenos(a, dt) {
      const L = gran[a], X = gx[a], Y = gy[a], Z = gz[a], T = tren[a], U = sk[a], W = sn[a];
      const sx = a === 0 ? 0 : .5, sy = a === 1 ? 0 : .5, sz = a === 2 ? 0 : .5, pr = n - .001;
      for (let q = 0, m = L.length; q < m; q++) {
        const x = X[q], y = Y[q], z = Z[q];
        // skorost v grani: srednee chetyreh uglov
        const g = L[q], b1 = a === 0 ? M : 1, b2 = a === 2 ? M : MM;
        const u0 = g * 3, u1 = (g + b1) * 3, u2 = (g + b2) * 3, u3 = (g + b1 + b2) * 3, d = dt * .25 * ih;
        let fx = (x - O) * ih - (ugol[u0] + ugol[u1] + ugol[u2] + ugol[u3]) * d - sx;
        let fy = (y - O) * ih - (ugol[u0 + 1] + ugol[u1 + 1] + ugol[u2 + 1] + ugol[u3 + 1]) * d - sy;
        let fz = (z - O) * ih - (ugol[u0 + 2] + ugol[u1 + 2] + ugol[u2 + 2] + ugol[u3 + 2]) * d - sz;
        fx = fx < 0 ? 0 : fx > pr ? pr : fx; fy = fy < 0 ? 0 : fy > pr ? pr : fy; fz = fz < 0 ? 0 : fz > pr ? pr : fz;
        const i = fx | 0, j = fy | 0, k = fz | 0, c = i + M * j + MM * k;
        fx -= i; fy -= j; fz -= k;
        const ex = 1 - fx, ey = 1 - fy;
        const v = ((U[c] * ex + U[c + 1] * fx) * ey + (U[c + M] * ex + U[c + M + 1] * fx) * fy) * (1 - fz) +
          ((U[c + MM] * ex + U[c + MM + 1] * fx) * ey + (U[c + MM + M] * ex + U[c + MM + M + 1] * fx) * fy) * fz;
        W[g] = v / (1 + T[q] * dt);
      }
    }

    function zavihrit(dt, eps) {   // vozvrashchaem vihri, kotorye grubaya setka razmyvaet
      const u = sn[0], v = sn[1], w = sn[2];
      for (let q = 0; q < YN; q++) {
        const c = yach[q];
        cx[c] = (u[c] + u[c + 1]) * .5; cy[c] = (v[c] + v[c + M]) * .5; cz[c] = (w[c] + w[c + MM]) * .5;
      }
      for (let q = 0; q < YN; q++) {
        const c = yach[q], a = zhid[c - 1] & zhid[c + 1], b = zhid[c - M] & zhid[c + M], d = zhid[c - MM] & zhid[c + MM];
        const X = b * (cz[c + M] - cz[c - M]) - d * (cy[c + MM] - cy[c - MM]);
        const Y = d * (cx[c + MM] - cx[c - MM]) - a * (cz[c + 1] - cz[c - 1]);
        const Z = a * (cy[c + 1] - cy[c - 1]) - b * (cx[c + M] - cx[c - M]);
        wx[c] = X; wy[c] = Y; wz[c] = Z; wm[c] = Math.sqrt(X * X + Y * Y + Z * Z);
      }
      for (let q = 0; q < YN; q++) {
        const c = yach[q];
        let a = wm[c + 1] - wm[c - 1], b = wm[c + M] - wm[c - M], d = wm[c + MM] - wm[c - MM];
        const l = eps * dt * .5 * ih / (Math.sqrt(a * a + b * b + d * d) + 1e-4);
        a *= l; b *= l; d *= l;
        cx[c] = b * wz[c] - d * wy[c]; cy[c] = d * wx[c] - a * wz[c]; cz[c] = a * wy[c] - b * wx[c];
      }
      let L = gran[0];
      for (let q = 0; q < L.length; q++) { const c = L[q]; u[c] += (cx[c] + cx[c - 1]) * .5; }
      L = gran[1];
      for (let q = 0; q < L.length; q++) { const c = L[q]; v[c] += (cy[c] + cy[c - M]) * .5; }
      L = gran[2];
      for (let q = 0; q < L.length; q++) { const c = L[q]; w[c] += (cz[c] + cz[c - MM]) * .5; }
    }

    function davlenie(krugov) {
      const u = sk[0], v = sk[1], w = sk[2];
      for (let q = 0; q < YN; q++) {
        const c = yach[q];
        dvg[c] = u[c + 1] - u[c] + v[c + M] - v[c] + w[c + MM] - w[c];
      }
      for (let r = 0; r < krugov; r++) {
        const om = r === 0 ? 1 : 1.62;
        for (let q = 0; q < YN; q++) {
          const c = yach[q];
          const t = (dav[c - 1] + dav[c + 1] + dav[c - M] + dav[c + M] + dav[c - MM] + dav[c + MM] - dvg[c]) * obr[c];
          dav[c] += (t - dav[c]) * om;
        }
      }
      for (let a = 0; a < 3; a++) {
        const L = gran[a], U = sk[a], s = SH[a];
        for (let q = 0; q < L.length; q++) { const c = L[q]; U[c] -= dav[c] - dav[c - s]; }
      }
    }

    function izmerit() {   // sila dvizheniya i myagkiy predel skorosti
      let e = 0, m = 0, k = 0;
      for (let a = 0; a < 3; a++) {
        const L = gran[a], U = sk[a];
        for (let q = 0; q < L.length; q++) { const v = U[L[q]]; e += v * v; if (v > m) m = v; else if (-v > m) m = -v; }
        k += L.length;
      }
      sila = Math.sqrt(3 * e / k);
      if (m > V_MAX) {
        for (let a = 0; a < 3; a++) {
          const L = gran[a], U = sk[a];
          for (let q = 0; q < L.length; q++) { const v = U[L[q]]; if (v > V_MAX) U[L[q]] = V_MAX; else if (v < -V_MAX) U[L[q]] = -V_MAX; }
        }
      }
    }

    function vUgly() {
      for (let a = 0; a < 3; a++) {
        const U = sk[a], C = doC[a], S = doS[a], I = doI[a];
        for (let q = 0; q < C.length; q++) {
          let v = 0; const e = S[q + 1];
          for (let t = S[q]; t < e; t++) v += U[I[t]];
          U[C[q]] = v / (e - S[q]);
        }
      }
      const u = sk[0], v = sk[1], w = sk[2];
      for (let q = 0; q < UN; q++) {
        const c = ugly[q], t = c * 3;
        ugol[t] = (u[c] + u[c - M] + u[c - MM] + u[c - M - MM]) * .25;
        ugol[t + 1] = (v[c] + v[c - 1] + v[c - MM] + v[c - 1 - MM]) * .25;
        ugol[t + 2] = (w[c] + w[c - 1] + w[c - M] + w[c - 1 - M]) * .25;
      }
      // steklyannye grani dlya davleniya snova zakryty
      for (let a = 0; a < 3; a++) { const U = sk[a], C = doC[a]; for (let q = 0; q < C.length; q++) U[C[q]] = 0; }
    }

    function shagVody(dt) {
      if (spokoyno) return;
      // dlya perenosa grani u stekla nuzhny zapolnennymi, poetomu berem ih iz uglov cherez vUgly proshlogo shaga
      for (let a = 0; a < 3; a++) {
        const U = sk[a], C = doC[a], S = doS[a], I = doI[a];
        for (let q = 0; q < C.length; q++) {
          let v = 0; const e = S[q + 1];
          for (let t = S[q]; t < e; t++) v += U[I[t]];
          U[C[q]] = v / (e - S[q]);
        }
      }
      perenos(0, dt); perenos(1, dt); perenos(2, dt);
      if (sila > .08) zavihrit(dt, .26 * sila / (sila + .35));
      const t = sk; sk = sn; sn = t;
      for (let a = 0; a < 3; a++) { const U = sk[a], C = doC[a]; for (let q = 0; q < C.length; q++) U[C[q]] = 0; }
      davlenie(12);
      izmerit();
      if (sila < .006) {
        for (let a = 0; a < 3; a++) { sk[a].fill(0); sn[a].fill(0); }
        dav.fill(0); ugol.fill(0); sila = 0; spokoyno = true;
        return;
      }
      vUgly();
    }

    // sgustok dvizheniya bez istochnikov: struya vdol osi s vozvratom po bokam ili vihr vokrug osi
    function sgustok(px, py, pz, ax, ay, az, r, struya) {
      const i2 = 1 / (r * r), i1 = 2.2 / r;
      for (let a = 0; a < 3; a++) {
        const L = gran[a], X = gx[a], Y = gy[a], Z = gz[a], U = sk[a];
        for (let q = 0; q < L.length; q++) {
          const x = X[q] - px, y = Y[q] - py, z = Z[q] - pz, t = (x * x + y * y + z * z) * i2;
          if (t > 5) continue;
          const g = Math.exp(-t);
          if (struya) {
            const s = (x * ax + y * ay + z * az) * i2;
            U[L[q]] += g * (a === 0 ? ax * (1 - t) + x * s : a === 1 ? ay * (1 - t) + y * s : az * (1 - t) + z * s);
          } else {
            U[L[q]] += g * i1 * (a === 0 ? ay * z - az * y : a === 1 ? az * x - ax * z : ax * y - ay * x);
          }
        }
      }
      spokoyno = false;
    }

    // ================= SNEZHINKI =================
    const pos = new Float32Array(N * 3), prev = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    const razmer = new Float32Array(N), vidno = new Float32Array(N), faza = new Float32Array(N);
    const pad = new Float32Array(N), otst = new Float32Array(N), srok = new Float32Array(N), sost = new Uint8Array(N);
    const spyat = new Int32Array(N); let spN = 0;
    const SIN = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) SIN[i] = Math.sin(i / 1024 * 2 * Math.PI);
    const mestoP = new Float32Array(3);
    let nomer = Math.floor(sl() * 1000);

    function naKupole() {      // ravnomerno po krugu, esli smotret sverhu: togda i ves obem rovnyy
      nomer++;
      const r = .952 * Math.sqrt((nomer * .7548776662466927 + sl() * .02) % 1), f = 2 * Math.PI * ((nomer * .5698402909980532) % 1);
      mestoP[0] = r * Math.cos(f); mestoP[2] = r * Math.sin(f);
      mestoP[1] = Math.sqrt(.957 * .957 - r * r);
    }
    function vObeme() {
      for (let t = 0; t < 40; t++) {
        const x = sl() * 1.9 - .95, y = sl() * 1.9 - .95, z = sl() * 1.9 - .95;
        if (x * x + y * y + z * z < .89 && y > vys(x, z) + .03) { mestoP[0] = x; mestoP[1] = y; mestoP[2] = z; return; }
      }
      naKupole();
    }
    function postavit(i) {
      const p = i * 3;
      pos[p] = prev[p] = mestoP[0]; pos[p + 1] = prev[p + 1] = mestoP[1]; pos[p + 2] = prev[p + 2] = mestoP[2];
    }

    // ustanovivshiysya snegopad: vozrast kazhdoy snezhinki ravnomeren na ee puti ot kupola do ischeznoveniya
    let potok = 0;
    for (let i = 0; i < N; i++) {
      const m = Math.pow(sl(), 2.6);                      // mnogo melkih, malo krupnyh
      razmer[i] = .55 + 1.15 * m; faza[i] = sl();
      pad[i] = .056 + .05 * m + .014 * sl();
      otst[i] = 1 / (.045 + .05 * m + .02 * sl());
      const p = i * 3;
      if (i < N * DOLYA) {
        for (let t = 0; ; t++) {
          naKupole();
          const x = mestoP[0], z = mestoP[2], y0 = mestoP[1];
          const dno = Math.max(vys(x, z), -Math.sqrt(R_SNEG * R_SNEG - x * x - z * z));
          const put = Math.max(.01, y0 - dno) / pad[i], lezh = 1 + 2 * sl(), vsego = put + lezh + .8;
          if (t < 200 && sl() * 34 > vsego) continue;
          const v = sl() * vsego;
          potok += 1 / vsego;
          mestoP[1] = v < put ? y0 - v * pad[i] : dno + .004;
          postavit(i);
          if (v < put) { sost[i] = VOZDUH; vidno[i] = Math.min(1, v); vel[p + 1] = -pad[i]; }
          else { sost[i] = LEZHIT; srok[i] = lezh - (v - put); vidno[i] = srok[i] > 0 ? 1 : Math.max(0, 1 + srok[i] / .8); }
          break;
        }
      } else {
        for (let t = 0; t < 60; t++) {
          const r = .86 * Math.sqrt(sl()), f = sl() * 2 * Math.PI;
          mestoP[0] = r * Math.cos(f); mestoP[2] = r * Math.sin(f); mestoP[1] = vys(mestoP[0], mestoP[2]) + .004;
          if (mestoP[1] * mestoP[1] + r * r < .9) break;
        }
        const l = Math.sqrt(mestoP[0] * mestoP[0] + mestoP[1] * mestoP[1] + mestoP[2] * mestoP[2]);
        if (l > R_SNEG) for (let a = 0; a < 3; a++) mestoP[a] *= R_SNEG / l;
        postavit(i); sost[i] = SPIT; spyat[spN++] = i;
      }
    }

    let vremya = 0, dolg = 0, nakop = 0, shx = 0, shy = 0, shz = 0, ostatok = 0, obmen = 0;

    const s = {
      N, pos, prev, razmer, vidno, faza, buria: 0,
      tyaga: new Float32Array([0, -1, 0]),   // kuda padaet sneg v sisteme shara (esli shar naklonili)

      vrash(dx, dy, dz) {
        const d = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
        if (!(d > 1e-7) || d > 1e4) return;
        for (let a = 0; a < 3; a++) {
          const L = gran[a], X = gx[a], Y = gy[a], Z = gz[a], U = sk[a];
          for (let q = 0; q < L.length; q++)
            U[L[q]] -= a === 0 ? dy * Z[q] - dz * Y[q] : a === 1 ? dz * X[q] - dx * Z[q] : dx * Y[q] - dy * X[q];
        }
        for (let i = 0; i < N; i++) if (sost[i] === VOZDUH || sost[i] === UHODIT) {
          const p = i * 3, x = pos[p], y = pos[p + 1], z = pos[p + 2];
          vel[p] -= dy * z - dz * y; vel[p + 1] -= dz * x - dx * z; vel[p + 2] -= dx * y - dy * x;
        }
        spokoyno = false; sila += d * .5;
      },

      tolchok(ax, ay, az) {
        let a = Math.sqrt(ax * ax + ay * ay + az * az);
        if (!(a > 1e-6)) return;
        if (a > 8) { const k = 8 / a; ax *= k; ay *= k; az *= k; a = 8; }
        // snezhinki tyazhelee vody: otstayut, kazhdaya po-svoemu
        for (let i = 0; i < N; i++) if (sost[i] === VOZDUH) {
          const p = i * 3, k = .1 + .34 * faza[i];
          vel[p] -= ax * k; vel[p + 1] -= ay * k; vel[p + 2] -= az * k;
        }
        nakop += a;
        if (nakop < .5) return;                           // melkaya drozh kopitsya, vihrey poka net
        a = Math.min(8, nakop); nakop = 0;
        const l = Math.sqrt(ax * ax + ay * ay + az * az), ex = ax / l, ey = ay / l, ez = az / l;
        const zap = 1 / (1 + sila * .55);                 // uzhe burlit: novye vihri slabee, inache razneset
        // bolshoy perekat vody protiv tolchka
        const b = .36 * a * zap;
        sgustok(.1 * (sl() - .5), .18, .1 * (sl() - .5), -ex * b, -ey * b + b * .35, -ez * b, .62, true);
        const skolko = Math.min(9, 2 + Math.floor(a * 1.6));
        for (let q = 0; q < skolko; q++) {
          const f = sl() * 6.2832, r = .25 + .45 * sl(), rad = .24 + .24 * sl(), g = .54 * a * zap * (.6 + .8 * sl());
          const x = r * Math.cos(f), z = r * Math.sin(f);
          if (q % 3 === 0) {                              // struya ot zemli vverh
            const nx = (sl() - .5) * .9, nz = (sl() - .5) * .9;
            sgustok(x, -.28 + .3 * sl(), z, g * nx, g * 1.15, g * nz, rad, true);
          } else {                                        // vihr poperek tolchka
            let vx = sl() * 2 - 1, vy = sl() * 2 - 1, vz = sl() * 2 - 1;
            const d = (vx * ex + vy * ey + vz * ez) * .7;
            vx -= d * ex; vy -= d * ey; vz -= d * ez;
            const m = g / (Math.sqrt(vx * vx + vy * vy + vz * vz) + .05);
            sgustok(x, -.2 + .8 * sl(), z, vx * m, vy * m, vz * m, rad, false);
          }
        }
        sila += a * .15;
        podnyat(a);
      },

      shag(dt) {
        if (!(dt > 0)) return;
        if (dt > .25) dt = .25;
        const m = Math.ceil(dt * 30 - 1e-3), d = dt / Math.max(1, m);
        prev.set(pos);
        for (let i = 0; i < Math.max(1, m); i++) { shagVody(d); shagSnega(d); }
      }
    };

    // tolchok sryvaet lezhashchiy sneg i budit spyashchiy
    function podnyat(a) {
      const vz = Math.min(1, Math.max(0, (a - .5) / 2.6)), ver = vz * vz * (3 - 2 * vz);
      spN = 0;
      for (let i = 0; i < N; i++) {
        const st = sost[i], p = i * 3;
        if (st !== LEZHIT && st !== SPIT) continue;
        if (sl() > ver) { if (st === SPIT) spyat[spN++] = i; continue; }
        if (st === SPIT && sl() < .6) { srok[i] = .04 + .5 * sl(); sost[i] = ZHDET; continue; }  // proyavitsya pryamo v meteli
        sost[i] = VOZDUH;
        const u = a * (.25 + .75 * sl());
        vel[p] = (sl() - .5) * u; vel[p + 1] = u; vel[p + 2] = (sl() - .5) * u;
      }
    }

    function shagSnega(dt) {
      vremya += dt;
      nakop *= 1 - Math.min(1, dt * 3);
      const cel = 1 - Math.exp(-sila * 1.5);
      s.buria += (cel - s.buria) * (1 - Math.exp(-dt * (cel > s.buria ? 14 : 2.5)));
      const bur = s.buria, metel = bur > .3;
      const tx = s.tyaga[0], ty = s.tyaga[1], tz = s.tyaga[2];

      // --- vozvrat spyashchih: v pokoe sverhu rovnym potokom, v metel srazu v obem ---
      const aktivno = N - spN, nado = N * DOLYA;
      let k = 1 + 3 * (nado - aktivno) / nado; k = k < .8 ? .8 : k > 2 ? 2 : k;
      dolg += potok * k * dt;
      while (dolg >= 1) {
        dolg -= 1;
        if (!spN) continue;
        const q = (sl() * spN) | 0, i = spyat[q]; spyat[q] = spyat[--spN];
        naKupole(); postavit(i);
        vel[i * 3] = vel[i * 3 + 2] = 0; vel[i * 3 + 1] = -pad[i]; vidno[i] = 0; sost[i] = VOZDUH;
      }
      if (metel) {
        ostatok += spN * dt * bur * 3.5;
        while (ostatok >= 1) {
          ostatok -= 1;
          if (!spN) continue;
          const q = (sl() * spN) | 0, i = spyat[q]; spyat[q] = spyat[--spN];
          sost[i] = ZHDET; srok[i] = 0;
        }
        // nemnogo snezhinok nezametno perestavlyaem: sgustki rassasyvayutsya, metel gustaya vezde
        obmen += N * dt * .55 * bur;
        while (obmen >= 1) { obmen -= 1; const i = (sl() * N) | 0; if (sost[i] === VOZDUH) sost[i] = UHODIT; }
      }

      // sdvig plitok turbulentnosti: v pokoe pochti stoyat, v metel begut
      const hod = dt * (.12 + .55 * bur);
      shx += hod * .8; shy += hod * .55; shz -= hod * .67;
      const M1 = PL / 1.7, M2 = PL / .66;
      const ax1 = shx * M1 + 64 * PL, ay1 = shy * M1 + 64 * PL, az1 = shz * M1 + 64 * PL;
      const ax2 = -shz * M2 * .9 + 64 * PL, ay2 = -shx * M2 * .7 + 64 * PL, az2 = shy * M2 + 64 * PL;
      const proyav = dt * (1 + 5 * bur), voda = !spokoyno, PP = PL * PL;
      const vMax2 = V_MAX * V_MAX;

      for (let i = 0; i < N; i++) {
        const st = sost[i], p = i * 3;
        if (st === SPIT) continue;
        if (st === ZHDET) {
          srok[i] -= dt;
          if (srok[i] > 0) continue;
          vObeme(); postavit(i); vidno[i] = 0; sost[i] = VOZDUH; vel[p] = vel[p + 1] = vel[p + 2] = 0;
        }
        let x = pos[p], y = pos[p + 1], z = pos[p + 2];

        // voda v etoy tochke
        let ux = 0, uy = 0, uz = 0;
        if (voda) {
          let fx = (x - O) * ih, fy = (y - O) * ih, fz = (z - O) * ih;
          const a = fx | 0, b = fy | 0, c = fz | 0, q = (a + M * b + MM * c) * 3;
          fx -= a; fy -= b; fz -= c;
          const ex = 1 - fx, ey = 1 - fy, ez = 1 - fz;
          const k0 = ex * ey * ez, k1 = fx * ey * ez, k2 = ex * fy * ez, k3 = fx * fy * ez;
          const k4 = ex * ey * fz, k5 = fx * ey * fz, k6 = ex * fy * fz, k7 = fx * fy * fz;
          const q2 = q + 3 * M, q4 = q + 3 * MM, q6 = q4 + 3 * M;
          ux = ugol[q] * k0 + ugol[q + 3] * k1 + ugol[q2] * k2 + ugol[q2 + 3] * k3 + ugol[q4] * k4 + ugol[q4 + 3] * k5 + ugol[q6] * k6 + ugol[q6 + 3] * k7;
          uy = ugol[q + 1] * k0 + ugol[q + 4] * k1 + ugol[q2 + 1] * k2 + ugol[q2 + 4] * k3 + ugol[q4 + 1] * k4 + ugol[q4 + 4] * k5 + ugol[q6 + 1] * k6 + ugol[q6 + 4] * k7;
          uz = ugol[q + 2] * k0 + ugol[q + 5] * k1 + ugol[q2 + 2] * k2 + ugol[q2 + 5] * k3 + ugol[q4 + 2] * k4 + ugol[q4 + 5] * k5 + ugol[q6 + 2] * k6 + ugol[q6 + 5] * k7;
        }
        const u = Math.sqrt(ux * ux + uy * uy + uz * uz), vx0 = ux, vy0 = uy, vz0 = uz;

        if (st === LEZHIT) {
          if (u > .3) {                                   // techenie sorvalo
            sost[i] = VOZDUH; vel[p] = ux; vel[p + 1] = u * (.5 + faza[i]); vel[p + 2] = uz;
          } else {
            srok[i] -= dt;
            if (srok[i] > 0) { if (vidno[i] < 1) vidno[i] = Math.min(1, vidno[i] + dt * 1.5); }
            else {
              vidno[i] -= dt * 1.25;
              if (vidno[i] <= 0) { vidno[i] = 0; sost[i] = SPIT; spyat[spN++] = i; }
            }
            continue;
          }
        }

        // melkaya turbulentnost: dva masshtaba odnoy plitki
        {
          const fx0 = x * M1 + ax1, fy0 = y * M1 + ay1, fz0 = z * M1 + az1;
          const a = fx0 | 0, b = fy0 | 0, c = fz0 | 0, fx = fx0 - a, fy = fy0 - b, fz = fz0 - c;
          let a0 = (a & PM) * 3, a1 = ((a + 1) & PM) * 3, b0 = (b & PM) * PL * 3, b1 = ((b + 1) & PM) * PL * 3, c0 = (c & PM) * PP * 3, c1 = ((c + 1) & PM) * PP * 3;
          let ex = 1 - fx, ey = 1 - fy, ez = 1 - fz;
          let k0 = ex * ey * ez, k1 = fx * ey * ez, k2 = ex * fy * ez, k3 = fx * fy * ez, k4 = ex * ey * fz, k5 = fx * ey * fz, k6 = ex * fy * fz, k7 = fx * fy * fz;
          let q0 = a0 + b0 + c0, q1 = a1 + b0 + c0, q2 = a0 + b1 + c0, q3 = a1 + b1 + c0, q4 = a0 + b0 + c1, q5 = a1 + b0 + c1, q6 = a0 + b1 + c1, q7 = a1 + b1 + c1;
          const A = .010 + .10 * bur + .24 * (u < 1.6 ? u : 1.6);
          ux += A * (plitka[q0] * k0 + plitka[q1] * k1 + plitka[q2] * k2 + plitka[q3] * k3 + plitka[q4] * k4 + plitka[q5] * k5 + plitka[q6] * k6 + plitka[q7] * k7);
          uy += A * (plitka[q0 + 1] * k0 + plitka[q1 + 1] * k1 + plitka[q2 + 1] * k2 + plitka[q3 + 1] * k3 + plitka[q4 + 1] * k4 + plitka[q5 + 1] * k5 + plitka[q6 + 1] * k6 + plitka[q7 + 1] * k7);
          uz += A * (plitka[q0 + 2] * k0 + plitka[q1 + 2] * k1 + plitka[q2 + 2] * k2 + plitka[q3 + 2] * k3 + plitka[q4 + 2] * k4 + plitka[q5 + 2] * k5 + plitka[q6 + 2] * k6 + plitka[q7 + 2] * k7);
          // vtoroy masshtab u kazhdoy snezhinki so svoim sdvigom: sosedi rashodyatsya i ne slipayutsya v kuchi
          const D = faza[i] * 4096;
          const q = (((z * M2 + ax2 + D) & PM) + ((x * M2 + ay2 + D * 7.3) & PM) * PL + ((y * M2 + az2 + D * 3.1) & PM) * PP) * 3;
          const B = A * .7;
          uz += B * plitka[q]; ux += B * plitka[q + 1]; uy += B * plitka[q + 2];
        }
        // u stekla turbulentnost idet vdol nego, inache sneg otgonyaet ot kromki
        const rr = x * x + y * y + z * z;
        if (rr > .58) {
          const k = Math.min(1, (rr - .58) / .3) * ((ux - vx0) * x + (uy - vy0) * y + (uz - vz0) * z) / rr;
          ux -= k * x; uy -= k * y; uz -= k * z;
        }
        // pokachivanie: u kazhdoy svoy ritm i svoe napravlenie
        const F = faza[i], ug = vremya * (170 + 190 * F) + F * 77777;
        const kach = .017 * SIN[ug & 1023], kach2 = .017 * SIN[(ug * .83 + F * 5000) & 1023];
        const P = pad[i];
        ux += kach + tx * P; uy += ty * P; uz += kach2 + tz * P;

        // zapazdyvanie
        const otk = otst[i] * dt, e = otk / (1 + otk);
        let vx = vel[p] + (ux - vel[p]) * e, vy = vel[p + 1] + (uy - vel[p + 1]) * e, vz = vel[p + 2] + (uz - vel[p + 2]) * e;
        const v2 = vx * vx + vy * vy + vz * vz;
        if (v2 > vMax2) { const g = V_MAX / Math.sqrt(v2); vx *= g; vy *= g; vz *= g; }
        const x0 = x, z0 = z;
        x += vx * dt; y += vy * dt; z += vz * dt;

        // steklo: skolzhenie
        let gasnet = st === UHODIT ? 3.5 : 0;
        const r2 = x * x + y * y + z * z;
        if (r2 > R_SNEG * R_SNEG) {
          const r = Math.sqrt(r2), nx = x / r, ny = y / r, nz = z / r, vn = vx * nx + vy * ny + vz * nz;
          x = nx * R_SNEG; y = ny * R_SNEG; z = nz * R_SNEG;
          if (vn > 0) { vx -= 1.3 * vn * nx; vy -= 1.3 * vn * ny; vz -= 1.3 * vn * nz; }
          gasnet = metel ? 1.3 : ny < -.05 ? .55 : 0;                    // u stekla tihonko taet, inache nakopitsya kolco
        }

        // zemlya, krysha, elki
        let H = vys(x, z) + .004;
        if (y < H) {
          const H0 = vys(x0, z0) + .004;
          if (H - y > .03 && H0 <= y + .012) {            // priletela sboku: skolzim vdol steny
            gasnet = metel ? 4 : 0;
            if (vys(x, z0) + .004 <= y) { z = z0; vz *= -.2; }
            else if (vys(x0, z) + .004 <= y) { x = x0; vx *= -.2; }
            else { x = x0; z = z0; vx *= -.2; vz *= -.2; }
            H = vys(x, z) + .004; if (y < H) y = H;
          } else {
            y = H;
            const sk2 = Math.sqrt(ux * ux + uz * uz + uy * uy);
            if (sk2 > .22 || bur > .42) { gasnet = metel ? 4 : 0; if (vy < 0) vy = -vy * .3; vy += sk2 * (.35 + .6 * F); }
            else {                                        // legla
              sost[i] = LEZHIT; srok[i] = 1 + 2 * sl(); vx = vy = vz = 0;
            }
          }
          const g2 = x * x + y * y + z * z;               // krysha i sugrob ne vytalkivayut za steklo
          if (g2 > R_SNEG * R_SNEG) { const g = Math.sqrt(Math.max(0, R_SNEG * R_SNEG - y * y) / (x * x + z * z + 1e-9)); x *= g; z *= g; }
        }
        // redkiy sluchay: okazalas vnutri doma ili elki, vytolknulo daleko. Poyavlyaetsya zanovo, bez rosscherka smaza
        if (y - pos[p + 1] > .13) { prev[p] = x; prev[p + 1] = y; prev[p + 2] = z; vidno[i] = 0; }
        pos[p] = x; pos[p + 1] = y; pos[p + 2] = z; vel[p] = vx; vel[p + 1] = vy; vel[p + 2] = vz;
        if (gasnet) {
          vidno[i] -= dt * gasnet;             // v metel prizhataya k stenke snezhinka srazu vozvrashchaetsya v obem
          if (vidno[i] <= 0) {
            vidno[i] = 0;
            if (metel) { sost[i] = ZHDET; srok[i] = 0; } else { sost[i] = SPIT; spyat[spN++] = i; }
          }
        } else if (vidno[i] < 1) vidno[i] = Math.min(1, vidno[i] + proyav);
      }
    }
    return s;
  }

  // progrev: vyzvat odin raz pri zagruzke, chtoby pervaya vstryaska ne dernulas, poka brauzer kompiliruet kod
  function progrev() {
    const s = sozdat({ N: 1200 });
    for (let i = 0; i < 40; i++) { if (i % 8 === 0) { s.tolchok(i & 8 ? 4 : -4, 1, 0); s.vrash(0, .2, 0); } s.shag(1 / 60); }
  }

  G.SNEG = { sozdat, progrev };
})(typeof globalThis !== 'undefined' ? globalThis : window);
