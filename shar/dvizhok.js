// Снежный шар: рисование мира из mir.sir (WebGL2, без библиотек и картинок).
// const s = SHAR.sozdat(canvas, буфер mir.sir, { N, volokon, sglazh })  →  s.vid({...}), s.kadr(sost), s.chistovik(sost, подкадров)
globalThis.SHAR = (() => {
  'use strict';
  const OBSH = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
const float PI = 3.14159265;
float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
uniform sampler3D tShum;
float shum(vec3 p) { vec3 i = floor(p), f = p - i; return textureLod(tShum, (i + f * f * (3. - 2. * f) + .5) / 64., 0.).r; }
float fbm(vec3 p) { return shum(p) * .5 + shum(p * 2.03 + 7.1) * .28 + shum(p * 4.1 + 3.3) * .22; }
vec2 ekv(vec3 d) { return vec2(atan(d.x, -d.z) / (2. * PI) + .5, asin(clamp(d.y, -1., 1.)) / PI + .5); }
`;
  const SVET = `uniform sampler3D tOb, tOg; uniform float uMas[5]; uniform vec3 uS[5];
vec3 svetV(vec3 p) { vec3 q = p * .5 + .5; vec4 a = textureLod(tOb, q, 0.); float g = textureLod(tOg, q, 0.).r;
  return a.x * a.x * uMas[0] * uS[0] + a.y * a.y * uMas[1] * uS[1] + a.z * a.z * uMas[2] * uS[2] + a.w * a.w * uMas[3] * uS[3] + g * g * uMas[4] * uS[4]; }
`;
  // ---------- предметы внутри шара ----------
  const MIR_V = OBSH + SVET + `layout(location=0) in vec3 aP; layout(location=1) in vec2 aM; layout(location=2) in vec3 aN; layout(location=3) in vec4 aL; layout(location=4) in float aG;
uniform mat4 uVP, uM; uniform vec3 uCam, uC; uniform float uTum; out vec3 vO, vW, vN; out vec4 vL, vD; out float vG; flat out int vM; flat out float vA;
vec4 dymka(vec3 p) { vec3 s0 = (uCam - uC) * mat3(uM), d = normalize(p - s0); float bb = dot(s0, d), t0 = max(0., -bb - sqrt(max(0., bb * bb - dot(s0, s0) + 1.))), dl = max(0., length(p - s0) - t0); vec3 s = vec3(0); for (float i = 0.; i < 5.; i++) s += svetV(s0 + d * (t0 + dl * (i + .5) / 5.)); return vec4(s * .2 * dl * uTum, exp(-dl * uTum * .55)); }
void main() { vO = aP; vD = dymka(aP); vec4 w = uM * vec4(aP, 1.); vW = w.xyz; vN = aN; vL = aL * aL * vec4(uMas[0], uMas[1], uMas[2], uMas[3]); vG = aG * aG * uMas[4]; vM = int(aM.x + .5); vA = aM.y; gl_Position = uVP * w; }`;
  const MIR_F = OBSH + SVET + `in vec3 vO, vW, vN; in vec4 vL, vD; in float vG; flat in int vM; flat in float vA; out vec4 o;
uniform mat4 uM; uniform vec3 uCam, uC; uniform sampler2D tVyv, tVit, tPr, tEnv; uniform float uT, uGor, uFon;
uniform vec3 uStena, uOtd, uMar0, uMar1, uDver, uVyv, uBukvy, uAkc;
vec3 env(vec3 w, float l) { return textureLod(tEnv, ekv(w), l).rgb; }
float kol(float x) { return abs(fract(x) - .5) * 2.; }
void main() {
  mat3 R = mat3(uM); vec3 n = normalize(vN), v = normalize((uCam - vW) * R), p = vO; float nv = clamp(dot(n, v), 0., 1.);
  vec4 L = vL; float G = vG; vec3 a = vec3(.5), e = vec3(0); float gl = 0., bl = 5., met = 0.;
  if (vM == 0) { // снег
    float m = shum(p * 170.) - .5, k = shum(p * 62.) - .5, s = shum(p * 410.) - .5; a = vec3(.90, .925, .955) * (1. + .10 * m + .07 * k + .09 * s);
    if (vA > 1.5) a *= mix(vec3(.60, .70, .84), vec3(1), smoothstep(-.62, -.47, p.y));
    vec3 c = floor(p * 520.); float r = h13(c); if (r > .972) { vec3 d = normalize(vec3(h13(c + 7.), h13(c + 19.), h13(c + 31.)) - .5); float b = pow(abs(dot(d, normalize(v + vec3(-.4, .7, .3)))), 26.); e += (L.x * uS[0] + L.y * uS[1] + L.z * uS[2] + G * uS[4]) * b * 7. * smoothstep(.45, .1, length(fract(p * 520.) - .5)); }
    L *= 1. + .16 * m; e += a * vec3(.10, .16, .30) * L.x * .35;
  } else if (vM == 1) { // доски
    float g = abs(n.z) > .5 ? p.x : p.z, f = fbm(vec3(g * 5., p.y * 210., vA)), z = shum(vec3(g * 22., p.y * 640., vA * 3.)); a = uStena * (.80 + .34 * h11(vA + 3.)) * (.80 + .30 * f + .16 * z);
    float ins = smoothstep(-.405, -.46, p.y + .05 * (fbm(p * 21.) - .5)) + .30 * smoothstep(.66, .84, fbm(p * vec3(30., 44., 30.))) * smoothstep(.45, .8, shum(p * 6.)); a = mix(a, vec3(.72, .78, .86), clamp(ins, 0., .8)); gl = .30; bl = 4.5;
  } else if (vM == 2) { a = uOtd * (.90 + .14 * fbm(p * vec3(60., 60., 60.))); a = mix(a, vec3(.85, .9, .95), .5 * smoothstep(.66, .82, fbm(p * 44.))); gl = .35; bl = 4.; }
  else if (vM == 3) { a = vec3(.055, .05, .055); }
  else if (vM == 4) { a = uDver * (.88 + .2 * fbm(vec3(p.x * 190., p.y * 9., 3.))); gl = .55; bl = 3.; }
  else if (vM == 5) { a = vA < 40. ? vec3(.30, .27, .25) : mix(vec3(.30, .085, .05), vec3(.46, .17, .10), h11(vA)) * (.75 + .5 * shum(p * 260.)); a = mix(a, vec3(.8, .86, .92), .55 * smoothstep(.55, .75, fbm(p * 60.))); }
  else if (vM == 6) { a = vec3(.022, .024, .028); gl = 1.; bl = 3.2; }
  else if (vM == 7) { a = vA < 50. ? vec3(.02, .045, .02) : vec3(.12, .07, .04) * (.6 + .8 * shum(p * vec3(300., 60., 300.))); }
  else if (vM == 8) { a = vec3(.30, .29, .29) * (.65 + .7 * fbm(p * 90.)); a = mix(a, vec3(.86, .9, .95), smoothstep(.42, .68, fbm(p * 38.) + .25 * max(0., n.y) - .1)); }
  else if (vM == 9) { // навес
    float x = (p.x + .425) / .79 * 16., s = fract(x * .5), q = fwidth(x) * .5 + .01; s = smoothstep(.5 - q, .5 + q, abs(s - .5) * 2.); a = mix(uMar0, uMar1, s); a *= .92 + .10 * kol(p.x * 420.) * kol((p.y + p.z) * 420.); if (vA > .5) { a *= .8; e += a * L.y * uS[1] * .35; } else e += a * vec3(1., .62, .3) * uS[1] * .012;
  } else if (vM == 10 || vM == 24) { // вывеска спереди и маленькая сзади
    a = uVyv * (.8 + .3 * fbm(vec3(p.x * 9., p.y * 180., 1.))); gl = .5; bl = 3.; bool zad = vM == 24;
    if (zad ? n.z < -.5 : n.z > .5) { vec2 u = zad ? vec2((-.03 - p.x) / .40 + .5, (p.y + .10) / .08) : vec2((p.x + .40) / .74, (p.y + .1145) / .125);
      vec4 b = zad ? vec4(texture(tPr, vec2(u.x, .8 + u.y * .2)).r) : texture(tVyv, u), w = zad ? b * .2 : textureLod(tVyv, u, 4.2); float g = zad ? 1. : uGor;
      vec3 c = uBukvy; e += c * b.r * 1.75 * g + c * (w.r * .16 + (zad ? 0. : textureLod(tVyv, u, 5.8).r * .20)) * g; a *= 1. - .7 * b.r; }
  } else if (vM == 11) { float k = vA > 250. ? uFon : uGor; e = vec3(1., .70, .38) * (vA > 250. ? 6.5 + 5. * (1. - abs(n.y)) * nv : 7.) * k; a = vec3(.3); }
  else if (vM == 12) { // светящиеся стёкла: за витриной комната со сдвигом глубины
    vec3 r = -v; float s = uS[1].r; bool fr = vA < 1.5; vec2 u; float gb = vA < .5 ? .085 : .05; vec3 q = p + r * (gb / max(.15, abs(dot(r, n))));
    if (vA < .5) { u = vec2((q.x + .15) / .56 + .5, (q.y + .425) / .28); e = texture(tVit, clamp(u, .003, .997)).rgb; vec3 q2 = p + r * .02; e *= .88 + .24 * smoothstep(.0, .5, u.y); }
    else if (vA < 1.5) { u = vec2((p.x - .19) / .12, (p.y + .325) / .14); vec3 d = texture(tPr, vec2(mix(0., .375, clamp((q.x - .18) / .14, 0., 1.)), 1. - mix(.705, .25, clamp((q.y + .335) / .16, 0., 1.)))).rgb; e = d; }
    else { float w = abs(n.z) > .5 ? p.x : p.z, sh = .5 + .5 * sin(w * 260. + 2. * sin(p.y * 30.)); e = mix(vec3(1., .58, .22), vec3(1., .74, .40), sh) * (.55 + .5 * smoothstep(-.33, -.2, p.y)); }
    e *= s * .86; vec2 kr = vA < .5 ? vec2(min(p.x + .40, .10 - p.x), min(p.y + .42, -.17 - p.y)) : vec2(1); float mz = smoothstep(.055, .0, min(kr.x, kr.y) + .5 * min(max(kr.x, kr.y), .06) - .028 + .05 * (fbm(p * 34.) - .5)); mz *= .55 + .45 * shum(p * 300.);
    if (vA < .5) e = mix(e, vec3(.75, .84, 1.) * (dot(L.xy, vec2(.6, 0.)) * uS[0] * 1.2 + e * .55), .75 * mz); a = vec3(.01); gl = 1.; bl = 1.5;
  } else if (vM == 13) { a = vec3(1., .31, .045) * (.85 + .2 * kol(p.z * 160.)); gl = .3; }
  else if (vM == 14) { a = vec3(1., .26, .042) * (.70 + .38 * kol((p.x + p.y) * 150.) * kol((p.x - p.y + p.z) * 150.) + .1 * shum(p * 500.)); }
  else if (vM == 15) { a = vA > .5 ? vec3(.030, .031, .036) * (.8 + .5 * shum(p * 400.)) : vec3(.012); gl = vA > .5 ? .2 : .6; bl = 3.5; }
  else if (vM == 16) { float f = .72 + .28 * sin(uT * 2.1 + vA * 2.4) * sin(uT * .7 + vA); e = mix(vec3(1., .60, .24), vec3(1., .34, .10), step(.5, fract(vA * .5))) * 7. * f * uS[4].r * .4; a = vec3(.3); }
  else if (vM == 17) { a = vA < 50. ? vec3(1., .25, .042) : vA < 150. ? vec3(.035, .10, .12) : vec3(.80, .72, .60); vec3 q = fract(p * 95.) - .5; if (vA > 50. && vA < 150.) a = mix(a, vec3(.8, .65, .4), smoothstep(.24, .18, length(q))); gl = .5; bl = 3.; }
  else if (vM == 18) { a = vA < 50. ? vec3(.93, .90, .84) : vA < 150. ? vec3(.86, .62, .28) : vec3(1., .25, .04); gl = .7; bl = 2.5; }
  else if (vM == 19) { a = vec3(.62, .76, .92); gl = 2.; bl = 1.; e += (L.x * uS[0] + G * uS[4] * .5) * .35; }
  else if (vM == 20) { a = vec3(.80, .50, .19) * .55; gl = 1.; bl = 2.8; met = 1.; }
  else if (vM == 21) { vec2 q = (p.xy - vec2(-.03, .155)) / .065; float z = texture(tPr, vec2(.5 + (q.x * .5 + .5) * .5, 1. - (.25 + (.5 - q.y * .5) * .5) * 1.)).r; float r = length(q); e = mix(vec3(1., .80, .52) * (1.55 - .55 * r * r), uStena * .10 + .004, z) * uGor * 1.5; a = vec3(.1); }
  else if (vM == 22) { e = vec3(1., .66, .24) * (3.2 + 1.6 * dot(n, normalize(vec3(-.3, .8, .6)))) * uS[4].r * .42; a = vec3(.6, .4, .1); }
  vec3 c = a * (L.x * uS[0] + L.y * uS[1] + L.z * uS[2] + L.w * uS[3] + G * uS[4]) + e;
  if (gl > 0.) { float f = met > .5 ? 1. : .04 + .5 * pow(1. - nv, 5.); vec3 r = R * reflect(-v, n); vec3 b = env(r, bl) * clamp(L.x * 2.6, 0., 1.) + svetV(p + (reflect(-v, n)) * .13) * 1.4; c += b * f * gl * (met > .5 ? vec3(1., .70, .34) : vec3(1)); }
  c = c * vD.a + vD.rgb; o = vec4(c, 1.);
}`;
  // ---------- хвоя: каждая иголка отдельной полоской ----------
  const EL_V = OBSH + SVET + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; uniform mat4 uVP, uM; uniform vec3 uCam; uniform float uTol; out vec3 vC, vS; out float vT; flat out float vB;
void main() { vec3 q = aA.xyz + aB.xyz * aQ.y; vec3 w = (uM * vec4(q, 1.)).xyz, d = mat3(uM) * aB.xyz, s = normalize(cross(d, uCam - w)); w += s * aQ.x * uTol * mix(1., .45, aQ.y);
  float r = fract(aA.w), b = floor(aA.w) / 100.; vec3 L = svetV(aA.xyz + aB.xyz * 1.25 + vec3(0, .012, 0)); vC = L * mix(b * .22, 1., aQ.y * aQ.y * .6 + aQ.y * .4) * (.72 + .56 * r) * (1. + .35 * normalize(aB.xyz + vec3(0, .001, 0)).y); vT = aQ.y; vB = aB.w; vS = vec3(r); gl_Position = uVP * vec4(w, 1.); }`;
  const EL_F = OBSH + `in vec3 vC, vS; in float vT; flat in float vB; out vec4 o; void main() { vec3 z = mix(vec3(.020, .062, .034), vec3(.050, .105, .050), vS.x); float s = smoothstep(vB - .22, vB + .12, vT); o = vec4(vC * mix(z * 1.7, vec3(.93, .95, .98), s), 1.); }`;
  // ---------- снежинки ----------
  const SN_V = OBSH + SVET + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; uniform mat4 uVP, uM; uniform vec2 uRaz; uniform float uPx, uF, uShl, uAp, uFok, uT, uSn, uYar; out vec2 vQ; out vec4 vC; out float vK;
void main() { vec3 q = mix(aB.xyz, aA.xyz, uF); vec4 c = uVP * uM * vec4(q, 1.); float z = c.w, rp = aA.w * uSn * uPx / z, co = uAp * abs(1. / z - 1. / uFok) * uPx, R = sqrt(rp * rp + co * co) + .6;
  vec4 c2 = uVP * uM * vec4(q - (aA.xyz - aB.xyz) * uShl, 1.); vec2 d = (c.xy / z - c2.xy / c2.w) * uRaz * .5; float l = length(d); vec2 t = l > .01 ? d / l : vec2(1, 0), s = vec2(-t.y, t.x);
  float D = l * .5; vec2 px = t * aQ.x * (R + D) + s * aQ.y * R; c.xy += (px - t * D) / uRaz * 2. * z; gl_Position = c; vQ = vec2(aQ.x * (R + D), aQ.y * R) / R; vK = D / R;
  float f = fract(aA.w * 91.7 + float(gl_InstanceID) * .618), g = .62 + 1.5 * pow(abs(sin(uT * (1.2 + 2.6 * f) + f * 40.)), 14.); float al = aB.w * clamp(rp * rp / (R * R) * 1.25, 0., 1.) / (1. + D / R * .9);
  vec2 zv = smoothstep(vec2(.47, .17), vec2(.36, .06), abs(q.xy - vec2(-.03, -.05))); al *= 1. - .74 * zv.x * zv.y * smoothstep(.06, .16, q.z); // перед вывеской снега меньше: название должно читаться
  vC = vec4(svetV(q) * 1.55 * g * uYar, al); }`;
  const SN_F = OBSH + `in vec2 vQ; in vec4 vC; in float vK; out vec4 o; void main() { float x = max(0., abs(vQ.x) - vK), d = length(vec2(x, vQ.y)); float a = vC.a * smoothstep(1., .45, d); o = vec4(vC.rgb * a, a); }`;
  // ---------- огоньки и ореолы ----------
  const OG_V = OBSH + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; uniform mat4 uVP, uM; uniform vec2 uRaz; uniform float uPx, uT; uniform vec2 uSil; out vec2 vQ; out vec3 vC; out float vR;
void main() { vec4 c = uVP * uM * vec4(aA.xyz, 1.); float z = c.w, R = aA.w * uPx / z; c.z -= .012 * c.w; c.xy += aQ * R / uRaz * 2. * z; gl_Position = c; vQ = aQ; vR = aB.w; float f = float(gl_InstanceID), k = aB.w > 0. ? uSil.x * (.70 + .30 * sin(uT * 1.9 + f * 2.4) * sin(uT * .83 + f * 1.1)) : uSil.y; vC = aB.xyz * k; }`;
  const OG_F = OBSH + `in vec2 vQ; in vec3 vC; in float vR; out vec4 o; void main() { float d = length(vQ); if (d > 1.) discard; float g = pow(1. - d, 3.) * .16, y = vR > 0. ? smoothstep(vR, vR * .55, d) : 0.; o = vec4(vC * (g + y * 3.4), y); }`;
  // ---------- окружение: комната с ёлкой, огни не в фокусе ----------
  const ENV_F = OBSH + `in vec2 vU; out vec4 o; uniform float uPl; uniform vec3 uFonC;
vec3 disk(vec3 d, vec3 l, float r, vec3 c) { float a = acos(clamp(dot(d, l), -1., 1.)); return c * smoothstep(r, r * .84, a) * (.66 + .46 * smoothstep(r * .35, r * .90, a)); }
vec3 nap(float az, float el) { az = radians(az); el = radians(el); return vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); }
vec3 cvet(float h) { return h < .52 ? vec3(1., .60, .20) : h < .76 ? vec3(1., .37, .085) : h < .90 ? vec3(1., .80, .52) : h < .965 ? vec3(1., .12, .05) : vec3(.30, .55, 1.); }
void main() {
  vec3 d; if (uPl > .5) { vec2 q = (vU * 2. - 1.) * vec2(.80, .56); d = normalize(vec3(q, -1.)); } else { float az = (vU.x - .5) * 2. * PI, el = (vU.y - .5) * PI; d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); }
  float az = degrees(atan(d.x, -d.z)), el = degrees(asin(d.y)); vec3 c = mix(vec3(.030, .017, .011), uFonC, smoothstep(-3., 13., el)); c += vec3(.060, .026, .010) * exp(-pow((el - 1.) / 9., 2.)) * (.6 + .6 * shum(vec3(az * .06, 1., 2.)));
  if (el < 0.) c = mix(c, vec3(.012, .008, .006), smoothstep(0., -9., el));
  float w = 9.2 * clamp((15.5 - el) / 20., 0., 1.), ta = 7.6; c = mix(c, vec3(.0045, .0125, .009), .92 * smoothstep(w + 1.6, w - 1.2, abs(az - ta)) * step(-5., el)); c += disk(d, nap(ta, 15.6), radians(.95), vec3(1., .72, .34) * 2.4);
  for (float i = 0.; i < 104.; i++) { float t = pow((i + h11(i + .5)) / 104., 1.45), e = mix(-3.5, 14.2, t), ww = 8.4 * (1. - t) + .2, a = ta + (h11(i * 1.7 + 9.) * 2. - 1.) * ww; c += disk(d, nap(a, e), radians(mix(.36, .74, h11(i + 40.))), cvet(h11(i * 3.1 + 2.)) * (.22 + 1.30 * pow(h11(i + 77.), 2.2))); }
  for (float i = 0.; i < 22.; i++) { float a = -21. + 17. * h11(i + 200.), e = -1. + 15. * pow(h11(i + 230.), 1.7); c += disk(d, nap(a, e), radians(mix(.55, 1.30, h11(i + 260.))), cvet(h11(i * 2.3 + 290.)) * (.10 + .40 * pow(h11(i + 310.), 2.))); }
  if (uPl < .5) {
    for (float i = 0.; i < 60.; i++) { float a = 40. + 280. * h11(i + 400.), e = -2. + 40. * pow(h11(i + 430.), 1.4); c += disk(d, nap(a, e), radians(mix(.8, 2.2, h11(i + 460.))), cvet(h11(i * 2.3 + 490.)) * (.4 + 2.2 * pow(h11(i + 510.), 2.))); }
    vec3 K = normalize(vec3(-.74, .74, .16)), X = normalize(cross(vec3(0, 1, 0), K)), Y = cross(K, X); float z = dot(d, K); vec2 q = vec2(dot(d, X), dot(d, Y)) / max(z, .001); // большое окно слева сверху
    if (z > 0.) { vec2 b = vec2(.40, .56), g = smoothstep(b + .025, b - .025, abs(q)); float r = smoothstep(.012, .030, abs(q.x)) * smoothstep(.012, .030, min(abs(q.y - .18), abs(q.y + .19))); c += vec3(.60, .78, 1.) * 7.5 * g.x * g.y * r * (.75 + .5 * smoothstep(-.6, .6, q.y)); }
    K = normalize(vec3(.88, .30, .30)); X = normalize(cross(vec3(0, 1, 0), K)); Y = cross(K, X); z = dot(d, K); q = vec2(dot(d, X), dot(d, Y)) / max(z, .001); if (z > 0.) c += vec3(1., .56, .25) * 2.6 * smoothstep(.17, .06, abs(q.x)) * smoothstep(.75, .4, abs(q.y)); // тёплая лампа справа
  }
  o = vec4(c, 1.);
}`;
  // ---------- стекло, подставка, стол ----------
  const KOMP_F = OBSH + SVET + `in vec2 vU; out vec4 o; uniform vec3 uCam, uX, uY, uZ, uC; uniform vec2 uSd; uniform mat4 uVP; uniform mat3 uR; uniform vec2 uJi; uniform float uBlk, uStol, uN, uTum, uPi, uZer, uT, uShag; uniform sampler2D tRt, tEnv, tFon, tTab; uniform vec3 uTep;
vec3 env(vec3 w, float l) { return textureLod(tEnv, ekv(w), l).rgb; }
vec3 fon(vec3 d) { vec2 q = d.xy / max(.02, -d.z) / vec2(.80, .56) * .5 + .5; return d.z < 0. && all(lessThan(abs(q - .5), vec2(.5))) ? textureLod(tFon, q, 0.).rgb : env(d, 0.); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float sk(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 dO(vec3 p) { // подставка: 1 дерево, 2 латунь, 3 табличка
  float r = length(p.xz); vec2 q = vec2(r, p.y); float w = smin(sk(q - vec2(0, -.888), vec2(.972, .148), .035), sk(q - vec2(0, -.70), vec2(.905, .085), .035), .085); w = smin(w, sk(q - vec2(0, -1.086), vec2(1.035, .034), .016), .012);
  float b = min(length(q - vec2(.873, -.590)) - .020, sk(q - vec2(.60, -.618), vec2(.300, .011), .006)); b = min(b, length(q - vec2(.976, -1.043)) - .010);
  float t = max(abs(p.y + .886) - .090, .89 - p.z); if (t < .03) { t = sk(vec2(atan(p.x, p.z) * .972, p.y + .886), vec2(.375, .088), .022); t = length(max(vec2(t + .004, abs(r - .972) - .006), 0.)) - .004; }
  vec2 o = vec2(w, 1.); if (b < o.x) o = vec2(b, 2.); if (t < o.x) o = vec2(t, 3.); return o; }
bool osnova(vec3 ro, vec3 rd, out float t, out float m) { // ro, rd в системе шара
  t = 0.; m = 0.; vec2 a = rd.xz; float A = dot(a, a), B = dot(ro.xz, a), D = B * B - A * (dot(ro.xz, ro.xz) - 1.12); if (D < 0.) return false; float s = sqrt(D), t0 = (-B - s) / A, t1 = (-B + s) / A, y0 = (-.555 - ro.y) / rd.y, y1 = (-1.122 - ro.y) / rd.y; if (y0 > y1) { float z = y0; y0 = y1; y1 = z; } t0 = max(max(t0, y0), 0.); t1 = min(t1, y1); if (t0 > t1) return false;
  t = t0; for (int i = 0; i < 44; i++) { vec2 d = dO(ro + rd * t); if (d.x < .0006) { m = d.y; t += dO(ro + rd * (t + d.x)).x + d.x; return true; } t += d.x * .92; if (t > t1) break; } return false; }
vec3 stenka(vec3 rw, float l) { return env(rw, l); }
vec3 cvetO(vec3 p, vec3 rd, float m) { // p, rd в системе шара
  vec2 e = vec2(.0012, -.0012); vec3 n = normalize(e.xyy * dO(p + e.xyy).x + e.yyx * dO(p + e.yyx).x + e.yxy * dO(p + e.yxy).x + e.xxx * dO(p + e.xxx).x); float r = length(p.xz), a = atan(p.x, p.z); vec3 al = vec3(.03), F0 = vec3(.045); float ru = 1.4;
  if (m < 1.5) { float g = fbm(vec3(a * 2.4, p.y * 34., r * 9.) + 1.5 * shum(vec3(a * 5., p.y * 7., 1.))), z = shum(vec3(a * 16., p.y * 110., r * 40.)); al = mix(vec3(.022, .0088, .0044), vec3(.125, .047, .019), g) * (.74 + .46 * z); }
  else { al = vec3(.05, .03, .01); F0 = vec3(.93, .62, .27); ru = 2.6; if (m > 2.5) { vec2 u = vec2(a * .972 / .75 + .5, (p.y + .886) / .176 + .5); float h = 1. / 900.; float c0 = textureLod(tTab, u, 0.).r, cx = textureLod(tTab, u + vec2(h, 0.), 0.).r - textureLod(tTab, u - vec2(h, 0.), 0.).r, cy = textureLod(tTab, u + vec2(0., h * 4.3), 0.).r - textureLod(tTab, u - vec2(0., h * 4.3), 0.).r;
      vec3 tx = vec3(cos(a), 0., -sin(a)); n = normalize(n + tx * cx * .55 + vec3(0, 1, 0) * cy * .55); n = normalize(n + vec3(0, 1, 0) * (shum(vec3(a * 6., p.y * 900., 2.)) - .5) * .10); F0 = mix(F0, vec3(.05, .028, .012), c0); al = mix(vec3(2.1, 1.32, .50), vec3(.02, .012, .006), c0); ru = 3.6; } }
  vec3 nw = uR * n, rw = uR * rd, v = -rw; float nv = max(0., dot(nw, v)); vec3 F = F0 + (1. - F0) * pow(1. - nv, 5.) * (m < 1.5 ? .8 : .5), re = reflect(rw, nw); vec3 sp = env(re, ru); if (re.y < 0.) sp = mix(sp, vec3(.012, .007, .005), smoothstep(0., -.25, re.y));
  float ao = smoothstep(-1.13, -.98, p.y) * .75 + .25; ao *= 1. - .45 * exp(-abs(p.y + .628) * 26.) * step(m, 1.5); vec3 di = env(nw, 6.5) * 1.1;
  float up = smoothstep(-.80, -.55, p.y) * max(0., .25 + n.y); vec3 gr = uTep * up * .55; // отсвет от снега внутри
  return al * (di * ao + gr) * 1.6 + sp * F * ao + F0 * gr * (m > 1.5 ? .35 : .05); }
vec3 globus(vec3 ro, vec3 rd, float t, float gru) {
  vec3 P = ro + rd * t - uC, N = P; float c = clamp(-dot(rd, N), 0., 1.), F = .035 + .965 * pow(1. - c, 5.); F = min(1., F * 1.25);
  vec3 T = refract(rd, N, 1. / uN), f = -uZ; vec4 s = vec4(0); float di = .0035;
  if (gru > 0.) { float q = dot(P, f) / max(.05, -dot(T, f)); vec4 h = uVP * vec4(uC + P + T * q, 1.); s = textureLod(tRt, h.xy / h.w * .5 + .5, gru); }
  else for (int k = 0; k < 3; k++) { vec3 Tk = refract(rd, N, 1. / (uN + di * float(k - 1))); float q = dot(P, f) / max(.05, -dot(Tk, f)); vec4 h = uVP * vec4(uC + P + Tk * q, 1.); vec4 x = textureLod(tRt, h.xy / h.w * .5 + .5, gru); s[k] = x[k]; s.a += x.a / 3.; }
  float L = -2. * dot(P, T); vec3 P2 = P + T * L, T2 = refract(T, -P2, uN); if (dot(T2, T2) < .5) T2 = reflect(T, -P2);
  vec3 bg = env(T2, 2.2) * .72; vec3 oP = P * uR, oT = T * uR; float s0 = dot(P, f) / max(.05, -dot(T, f)), l = mix(L, min(L, s0 * .9), s.a), kk = h13(vec3(gl_FragCoord.xy, uT * 7.)); vec3 tu = vec3(0); float sh = gru > 0. ? 2. : uShag; if (s.a < .995) for (float i = 0.; i < sh; i++) tu += svetV((oP + oT * l * (i + kk) / sh) * .985); tu *= l / sh * uTum;
  vec3 col = s.rgb + (1. - s.a) * (bg + tu); col *= mix(vec3(.80, .90, .95), vec3(1), smoothstep(0., .5, c)); // толща стекла у края
  vec3 R = reflect(rd, N); vec3 ot = env(R, 0.); if (R.y < 0.) ot = mix(ot, uTep * .02 + vec3(.010, .006, .004), smoothstep(0., -.2, R.y)); ot *= uBlk; col = col * (1. - F * uBlk) + ot * F;
  vec3 R2 = reflect(T, -P2), P3 = P2 + R2 * (-2. * dot(P2, R2)), T3 = refract(R2, -P3, uN); if (dot(T3, T3) > .5) col += env(T3, 1.) * .006 * (1. - F); // второй блик от задней стенки
  return col; }
void main() {
  vec2 q = vU * 2. - 1. - uSd, qj = q + uJi; vec3 rs = normalize(uZ + uX * q.x + uY * q.y), rd = normalize(uZ + uX * qj.x + uY * qj.y), ro = uCam; vec3 col = fon(rd); float tS = (uStol - ro.y) / rd.y;
  if (rd.y < 0.) { // стол
    vec3 p = ro + rd * tS; float da = length(p.xz), g = fbm(vec3(p.x * 1.1, 2., p.z * 11.) + .9 * shum(vec3(p.x * .8, 5., p.z * 3.))), z = shum(vec3(p.x * 7., 9., p.z * 95.)); vec3 al = mix(vec3(.030, .0135, .0075), vec3(.105, .048, .024), g) * (.82 + .30 * z); float pl = abs(fract(p.z * .42 + .23) - .5); al *= .35 + .65 * smoothstep(.0, .006, pl);
    vec2 c = p.xz - uC.xz; float d = length(c) - 1.035, h = uC.y, ao = 1. - .88 * exp(-max(d, 0.) / (.075 + h * .5)) / (1. + h * 6.) - .30 * exp(-max(d, 0.) / .45); if (d < 0.) ao *= .1; vec2 sh = c - vec2(.80, -.66) * (1. + h); float te = smoothstep(1.35, .55, length(sh)); vec3 key = vec3(.50, .68, 1.) * .55 * (1. - .82 * te) + vec3(.7, .85, 1.) * 1.7 * exp(-dot(sh, sh) * 5.5);
    vec3 li = key + uTep * .85 / (1. + 1.3 * da * da) + vec3(.05, .03, .02); float fr = .035 + .965 * pow(1. - abs(rd.y), 5.); vec3 n = vec3(0, 1, 0); float k1 = h13(vec3(gl_FragCoord.xy, uT * 3. + 1.)), k2 = h13(vec3(gl_FragCoord.yx, uT * 5. + 2.)); n = normalize(n + (vec3(k1, 0, k2) - vec3(.5, 0, .5)) * vec3(.012, 0, .030) * uZer + vec3(0, 0, (g - .5) * .003));
    vec3 re = reflect(rd, n), r = uZer < .9 ? env(re, 2.2) : fon(re), oo = (p - uC) * uR, od = re * uR; float t, m; if (osnova(oo, od, t, m)) r = cvetO(oo + od * t, od, m) * .9; else { vec3 w = p - uC; float b = dot(w, re), D = b * b - dot(w, w) + 1.; if (D > 0.) r = globus(p, re, -b - sqrt(D), 2.5); }
    vec3 st = al * li * ao + r * fr * .62 * (d < 0. ? 0. : 1.); col = mix(st, col, smoothstep(5., 17., tS * .7 + da * .5 - 3.)); }
  vec3 w = ro - uC; float b = dot(w, rs), D = b * b - dot(w, w) + 1., pr = length(w + rs * -b), kra = smoothstep(1. + uPi * -b * .8, 1. - uPi * -b * .8, pr); vec3 oo = w * uR, od = rd * uR; float t, m, st = 0.; bool e = osnova(oo, od, t, m); float tg = D > 0. ? -b - sqrt(D) : 1e9;
  if (D > 0. && (!e || tg < t)) { col = mix(col, globus(ro, rs, tg, 0.), kra); st = kra; } else if (e) col = cvetO(oo + od * t, od, m);
  o = vec4(col, st); }`;
  // накопление кадров: стол и подставка сглаживаются временем, стекло (альфа 1) всегда свежее
  const NAKOP_F = OBSH + `in vec2 vU; out vec4 o; uniform sampler2D t0, tB; uniform float uK, uKl;
vec3 tm(vec3 c) { return c / (1. + max(c.r, max(c.g, c.b))); } vec3 ut(vec3 c) { return c / max(1e-3, 1. - max(c.r, max(c.g, c.b))); }
void main() { ivec2 q = ivec2(gl_FragCoord.xy), m = textureSize(t0, 0) - 1; vec4 c = texelFetch(t0, q, 0); if (uK > .99) { o = c; return; } vec3 a = tm(c.rgb), mn = a, mx = a; float w = c.a;
  for (int i = 0; i < 9; i++) { if (i == 4) continue; vec4 s = texelFetch(t0, clamp(q + ivec2(i % 3, i / 3) - 1, ivec2(0), m), 0); vec3 v = tm(s.rgb); mn = min(mn, v); mx = max(mx, v); w = min(w, s.a); }
  vec3 h = tm(texelFetch(tB, q, 0).rgb); h = mix(h, clamp(h, mn, mx), uKl); o = vec4(ut(mix(h, a, max(uK, w))), c.a); }`;
  const POLN_V = `#version 300 es
out vec2 vU; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vU = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
  const VNIZ_F = OBSH + `in vec2 vU; out vec4 o; uniform sampler2D t0; uniform vec2 uH; void main() { vec3 s = texture(t0, vU).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; s += texture(t0, vU + d * uH).rgb * 2. + texture(t0, vU + d.x * vec2(d.y > 0. ? 2. : 0., d.y > 0. ? 0. : 2.) * uH).rgb; } o = vec4(min(s / 16., vec3(30.)), 1.); }`;
  const VVERH_F = OBSH + `in vec2 vU; out vec4 o; uniform sampler2D t0; uniform vec2 uH; void main() { vec3 s = vec3(0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += texture(t0, vU + vec2(x, y) * uH).rgb * float((2 - abs(x)) * (2 - abs(y))); o = vec4(s / 16., 1.); }`;
  const ITOG_F = OBSH + `in vec2 vU; out vec4 o; uniform sampler2D t0, tB, tN; uniform vec2 uRaz; uniform float uT, uEk, uZe, uBl, uNad;
vec3 krivaya(vec3 x) { vec3 a = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); float p = max(x.r, max(x.g, x.b)); vec3 n = x; if (p > .72) { float d = .28, q = 1. - d * d / (p + d - .72); n = mix(x * q / p, vec3(q), 1. - 1. / (.12 * (p - q) + 1.)); } n = clamp(n, 0., 1.); return mix(n, a, .55); }
void main() { vec3 c = texture(t0, vU).rgb; vec3 b = texture(tB, vU).rgb; c = c * (1. - uBl * .5) + b * uBl; vec2 q = vU - vec2(.5, .53); c *= 1. - .62 * smoothstep(.10, .62, dot(q * vec2(.95, .80), q * vec2(.95, .80)) * 1.7); c = krivaya(c * uEk); c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .16);
  float z = h13(vec3(gl_FragCoord.xy, floor(uT * 30.) + 3.)) + h13(vec3(gl_FragCoord.yx, floor(uT * 30.) + 8.)) - 1.; c += z * uZe * (1. - .5 * c); if (uNad > 0.) { vec4 n = texture(tN, vec2(vU.x, vU.y)); c = c * (1. - n.a) + n.rgb; } o = vec4(c, 1.); }`;

  // ---------- матрицы ----------
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3]; return r; };
  // поворот шара: вокруг оси, потом наклоны; плюс сдвиг
  const model = (ry, rx, rz, c) => { const a = Math.cos(ry), b = Math.sin(ry), d = Math.cos(rx), e = Math.sin(rx), f = Math.cos(rz), g = Math.sin(rz); const Y = [[a, 0, -b], [0, 1, 0], [b, 0, a]]; // столбцы
    const X = v => [v[0], d * v[1] - e * v[2], e * v[1] + d * v[2]], Z = v => [f * v[0] - g * v[1], g * v[0] + f * v[1], v[2]]; const k = Y.map(v => Z(X(v))); return new Float32Array([...k[0], 0, ...k[1], 0, ...k[2], 0, ...c, 1]); };
  const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

  function sozdat(kan, buf, opts = {}) {
    const O = Object.assign({ N: 4500, volokon: 1, sglazh: 4, rt: 1.3 }, opts);
    const gl = kan.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!O.chitat, powerPreference: 'high-performance' }); if (!gl) throw new Error('нет WebGL2');
    const flo = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); if (!flo) throw new Error('нет HDR');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p.h = [...(p.h || []), [h, s]]; } gl.linkProgram(p); return p; };
    const P = { mir: prog(MIR_V, MIR_F), el: prog(EL_V, EL_F), sn: prog(SN_V, SN_F), og: prog(OG_V, OG_F), env: prog(POLN_V, ENV_F), komp: prog(POLN_V, KOMP_F), vniz: prog(POLN_V, VNIZ_F), vverh: prog(POLN_V, VVERH_F), itog: prog(POLN_V, ITOG_F), nakop: prog(POLN_V, NAKOP_F), nak: prog(POLN_V, OBSH + 'in vec2 vU; out vec4 o; uniform sampler2D t0; uniform float uK; void main() { o = vec4(min(texture(t0, vU).rgb, vec3(24.)) * uK, uK); }') };
    for (const k in P) { const p = P[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const l = p.h.map(([h, s]) => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p); throw new Error(k + ': ' + l); } p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), im = a.name.replace('[0]', ''); p.u[im] = [gl.getUniformLocation(p, a.name), a.type, a.size]; } }
    let T = null; const use = p => { T = p; gl.useProgram(p); };
    const set = (n, v) => { const u = T.u[n]; if (!u) return; const [l, t, s] = u; switch (t) { case gl.FLOAT: s > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l, false, v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(l, false, v); break; default: gl.uniform1i(l, v); } };
    const sets = o => { for (const k in o) set(k, o[k]); };
    let ed = 0; const tex = (n, t, ty = gl.TEXTURE_2D) => { if (!T.u[n]) return; gl.activeTexture(gl.TEXTURE0 + ed); gl.bindTexture(ty, t); set(n, ed); ed++; };

    // ---------- данные мира ----------
    const dv = new DataView(buf), jn = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jn))); let of = 4 + jn; const vb = new Uint8Array(buf, of, H.vershin * 16); of += vb.length; const ib = new Uint8Array(buf, of, H.indeksov * 4); of += ib.length;
    const vys = { n: H.vys, data: new Float32Array(buf.slice(of, of + H.vys * H.vys * 4)) }; of += H.vys * H.vys * 4; const ob = new Uint8Array(buf, of, H.obyom ** 3 * 5);
    const bufr = (t, d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
    const vao = f => { const a = gl.createVertexArray(); gl.bindVertexArray(a); f(); gl.bindVertexArray(null); return a; };
    const at = (l, n, t, nr, st, o, dl = 0) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nr, st, o); gl.vertexAttribDivisor(l, dl); };
    const vMir = vao(() => { bufr(gl.ARRAY_BUFFER, vb); at(0, 3, gl.SHORT, true, 16, 0); at(1, 2, gl.UNSIGNED_BYTE, false, 16, 6); at(2, 3, gl.BYTE, true, 16, 8); at(3, 4, gl.UNSIGNED_BYTE, true, 16, 11); at(4, 1, gl.UNSIGNED_BYTE, true, 16, 15); bufr(gl.ELEMENT_ARRAY_BUFFER, ib); });
    const kv = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), kv01 = new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]);
    const inst = (kvad, d, u) => { let b; const a = vao(() => { bufr(gl.ARRAY_BUFFER, kvad); at(0, 2, gl.FLOAT, false, 0, 0); b = bufr(gl.ARRAY_BUFFER, d, u); at(1, 4, gl.FLOAT, false, 32, 0, 1); at(2, 4, gl.FLOAT, false, 32, 16, 1); }); return { a, b, n: d.length / 8 }; };
    const sluch = s => () => { s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
    const elki = (() => { // иголки ёлок и венка на двери
      const o = [], r = sluch(1), komki = (x, y, z) => Math.sin(x * 47 + 3) * Math.sin(y * 53 + 1) * Math.sin(z * 49 + 5);
      H.elki.forEach(([x, y, z, h, R], k) => { const n = Math.round(O.volokon * (1500 + 30000 * h * R)), yar = 5 + Math.round(h * 7);
        for (let i = 0; i < n; i++) { const t = Math.pow(r(), 1.28), f = r() * 6.2832, s = (t * yar) % 1, shir = R * Math.pow(1 - t, .92) * (1.12 - .42 * s) + .008, l = shir * (.78 + .30 * r()), yy = y + .030 + t * (h - .034), na = -.42 + .75 * t + (r() - .5) * .36 - .25 * (1 - s); const dx = Math.cos(f), dz = Math.sin(f), q = 1 / Math.hypot(1, na), st = .16 * l; const tx = x + dx * l, ty = yy + na * l, tz = z + dz * l; const sn = .50 + .55 * r() - .42 * (komki(tx, ty, tz) + .15) - .28 * (1 - s) * (1 - s);
          o.push(x + dx * st, yy + na * st, z + dz * st, Math.floor(100 * (.35 + .5 * r())) + r() * .99, dx * (l - st) * q * 1.02, na * (l - st) * q, dz * (l - st) * q * 1.02, sn); } });
      for (let i = 0; i < 1100 * O.volokon; i++) { const a = r() * 6.2832, b = r() * 6.2832, c = Math.cos(a), s = Math.sin(a), l = .011 + .007 * r(); let dx = c * Math.cos(b) - s * .5, dy = s * Math.cos(b) + c * .5, dz = Math.sin(b); if (dz < -.2) dz = -dz; o.push(.25 + .036 * c, -.253 + .036 * s, .107, 60 + r() * .99, dx * l, dy * l, dz * l, .62 + .5 * r()); }
      return inst(kv01, new Float32Array(o));
    })();
    const ogni = (() => { const o = [], c = [[1, .62, .26], [1, .40, .13], [1, .80, .52]]; H.ogni.forEach(([x, y, z, g], i) => o.push(x, y, z, g ? .040 : .046, ...c[g ? i % 3 : i % 2], g ? .155 : .0001)); // круглые ягоды венка не нужны: хватает хвои
      const n = o.length / 8; o.push(...H.fonar, .30, 1.0 * 9, .62 * 9, .30 * 9, 0, ...H.zvezda, .15, 5, 3.1, 1.2, 0); return inst(kv, new Float32Array(o)); })();
    const Nmax = O.N, snD = new Float32Array(Nmax * 8), sn = inst(kv, snD, gl.DYNAMIC_DRAW);
    // ---------- текстуры ----------
    const mk = (w, h, f, o = {}) => { const t = gl.createTexture(), y = o.y || gl.TEXTURE_2D; gl.bindTexture(y, t); gl.texStorage2D(y, o.mip || 1, f, w, h); const s = (k, v) => gl.texParameteri(y, k, v); s(gl.TEXTURE_MIN_FILTER, o.mip > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); s(gl.TEXTURE_MAG_FILTER, gl.LINEAR); s(gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); s(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return Object.assign(t, { w, h }); };
    const ob3 = (f, fo, d) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, f, H.obyom, H.obyom, H.obyom, 0, fo, gl.UNSIGNED_BYTE, d); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); return t; };
    const n3 = H.obyom ** 3, o4 = new Uint8Array(n3 * 4), o1 = new Uint8Array(n3); for (let i = 0; i < n3; i++) { for (let k = 0; k < 4; k++) o4[i * 4 + k] = ob[i * 5 + k]; o1[i] = ob[i * 5 + 4]; } const tOb = ob3(gl.RGBA8, gl.RGBA, o4), tOg = ob3(gl.R8, gl.RED, o1);
    const tShum = gl.createTexture(); { const d = new Uint8Array(262144), r = sluch(77); for (let i = 0; i < d.length; i++) d[i] = r() * 256; gl.bindTexture(gl.TEXTURE_3D, tShum); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 64, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
    const holst = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const izHolsta = (t, c, srgb) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !srgb); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); };
    const an = gl.getExtension('EXT_texture_filter_anisotropic'), aniz = t => { if (an) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return t; };
    const VW = 2048, VH = 346, cVyv = holst(VW, VH), cVit = holst(1024, 512), cPr = holst(1024, 1024), cTab = holst(1024, 240); const tVyv = aniz(mk(VW, VH, gl.RGBA8, { mip: 9 })), tVit = aniz(mk(1024, 512, gl.SRGB8_ALPHA8, { mip: 8 })), tPr = aniz(mk(1024, 1024, gl.SRGB8_ALPHA8, { mip: 8 })), tTab = mk(1024, 240, gl.RGBA8, { mip: 6 });
    const cel = (t, dep, ms, f = gl.RGBA16F) => { const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return b; };
    // окружение считается один раз
    const tEnv = mk(1024, 512, gl.RGBA16F, { mip: 9, rep: true }), tFon = mk(2048, 1434, gl.RGBA16F); const vPust = gl.createVertexArray();
    const polno = () => { gl.bindVertexArray(vPust); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const okruzh = c => { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); use(P.env); ed = 0; tex('tShum', tShum, gl.TEXTURE_3D); set('uFonC', c); for (const [t, p] of [[tEnv, 0], [tFon, 1]]) { const f = cel(t); gl.viewport(0, 0, t.w, t.h); set('uPl', p); polno(); gl.deleteFramebuffer(f); } gl.bindTexture(gl.TEXTURE_2D, tEnv); gl.generateMipmap(gl.TEXTURE_2D); };
    okruzh([.010, .017, .036]);

    // ---------- буферы размера ----------
    let W = 0, HH = 0, B = null, ver = 0;
    function razmer(w, h) {
      if (w === W && h === HH) return; W = w; HH = h; kan.width = w; kan.height = h; if (B) { for (const t of B.tx) gl.deleteTexture(t); for (const f of B.fb) gl.deleteFramebuffer(f); for (const r of B.rb) gl.deleteRenderbuffer(r); }
      const rw = Math.round(w * O.rt), rh = Math.round(h * O.rt), tx = [], fb = [], rb = []; const tRt = mk(rw, rh, gl.RGBA16F, { mip: 5 }), fRt = cel(tRt); tx.push(tRt); fb.push(fRt); let ms = O.sglazh > 1 ? Math.min(O.sglazh, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)?.[0] || 0) : 0;
      const rend = (f, a, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); s ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, rw, rh) : gl.renderbufferStorage(gl.RENDERBUFFER, f, rw, rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); rb.push(r); }; let fMs = fRt;
      if (ms > 1) { fMs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fMs); rend(gl.RGBA16F, gl.COLOR_ATTACHMENT0, ms); fb.push(fMs); } else ms = 0; rend(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, ms);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('буфер кадра');
      const tH = mk(w, h, gl.RGBA16F), fH = cel(tH), ist = [0, 1].map(() => { const t = mk(w, h, gl.RGBA16F), f = cel(t); tx.push(t); fb.push(f); return [t, f]; }), tNk = O.chitat ? mk(w, h, gl.RGBA16F) : null, fNk = tNk && cel(tNk); tx.push(tH, ...(tNk ? [tNk] : [])); fb.push(fH, ...(fNk ? [fNk] : [])); const bl = []; for (let k = 1; k <= 6; k++) { const t = mk(Math.max(2, w >> k), Math.max(2, h >> k), gl.RGBA16F); const f = cel(t); tx.push(t); fb.push(f); bl.push([t, f]); }
      B = { tx, fb, rb, tRt, fRt, fMs, ms, rw, rh, tH, fH, tNk, fNk, bl, ist, k: 0 };
    }
    function zapas() { // лёгкий режим: готовый магазинчик с глубиной лежит отдельно, каждый кадр поверх него рисуется только снег
      if (B.fM) return; const { rw, rh } = B, d = f => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, rw, rh); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); B.rb.push(r); };
      const tM = mk(rw, rh, gl.RGBA16F); B.fM = cel(tM); d(B.fM); B.fS = cel(B.tRt); d(B.fS); B.tx.push(tM); B.fb.push(B.fM, B.fS); }
    const kopiya = (a, b, w, h, m) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, m, gl.NEAREST); };
    // ---------- вывеска и мелкие надписи ----------
    const shr = (c, s, w = 800, t = .008) => { c.font = `${w} ${s}px Inter, "Segoe UI", Arial, sans-serif`; try { c.letterSpacing = (s * t).toFixed(2) + 'px'; } catch { } };
    // stroki: разбивка по ширине; gorit(i, всего) яркость буквы 0..1
    function vyveska(text, gorit = () => 1, tyomn = 22) {
      const c = cVyv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH); c.textBaseline = 'alphabetic'; const s = (text || '').trim(); let st = [s]; shr(c, 100); const mera = t => c.measureText(t).width / 100; const PW = VW * .925;
      if (s.includes(' ') && PW / mera(s) < 118) { let b = null; for (let i = 1; i < s.length; i++) if (s[i] === ' ') { const x = Math.max(mera(s.slice(0, i)), mera(s.slice(i + 1))); if (!b || x < b[0]) b = [x, [s.slice(0, i), s.slice(i + 1)]]; } if (PW / b[0] > 1.12 * PW / mera(s)) st = b[1]; }
      const r = Math.min(st.length > 1 ? 152 : 268, ...st.map(t => PW / Math.max(.01, mera(t)))); let k = 0; const vs = [...s].length;
      st.forEach((t, j) => { shr(c, r); const w = c.measureText(t).width - r * .008; let x = (VW - w) / 2; const y = st.length > 1 ? VH * (.5 + (j - .5) * .455) + r * .355 : VH / 2 + r * .36; for (let i = 0, z = [...t]; i < z.length; i++) { const do_ = c.measureText(z.slice(0, i).join('')).width, g = Math.max(0, Math.min(1, gorit(k++, vs))), q = Math.round(tyomn + (255 - tyomn) * g); c.fillStyle = `rgb(${q},${q},${q})`; c.fillText(z[i], x + do_, y); } k++; });
      izHolsta(tVyv, cVyv, false); ver++; return { strok: st.length, kegl: r };
    }
    function nadpisi(nisha, tab) {
      const c = cPr.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; shr(c, 132, 800, -.045); { const a = c.measureText('ernar').width, w = c.measureText('ernar.web').width; c.fillText('ernar', 512 - w / 2, 145); c.fillText('.', 512 - w / 2 + a, 145); c.fillText('web', 512 - w / 2 + c.measureText('ernar.').width, 145); }
      const g = c.createLinearGradient(0, 256, 0, 722); g.addColorStop(0, '#ffe3ae'); g.addColorStop(.45, '#f7bd72'); g.addColorStop(1, '#a8602c'); c.fillStyle = g; c.fillRect(0, 256, 384, 466); // за дверью: тёплая комната, лампа и занавеска
      c.fillStyle = 'rgba(120,60,24,.35)'; c.fillRect(214, 420, 130, 302); c.fillStyle = 'rgba(255,240,205,.95)'; c.beginPath(); c.ellipse(120, 372, 52, 40, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(110,56,22,.6)'; c.fillRect(116, 256, 7, 82);
            c.fillStyle = '#000'; c.fillRect(512, 256, 512, 512); if (globalThis.VITRINY) { c.save(); c.translate(512, 256); try { VITRINY.emblema(c, nisha, 512); } catch (e) { console.warn(e); } c.restore(); }
      izHolsta(tPr, cPr, true); const v = cVit.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); if (globalThis.VITRINY) VITRINY.risovat(v, nisha, 1024, 512); else { const q = v.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#ffe6b8'); q.addColorStop(1, '#a35f2c'); v.fillStyle = q; v.fillRect(0, 0, 1024, 512); } izHolsta(tVit, cVit, true);
      const t = cTab.getContext('2d'); t.fillStyle = '#000'; t.fillRect(0, 0, 1024, 240); t.fillStyle = '#fff'; t.textAlign = 'center'; t.textBaseline = 'alphabetic'; let r = 86; const [a, b] = Array.isArray(tab) ? tab : [tab, '']; shr(t, 100, 700, .01); r = Math.min(b ? 78 : 104, 88000 / t.measureText(a).width); shr(t, r, 700, .01); t.fillText(a, 512, b ? 112 : 120 + r * .36); if (b) { shr(t, 44, 600, .10); t.fillText(b, 512, 178); } t.strokeStyle = '#fff'; t.lineWidth = 3.5; t.beginPath(); { const x = 22, y = 22, w = 980, h = 196, r = 26; t.moveTo(x + r, y); t.arcTo(x + w, y, x + w, y + h, r); t.arcTo(x + w, y + h, x, y + h, r); t.arcTo(x, y + h, x, y, r); t.arcTo(x, y, x + w, y, r); t.closePath(); } t.stroke(); izHolsta(tTab, cTab, false); ver++;
    }
    // ---------- снежинки: два состояния, между ними смаз ----------
    const pr0 = new Float32Array(Nmax * 3); let bylo = false;
    function snezhinki(s) { const n = Math.min(Nmax, s.N); for (let i = 0; i < n; i++) { const a = i * 3, b = i * 8, x = s.pos[a], y = s.pos[a + 1], z = s.pos[a + 2]; let u = pr0[a], v = pr0[a + 1], w = pr0[a + 2]; if (!bylo || Math.abs(x - u) + Math.abs(y - v) + Math.abs(z - w) > .35) { u = x; v = y; w = z; } snD[b] = x; snD[b + 1] = y; snD[b + 2] = z; snD[b + 3] = s.razmer[i]; snD[b + 4] = u; snD[b + 5] = v; snD[b + 6] = w; snD[b + 7] = s.vidno[i]; pr0[a] = x; pr0[a + 1] = y; pr0[a + 2] = z; } bylo = true; sn.n = n; gl.bindBuffer(gl.ARRAY_BUFFER, sn.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, snD); }

    // ---------- кадр ----------
    // sost: { w, h, kam:{glaz, cel, fov (вертикальный, градусы)}, ry, rx, rz, c:[x,y,z], t, svet:{nebo,vitrina,fonar,vyveska,girlyanda}, pal, snezh, apertura, fokus }
    const PAL0 = { stena: '#2b2e36', otdelka: '#efe6d6', markiza: ['#ff8a3a', '#fff4e6'], dver: '#f77e30', vyveska: '#14151a', bukvy: '#ffd9a0' };
    function prohod(S, q) { // один проход: q = {jx, jy, lx, ly, f, shl}
      const k = S.kam, z = norm(sub(k.cel, k.glaz)), x = norm(cross(z, [0, 1, 0])), y = cross(x, z), ty = Math.tan(k.fov * Math.PI / 360), tx = ty * W / HH, gz = k.glaz.map((v, i) => v + x[i] * q.lx + y[i] * q.ly), fok = S.fokus || Math.hypot(...sub(k.cel, k.glaz)); const sg = S.sdvig || [0, 0], sdv = [q.lx / fok / tx + q.jx * 2 / W + sg[0], q.ly / fok / ty + q.jy * 2 / HH + sg[1]], n = .05, f = 60;
      const V = new Float32Array([x[0], y[0], -z[0], 0, x[1], y[1], -z[1], 0, x[2], y[2], -z[2], 0, -dot(x, gz), -dot(y, gz), dot(z, gz), 1]), Pm = new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, -sdv[0], -sdv[1], -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), VP = mul(Pm, V);
      const st = q.st || S, M = model(st.ry || 0, st.rx || 0, st.rz || 0, st.c || [0, 0, 0]), R3 = new Float32Array([M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]]), c = [M[12], M[13], M[14]], l = S.svet, u = S.pal || PAL0;
      const uS = new Float32Array([...[.40, .54, .92].map(v => v * l.nebo), ...[1, .69, .37].map(v => v * l.vitrina), ...[1, .74, .43].map(v => v * l.fonar), ...[1, .82, .58].map(v => v * l.vyveska), ...[1, .66, .33].map(v => v * l.girlyanda)]), tep = [1, .66, .36].map((v, i) => .10 * v * (l.vitrina * 1.2 + l.fonar * .5 + l.girlyanda * .3) + [.05, .075, .13][i] * l.nebo);
      const ob = { uVP: VP, uM: M, uCam: gz, uC: c, uMas: H.mas, uS, uT: S.t || 0, uPx: B.rh / 2 / ty, uRaz: [B.rw, B.rh], uTum: S.tuman ?? .16 };
      const kl = q.kl || null, CD = gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT; if (kl) zapas();
      if (!kl || B.kl !== kl) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.fMs); gl.viewport(0, 0, B.rw, B.rh); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      use(P.mir); ed = 0; sets(ob); sets({ uGor: S.gorit ?? 1, uFon: Math.min(1.2, l.fonar / 3), uStena: lin(u.stena), uOtd: lin(u.otdelka), uMar0: lin(u.markiza[0]), uMar1: lin(u.markiza[1]), uDver: lin(u.dver), uVyv: lin(u.vyveska), uBukvy: lin(u.bukvy), uAkc: lin(u.markiza[0]) }); tex('tOb', tOb, gl.TEXTURE_3D); tex('tOg', tOg, gl.TEXTURE_3D); tex('tVyv', tVyv); tex('tVit', tVit); tex('tPr', tPr); tex('tEnv', tEnv); tex('tShum', tShum, gl.TEXTURE_3D); gl.bindVertexArray(vMir); gl.drawElements(gl.TRIANGLES, H.indeksov, gl.UNSIGNED_INT, 0);
      use(P.el); ed = 0; sets(ob); set('uTol', .00165 / Math.sqrt(O.volokon)); tex('tOb', tOb, gl.TEXTURE_3D); tex('tOg', tOg, gl.TEXTURE_3D); gl.bindVertexArray(elki.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, elki.n); if (kl) kopiya(B.fMs, B.fM, B.rw, B.rh, CD); B.kl = kl; }
      if (kl) { kopiya(B.fM, B.fS, B.rw, B.rh, CD); gl.bindFramebuffer(gl.FRAMEBUFFER, B.fS); gl.viewport(0, 0, B.rw, B.rh); gl.enable(gl.DEPTH_TEST); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      use(P.og); ed = 0; sets(ob); set('uSil', [l.girlyanda * .42, l.fonar * .16]); gl.bindVertexArray(ogni.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ogni.n);
      use(P.sn); ed = 0; sets(ob); sets({ uF: q.f, uShl: q.shl, uAp: q.ap, uFok: fok, uSn: S.krup || .0042, uYar: 1 + 1.7 * Math.min(1, Math.max(0, (S.tuman ?? .16) - .07) * 2) }); tex('tOb', tOb, gl.TEXTURE_3D); tex('tOg', tOg, gl.TEXTURE_3D); gl.bindVertexArray(sn.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sn.n); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
      if (B.ms && !kl) kopiya(B.fMs, B.fRt, B.rw, B.rh, gl.COLOR_BUFFER_BIT); if (!q.okno) { gl.bindTexture(gl.TEXTURE_2D, B.tRt); gl.generateMipmap(gl.TEXTURE_2D); }
      if (q.okno) { const o = VP, w = o[3] * c[0] + o[7] * c[1] + o[11] * c[2] + o[15], X = (o[0] * c[0] + o[4] * c[1] + o[8] * c[2] + o[12]) / w, Y = (o[1] * c[0] + o[5] * c[1] + o[9] * c[2] + o[13]) / w, g = 1.03 / Math.sqrt(w * w - 1), rx = g / tx * W / 2, ry = g / ty * HH / 2; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor((X + 1) * W / 2 - rx)), Math.max(0, Math.floor((Y + 1) * HH / 2 - ry)), Math.ceil(rx * 2), Math.ceil(ry * 2)); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.fH); gl.viewport(0, 0, W, HH); use(P.komp); ed = 0; sets(ob); sets({ uX: x.map(v => v * tx), uY: y.map(v => v * ty), uZ: z, uSd: sdv, uR: R3, uStol: -1.12, uN: S.prelom || 1.25, uPi: 2 * ty / HH, uZer: q.zer, uTep: tep, uJi: q.ji || [0, 0], uBlk: S.blik ?? 1, uShag: q.shag || ((S.tuman ?? 0) > .16 ? 9 : 4) }); tex('tOb', tOb, gl.TEXTURE_3D); tex('tOg', tOg, gl.TEXTURE_3D); tex('tRt', B.tRt); tex('tEnv', tEnv); tex('tFon', tFon); tex('tTab', tTab); tex('tShum', tShum, gl.TEXTURE_3D); polno();
    }
    let tNad = null; const nadpis = c => { if (!tNad || tNad.w !== c.width || tNad.h !== c.height) { if (tNad) gl.deleteTexture(tNad); tNad = mk(c.width, c.height, gl.RGBA8); } gl.bindTexture(gl.TEXTURE_2D, tNad); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); };
    function itog(t, S, kuda = null) {
      gl.disable(gl.BLEND); let pred = t; use(P.vniz); for (const [q, f] of B.bl) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, q.w, q.h); ed = 0; tex('t0', pred); set('uH', [1 / pred.w, 1 / pred.h]); polno(); pred = q; }
      use(P.vverh); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.bl.length - 1; i > 0; i--) { const [q] = B.bl[i], [r, f] = B.bl[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, r.w, r.h); ed = 0; tex('t0', q); set('uH', [1 / q.w, 1 / q.h]); polno(); } gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, kuda); gl.viewport(0, 0, W, HH); use(P.itog); ed = 0; tex('t0', t); tex('tB', B.bl[0][0]); if (tNad) tex('tN', tNad); sets({ uRaz: [W, HH], uT: S.t || 0, uEk: S.ekspoziciya || 1.25, uZe: S.zerno ?? .018, uBl: S.siyanie ?? .055, uNad: S.nadpis && tNad ? 1 : 0 }); polno();
    }
    const halt = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - .5; }; let nk = 0, poz = null;
    function kadr(S) { // в реальном времени: один проход, стол и подставка накапливаются
      razmer(S.w, S.h); nk = (nk + 1) % 1024; const ji = [halt(nk % 32 + 1, 2) * 2 / W, halt(nk % 32 + 1, 3) * 2 / HH];
      const pz = [S.ry || 0, (S.rx || 0), (S.rz || 0), ...(S.c || [0, 0, 0]), ...S.kam.glaz.map(v => v * .3), S.kam.fov * .1, ...(S.sdvig || [0, 0])], dv = poz ? Math.max(...pz.map((v, i) => Math.abs(v - poz[i]))) * HH * .25 : 99, u = Math.min(1, dv / 1.2); poz = pz;
      const kl = S.legko ? [ver, ...pz.map(v => v.toFixed(4)), ...Object.values(S.svet).map(v => v.toFixed(2)), (S.gorit ?? 1).toFixed(2), S.pal?.stena].join() : null, okno = !!kl && kl === B.kl && B.pokoy > 40; B.pokoy = kl && kl === B.kl ? (B.pokoy || 0) + 1 : 0;
      const [n0, n1] = [B.ist[nk & 1], B.ist[1 - (nk & 1)]]; if (okno && B.pokoy === 42) kopiya(n0[1], n1[1], W, HH, gl.COLOR_BUFFER_BIT);
      prohod(S, { jx: 0, jy: 0, lx: 0, ly: 0, f: 1, shl: S.smaz ?? .5, ap: S.apertura ?? .02, zer: .3, ji, kl, okno });
      gl.bindFramebuffer(gl.FRAMEBUFFER, n1[1]); gl.viewport(0, 0, W, HH); use(P.nakop); ed = 0; tex('t0', B.tH); tex('tB', n0[0]); sets({ uK: B.k++ ? Math.max(.06 + .34 * u, 1 / B.k) : 1, uKl: Math.min(1, dv * 2.5) }); polno(); gl.disable(gl.SCISSOR_TEST); itog(n1[0], S);
    }
    // чистовой кадр: много проходов со сдвигом объектива, точки и времени; mezh(f) даёт положение шара в доле кадра f
    function chistovik(S, n, mezh) {
      razmer(S.w, S.h); gl.bindFramebuffer(gl.FRAMEBUFFER, B.fNk); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const ap = S.apertura ?? .02;
      for (let i = 0; i < n; i++) { const f = ((i + .5) / n) * .55, g = i * 2.39996, r = Math.sqrt((i + .5) / n) * ap, j = (i * .754877666 + .5) % 1, m = (i * .569840291 + .5) % 1, fr = (f + (i * .618034 % 1) * 0) ; const T0 = S.t || 0; const Sq = Object.assign({}, S, mezh ? mezh(fr) : null, { t: T0 + fr / 30 }); prohod(Sq, { jx: j - .5, jy: m - .5, lx: Math.cos(g) * r, ly: Math.sin(g) * r, f: fr, shl: 0, ap: 0, zer: 1, shag: 8 }); gl.bindFramebuffer(gl.FRAMEBUFFER, B.fNk); gl.viewport(0, 0, W, HH); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(P.nak); ed = 0; tex('t0', B.tH); set('uK', 1 / n); polno(); gl.disable(gl.BLEND); }
      itog(B.tNk, S);
    }
    let px = null; const chitat = () => { const a = px && px.length === W * HH * 4 ? px : px = new Uint8Array(W * HH * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, HH, gl.RGBA, gl.UNSIGNED_BYTE, a); const st = W * 4, r = new Uint8Array(a.length); for (let y = 0; y < HH; y++) r.set(a.subarray((HH - 1 - y) * st, (HH - y) * st), y * st); return r; };
    return { gl, H, vysota: vys, vyveska, nadpisi, snezhinki, kadr, chistovik, chitat, nadpis, okruzh, PAL0, sbros: () => { bylo = false; }, get razmery() { return B && { W, HH, ms: B.ms, rw: B.rw }; } };
  }
  return { sozdat, model, lin };
})();
