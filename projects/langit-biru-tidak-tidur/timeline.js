/* Timeline video "Kenapa langit biru? / Tidak tidur 3 hari?" — 60 detik, 1080x1920.
   Semua visual = fungsi dari tl.time() (deterministik) supaya bisa di-seek per frame saat render.
   V(t): waktu kata di VO mentah -> waktu di video (VO digeser per bagian, sama dengan render.mjs). */
gsap.registerPlugin(CustomEase);
CustomEase.create("out", "0.23,1,0.32,1");      // masuk/keluar
CustomEase.create("inout", "0.77,0,0.175,1");   // gerak kamera & objek di layar

const TOTAL = 60;
const off = t => (t < 4.6 ? 0.6 : t < 29.7 ? 1.4 : t < 50.1 ? 2.4 : 3.2);
const V = t => +(t + off(t)).toFixed(3);

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const NS = "http://www.w3.org/2000/svg";
const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); parent && parent.appendChild(el); return el; };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(11);
const DASH = { "pathLength": 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 };

/* ================= aset yang dibangkitkan ================= */
for (let i = 0; i < 90; i++) mk("circle", { cx: R() * 1080, cy: R() * 1450, r: 1.2 + R() * 3, fill: "#fff", opacity: 0.25 + R() * 0.65 }, $("#stars"));
// sinar matahari (berputar pelan)
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2, a1 = a - 0.09, a2 = a + 0.09;
  const p = (r, ang) => `${(180 + Math.cos(ang) * r).toFixed(1)} ${(640 + Math.sin(ang) * r).toFixed(1)}`;
  mk("path", { d: `M${p(104, a1)} L${p(i % 2 ? 150 : 175, a)} L${p(104, a2)} Z`, fill: "#ffd34d", opacity: 0.9 }, $("#sunRays"));
}
// spektrum pelangi
["#ff4d4d", "#ff9a3d", "#ffd23d", "#4cd964", "#3da5ff", "#3d5bff", "#9b5cff"].forEach((c, i) =>
  mk("line", { x1: 560, y1: 640, x2: 1030, y2: 480 + i * 52, stroke: c, "stroke-width": 14, "stroke-linecap": "round", ...DASH }, $("#spectrum")));
// foton berjalan di sinar putih
const photons = [0, 1, 2, 3, 4].map(() => mk("circle", { cx: 270, cy: 640, r: 7, fill: "#fff", opacity: 0 }, $("#photons")));
// molekul udara: pasangan bola mengilap (N2/O2)
const mols = [];
for (let i = 0; i < 36; i++) {
  let x, y; do { x = 60 + R() * 960; y = 980 + R() * 310; } while (Math.hypot(x - 540, y - 1100) < 120);
  const g = mk("g", {}, $("#mols")), a = R() * Math.PI, rr = 9 + R() * 3;
  mk("circle", { cx: x - Math.cos(a) * rr * 0.85, cy: y - Math.sin(a) * rr * 0.85, r: rr, fill: "url(#gMol)" }, g);
  mk("circle", { cx: x + Math.cos(a) * rr * 0.85, cy: y + Math.sin(a) * rr * 0.85, r: rr, fill: "url(#gMol)" }, g);
  mols.push(g);
}
// sinar biru bergelombang ke segala arah
const rays = [];
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2 + 0.2, L = 240 + (i % 3) * 80, ca = Math.cos(a), sa = Math.sin(a);
  let d = "";
  for (let s = 34; s <= L; s += 6) { const w = Math.sin(s / 14) * 9; const x = 540 + ca * s - sa * w, y = 1100 + sa * s + ca * w; d += (d ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }
  rays.push(mk("path", { d, fill: "none", stroke: "#4fb3ff", "stroke-width": 8, "stroke-linecap": "round", ...DASH }, $("#rays")));
}
// percik biru di seluruh langit (diurutkan dari dekat molekul ke jauh)
const sparks = [];
for (let i = 0; i < 80; i++) {
  const x = R() * 1080, y = 260 + R() * 1000;
  sparks.push({ el: mk("circle", { cx: x, cy: y, r: 3 + R() * 5, fill: "#bfe4ff", filter: "url(#glow)" }, $("#sparks")), d: Math.hypot(x - 540, y - 1100) });
}
sparks.sort((a, b) => a.d - b.d);
// cahaya biru mengalir ke mata
const eyeRays = [];
for (let i = 0; i < 9; i++) {
  const x = 100 + i * 110, y = 470 + Math.abs(i - 4) * 65;
  eyeRays.push(mk("line", { x1: x, y1: y, x2: 540 + (x - 540) * 0.1, y2: 1165, stroke: "#eaf7ff", "stroke-width": 7, "stroke-linecap": "round", "stroke-dasharray": "0.05 0.05", pathLength: 1, opacity: 0.9 }, $("#eyeRays")));
}
// gelombang
const wave = (yc, amp, wl) => { let d = `M46 ${yc}`; for (let x = 46; x <= 874; x += 4) d += ` L${x} ${(yc + Math.sin(((x - 46) / wl) * Math.PI * 2) * amp).toFixed(1)}`; return d; };
$("#waveB").setAttribute("d", wave(140, 40, 68));
$("#waveR").setAttribute("d", wave(312, 40, 270));
// kamar
for (let y = 230; y < 1500; y += 90) for (let x = (y / 90) % 2 ? 45 : 0; x < 1080; x += 90) mk("circle", { cx: x, cy: y, r: 5 }, $("#wallDots"));
for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; mk("line", { x1: 240 + Math.cos(a) * 80, y1: 590 + Math.sin(a) * 80, x2: 240 + Math.cos(a) * 90, y2: 590 + Math.sin(a) * 90 }, $("#ticks")); }
for (let i = 0; i < 14; i++) mk("circle", { cx: 630 + R() * 320, cy: 390 + R() * 360, r: 1.5 + R() * 2.5, opacity: 0.8 }, $("#winStars"));
const BL = [["#ff5ac8", 300, 860, 60], ["#4cd964", 820, 980, 46], ["#ffd23d", 330, 1180, 40], ["#3da5ff", 800, 1180, 54], ["#9b5cff", 690, 800, 34], ["#ff9a3d", 380, 720, 30]];
const hblobs = BL.map(([c, x, y, r]) => mk("circle", { cx: x, cy: y, r, fill: c, opacity: 0.9, filter: "url(#glow)" }, $("#blobsH")));
const fog = [[430, 900, 150], [640, 880, 130], [540, 820, 170]].map(([x, y, r]) => mk("ellipse", { cx: x, cy: y, rx: r, ry: r * 0.45, fill: "#e8eeff", opacity: 0, filter: "url(#soft)" }, $("#blobsH")));
for (let i = 0; i < 40; i++) mk("circle", { cx: R() * 1080, cy: 990 + R() * 900, r: 1.2 + R() * 2.6, opacity: 0.3 + R() * 0.6 }, $("#oStars"));

/* ================= grain (deterministik) ================= */
const grainFrames = [0, 1, 2, 3].map(k => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), img = g.createImageData(256, 256), r = rng(100 + k);
  for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); return `url(${c.toDataURL()})`;
});

/* ================= timeline ================= */
const tl = gsap.timeline({ paused: true, defaults: { ease: "out", duration: 0.7 } });
const at = (t, el, vars) => tl.to(el, vars, t);
const pop = (t, el, o = {}) => tl.fromTo(el, { autoAlpha: 0, y: o.y ?? 40, scale: o.s ?? 0.94 }, { autoAlpha: o.a ?? 1, y: 0, scale: 1, duration: o.d ?? 0.7, stagger: o.st ?? 0.06, ease: "out", ...(o.origin ? { svgOrigin: o.origin } : {}) }, t);
// teks masuk/keluar dengan motion blur berarah
const blurIn = (t, el, o = {}) => tl.fromTo(el, { autoAlpha: 0, x: (o.dir ?? -1) * 80, y: o.y ?? 0, filter: "blur(16px)" }, { autoAlpha: 1, x: 0, y: 0, filter: "blur(0px)", duration: o.d ?? 0.6, stagger: o.st ?? 0.08, ease: "out" }, t);
const blurOut = (t, el, o = {}) => tl.to(el, { autoAlpha: 0, x: (o.dir ?? 1) * 80, filter: "blur(16px)", duration: o.d ?? 0.4, stagger: o.st ?? 0.03, ease: "out" }, t);
const draw = (t, el, d = 0.6, st = 0) => tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, stagger: st, ease: "inout" }, t);
const fade = (t, el, a, d = 0.8) => tl.to(el, { autoAlpha: a, duration: d, ease: "inout" }, t);
// kamera: titik dunia (px,py) ditaruh di titik layar (sx,sy) dengan skala s
const cam = (el, t, px, py, s, d, o = {}) => tl.to(el, { x: (o.sx ?? 540) - px * s, y: (o.sy ?? 960) - py * s, scale: s, duration: d, ease: o.ease ?? "inout" }, t);
const camSet = (el, t, px, py, s, o = {}) => tl.set(el, { x: (o.sx ?? 540) - px * s, y: (o.sy ?? 960) - py * s, scale: s }, t);

gsap.set([".cam"], { transformOrigin: "0 0" });
gsap.set(["#hook .chip", "#hook .timer", "#hook .card", "#sun1", "#earth", "#hero", "#eye", "#eyeRays", "#s2", "#zzz", ".pill", ".note", "#stars", ...mols, ...hblobs, ...photons, ...sparks.map(s => s.el), "#cal .pg", "#battery", "#oz1", "#oz2", "#outro .bed"], { autoAlpha: 0 });
gsap.set(["#lidL", "#lidR"], { scaleY: 0, transformOrigin: "50% 0%" });
gsap.set("#pg0", { autoAlpha: 1 });

tl.fromTo("#prog", { scaleX: 0 }, { scaleX: 1, duration: TOTAL, ease: "none" }, 0);
// latar hidup sepanjang video: cahaya melayang pelan
tl.to("#b1", { x: 380, y: 260, duration: 9, repeat: 6, yoyo: true, ease: "inout" }, 0);
tl.to("#b2", { x: -360, y: -300, duration: 11, repeat: 5, yoyo: true, ease: "inout" }, 0);
tl.to("#b3", { x: 420, y: -160, duration: 8, repeat: 7, yoyo: true, ease: "inout" }, 0);
fade(0, "#stars", 0.9, 1.4);
tl.to("#stars", { y: -40, duration: 30, ease: "none" }, 0);

/* ---------- HOOK 0 – 6.3 ---------- */
blurIn(0.15, "#hook .chip", { dir: 0, y: -30 });
draw(0.3, "#qStroke", 1.0);
tl.fromTo("#qDot", { scale: 0.6, autoAlpha: 0, svgOrigin: "540 955" }, { scale: 1, autoAlpha: 1, svgOrigin: "540 955", duration: 0.6 }, 1.0);
fade(1.0, "#qGlow", 1, 1.0);
tl.to("#qGlow", { scale: 1.12, svgOrigin: "540 660", duration: 1.0, repeat: 3, yoyo: true, ease: "inout" }, 1.6);
blurIn(V(0.32), "#hook .c1", { dir: -1 });
blurIn(V(0.32) + 0.18, "#hook .c2", { dir: 1 });
blurIn(V(2.64), "#hook .timer", { dir: 1 });
tl.fromTo("#timerArc", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.0, ease: "none" }, V(3.68));
blurOut(5.0, "#hook .c1", { dir: -1 }); blurOut(5.05, "#hook .c2", { dir: 1 });
blurOut(5.0, ["#hook .chip", "#hook .timer"], { dir: 0 });
tl.to("#qStroke", { strokeDashoffset: 1, duration: 0.6, ease: "inout" }, 5.0);
fade(5.0, "#qGlow", 0, 0.5);
// titik "?" terbang menjadi matahari
tl.to("#qDot", { attr: { cx: 180, cy: 640, r: 88 }, duration: 1.1, ease: "inout" }, 5.2);

/* ---------- ADEGAN 1 — langit biru ---------- */
camSet("#cam1", 0, 540, 960, 1);
tl.set("#sun1", { autoAlpha: 1 }, 6.28);
tl.set("#qDot", { autoAlpha: 0 }, 6.32);
tl.fromTo("#sun1 > circle:first-child", { scale: 0.6, svgOrigin: "180 640" }, { scale: 1, svgOrigin: "180 640", duration: 1.0 }, 6.28);
tl.to("#sunRays", { rotation: 120, svgOrigin: "180 640", duration: 26, ease: "none" }, 6.3);
tl.fromTo("#sunRays", { scale: 0.7, svgOrigin: "180 640" }, { scale: 1, svgOrigin: "180 640", duration: 0.9 }, 6.3);
blurIn(V(5.6), "#h1 span", { st: 0.22 });
// close-up matahari -> sinar putih -> pelangi
cam("#cam1", 6.4, 330, 660, 1.22, 3.0);
draw(V(7.7), "#beam", 0.7);
photons.forEach((p, i) => {
  tl.fromTo(p, { attr: { cx: 280 }, autoAlpha: 1 }, { attr: { cx: 552 }, duration: 0.9, ease: "none", repeat: 3 }, V(8.2) + i * 0.18);
});
blurIn(V(8.5), "#nWhite", { dir: -1 });
cam("#cam1", 10.6, 650, 680, 1.08, 2.2);
draw(V(9.56), "#spectrum line", 0.7, 0.05);
blurIn(V(10.4), "#nRainbow", { dir: 1 });
// atmosfer & molekul
blurOut(V(11.6), ["#nWhite", "#nRainbow"]);
fade(V(11.6), ["#spectrum", "#beam", "#photons"], 0, 0.5);
cam("#cam1", 13.1, 540, 960, 1.0, 1.4);
tl.fromTo("#earth", { autoAlpha: 0, y: 700 }, { autoAlpha: 1, y: 0, duration: 1.5, ease: "inout" }, V(11.7));
tl.to("#clouds", { x: 60, duration: 18, ease: "none" }, V(11.7));
tl.fromTo(mols, { autoAlpha: 0, scale: 0.7, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, duration: 0.6, stagger: { each: 0.025, from: "random" } }, V(12.6));
mols.forEach((m, i) => tl.to(m, { y: (i % 2 ? 1 : -1) * 10, x: (i % 3 - 1) * 8, duration: 1.4 + (i % 5) * 0.2, repeat: 9, yoyo: true, ease: "inout" }, V(13.4) + (i % 7) * 0.1));
pop(V(13.6), "#hero", { origin: "540 1100", y: 0, s: 0.7 });
cam("#cam1", 15.3, 540, 1100, 1.75, 1.3, { sy: 1180 });
draw(V(14.0), "#hitBeam", 0.55);
blurIn(V(14.64), "#nMol", { dir: 1 });
const ring = t => tl.fromTo("#heroRing", { opacity: 1, scale: 0.8, svgOrigin: "540 1100" }, { opacity: 0, scale: 2.2, svgOrigin: "540 1100", duration: 0.9 }, t);
ring(V(14.5)); ring(V(15.5)); ring(V(19.6)); ring(V(20.5));
blurOut(V(16.6), "#nMol");
// gelombang biru pendek vs merah panjang
blurIn(V(16.9), "#waveCard", { dir: 0, y: 40 });
draw(V(17.2), "#waveB", 1.0);
draw(V(17.8), "#waveR", 1.0);
// dihamburkan ke segala arah -> langit mulai membiru dari molekul
blurOut(V(19.5), "#waveCard", { dir: 0 });
draw(V(19.6), rays, 0.8, 0.03);
tl.fromTo("#bgDay", { "--r": "0px", "--cy": "1180px" }, { "--r": "700px", duration: 2.0, ease: "out" }, V(19.8));
blurIn(V(20.4), "#pBlue", { dir: -1 });
cam("#cam1", 22.5, 540, 1000, 1.0, 1.6);
tl.to("#bgDay", { "--r": "1000px", "--cy": "1060px", duration: 1.6, ease: "inout" }, 22.5);
tl.fromTo(sparks.map(s => s.el), { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%" }, { autoAlpha: 0.95, scale: 1, duration: 0.5, stagger: 0.025 }, 22.7);
draw(V(22.4), "#redRay", 0.6);
blurIn(V(22.84), "#pRed", { dir: 1 });
// hamburan Rayleigh: grafik batang
blurIn(V(23.5), "#rayCard", { dir: 0, y: 40 });
tl.fromTo(["#barB", "#barR"], { scaleY: 0 }, { scaleY: 1, duration: 0.8, stagger: 0.15, ease: "inout" }, V(23.75));
// ke mana pun kamu menatap -> langit biru penuh, cahaya masuk ke mata
blurOut(V(25.65), ["#rayCard", "#pBlue", "#pRed"], { dir: 0 });
fade(V(25.7), ["#rays", "#hitBeam", "#redRay", "#hero"], 0, 0.6);
tl.to("#bgDay", { "--r": "4200px", duration: 1.8, ease: "inout" }, V(25.7));
fade(V(25.7), "#stars", 0, 1.2);
fade(V(25.7), "#b3", 0, 1.2);
tl.to(sparks.map(s => s.el), { autoAlpha: 0.45, duration: 1.2 }, V(26.2));
cam("#cam1", V(25.8), 540, 1120, 1.12, 2.6);
pop(V(26.0), "#eye", { origin: "540 1230", y: 0, s: 0.8 });
fade(V(26.3), "#eyeRays", 1, 0.6);
tl.fromTo(eyeRays, { strokeDashoffset: 0 }, { strokeDashoffset: -2, duration: 4.4, ease: "none" }, V(26.3));
tl.to("#pupil", { attr: { r: 32 }, duration: 0.4, yoyo: true, repeat: 1, ease: "inout" }, V(28.8));
// transisi: kamera menembus pupil -> gelap -> malam
blurOut(V(29.2), "#h1 span", { st: 0.05 });
cam("#cam1", 30.9, 540, 1230, 9, 1.0, { ease: "inout" });
tl.to("#iris", { clipPath: "circle(1300px at 540px 960px)", duration: 0.5, ease: "inout" }, 31.4);
tl.set(["#s1", "#bgDay", "#bgSpace", "#stars"], { autoAlpha: 0 }, 31.92);
tl.set(["#bgNight", "#s2"], { autoAlpha: 1 }, 31.92);
tl.to("#blobs", { opacity: 0.7, duration: 1 }, 31.92);
tl.to("#iris", { autoAlpha: 0, duration: 0.6, ease: "out" }, 31.95);

/* ---------- ADEGAN 2 — kamar begadang ---------- */
camSet("#cam2", 31.92, 540, 1000, 0.86);
cam("#cam2", 31.95, 540, 980, 1.0, 2.2);
tl.to("#mHand", { rotation: 90, svgOrigin: "240 590", duration: 4, ease: "none" }, 32);
tl.to("#steam", { y: -26, opacity: 0.15, duration: 1.4, repeat: 13, ease: "none" }, 32);
blurIn(V(30.72), "#h2 span", { st: 0.2 });
pop(V(32.4), "#battery", { y: 20 });
const flipTo = (n, t) => tl.fromTo(`#pg${n}`, { autoAlpha: 0, rotationX: -110 }, { autoAlpha: 1, rotationX: 0, duration: 0.55, ease: "out" }, t);
const timelapse = t => {
  tl.to("#mHand", { rotation: "+=720", svgOrigin: "240 590", duration: 1.1, ease: "inout" }, t);
  tl.to("#hHand", { rotation: "+=360", svgOrigin: "240 590", duration: 1.1, ease: "inout" }, t);
  tl.to("#winDay", { opacity: 1, duration: 0.35, yoyo: true, repeat: 1, ease: "inout" }, t + 0.1);
  tl.fromTo("#winSun", { attr: { cx: 630 }, opacity: 1 }, { attr: { cx: 960 }, duration: 0.8, ease: "none" }, t + 0.1);
  tl.fromTo("#winSun", { attr: { cy: 800 } }, { attr: { cy: 450 }, duration: 0.4, yoyo: true, repeat: 1, ease: "out" }, t + 0.1);
  tl.set("#winSun", { opacity: 0 }, t + 0.9);
  fade(t + 0.1, "#lampGlow", 0.3, 0.35); fade(t + 0.45, "#lampGlow", 1, 0.35);
};
const battery = (t, level, color) => tl.to("#battery .fill", { scaleX: level, backgroundColor: color, color, duration: 0.7, ease: "inout" }, t);
// hari 1
timelapse(V(33.6));
flipTo(1, V(33.84) + 0.3);
battery(V(33.84), 0.66, "#ffd23d");
cam("#cam2", V(33.84), 540, 1010, 1.15, 1.4);
blurIn(V(34.84), "#c1a", { dir: -1 });
blurIn(V(36.0), "#c1b", { dir: 1 });
tl.to("#browL", { rotation: 14, svgOrigin: "478 980", duration: 0.3 }, V(36.0));
tl.to("#browR", { rotation: -14, svgOrigin: "602 980", duration: 0.3 }, V(36.0));
fade(V(36.0), "#mouthN", 0, 0.2); fade(V(36.0), "#mouthF", 1, 0.2);
pop(V(37.08), "#anger", { origin: "730 860", y: 0, s: 0.7, d: 0.4 });
tl.to("#head", { x: 10, duration: 0.05, repeat: 9, yoyo: true, ease: "none" }, V(37.08));
tl.to("#bgNight", { backgroundColor: "#3a0d2a", duration: 0.2, yoyo: true, repeat: 1 }, V(37.08));
// hari 2: tidur mikro
blurOut(V(37.9), ["#c1a", "#c1b"], { dir: 0 });
fade(V(37.9), "#anger", 0, 0.3);
tl.to(["#browL", "#browR"], { rotation: 0, duration: 0.4 }, V(37.9));
fade(V(37.9), "#mouthF", 0, 0.2); fade(V(37.9), "#mouthN", 1, 0.2);
timelapse(V(37.85));
flipTo(2, V(38.08) + 0.3);
battery(V(38.08), 0.33, "#ff9a3d");
tl.to(["#lidL", "#lidR"], { scaleY: 0.45, duration: 0.6, ease: "inout" }, V(38.6));
fade(V(38.6), "#bags", 0.8, 0.6);
blurIn(V(39.24), "#c2a", { dir: -1 });
tl.fromTo("#zzz", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: -14, duration: 0.8 }, V(39.6));
cam("#cam2", V(39.0), 540, 1030, 1.5, 1.4);
blurOut(V(38.9), "#h2 span", { dir: 0 });
blurIn(V(43.7), "#h2 span", { st: 0.08 });
// kelopak mata menutup layar
const lids = (t, hold, close = 0.3) => {
  tl.to(["#lidL", "#lidR"], { scaleY: 1, duration: close * 0.8, ease: "inout" }, t);
  tl.to("#lidTop", { y: 1070, duration: close, ease: "inout" }, t);
  tl.to("#lidBot", { y: -1010, duration: close, ease: "inout" }, t);
  tl.to(["#lidTop", "#lidBot"], { y: 0, duration: 0.2, ease: "out" }, t + close + hold);
  tl.to(["#lidL", "#lidR"], { scaleY: 0.55, duration: 0.18, ease: "out" }, t + close + hold);
};
lids(V(40.0), 0.85);
blurIn(V(40.2), "#msLabel", { dir: 0, y: 20, d: 0.4 });
blurOut(V(41.15), "#msLabel", { dir: 0, d: 0.2 });
tl.fromTo("#head", { y: 0 }, { y: -16, duration: 0.12, yoyo: true, repeat: 1, ease: "out" }, V(41.18));
lids(V(42.0), 0.3, 0.2);
// hari 3: halusinasi, sulit mikir, imun anjlok
blurOut(V(43.6), "#c2a", { dir: 0 });
fade(V(43.6), "#zzz", 0, 0.4);
cam("#cam2", V(43.6), 540, 1000, 1.12, 1.4);
timelapse(V(43.6));
flipTo(3, V(43.84) + 0.3);
battery(V(43.84), 0.08, "#ff5a4e");
tl.to("#battery", { opacity: 0.35, duration: 0.25, repeat: 13, yoyo: true, ease: "none" }, V(44.6));
tl.to(["#lidL", "#lidR"], { scaleY: 0.68, duration: 0.5 }, V(44.2));
blurIn(V(45.44), "#c3a", { dir: 0, y: 30 });
tl.set("#cam2", { filter: "url(#warp) drop-shadow(0px 0 0 rgba(255,0,90,0)) drop-shadow(0px 0 0 rgba(0,210,255,0))" }, V(45.3));
tl.to("#cam2", { filter: "url(#warp) drop-shadow(9px 0 0 rgba(255,0,90,.55)) drop-shadow(-9px 0 0 rgba(0,210,255,.55))", duration: 0.8, ease: "inout" }, V(45.4));
tl.to("#disp", { attr: { scale: 28 }, duration: 0.9, ease: "inout" }, V(45.4));
tl.to("#turb", { attr: { baseFrequency: "0.012 0.02" }, duration: 6, ease: "none" }, V(45.4));
tl.fromTo(hblobs, { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%" }, { autoAlpha: 0.9, scale: 1, duration: 0.6, stagger: 0.08 }, V(45.44));
hblobs.forEach((b, i) => tl.to(b, { x: (i % 2 ? -1 : 1) * 60, y: (i % 3 ? 1 : -1) * 45, scale: 1.3, duration: 1.1, repeat: 3, yoyo: true, ease: "inout" }, V(45.8) + i * 0.1));
tl.to("#head", { rotation: 5, svgOrigin: "540 1180", duration: 0.6, repeat: 6, yoyo: true, ease: "inout" }, V(45.8));
blurIn(V(46.68), "#c3b", { dir: 0, y: 30 });
tl.to(fog, { opacity: 0.75, duration: 0.8, stagger: 0.1 }, V(46.68));
tl.to(fog, { x: 40, duration: 2.5, ease: "inout", yoyo: true, repeat: 1 }, V(46.9));
blurIn(V(48.24), "#c3c", { dir: 0, y: 30 });
tl.to("#disp", { attr: { scale: 0 }, duration: 0.8, ease: "inout" }, V(49.4));
tl.to([...fog, ...hblobs], { opacity: 0, duration: 0.8, ease: "inout" }, V(49.4));
tl.to("#cam2", { filter: "url(#warp) drop-shadow(0px 0 0 rgba(255,0,90,0)) drop-shadow(0px 0 0 rgba(0,210,255,0))", duration: 0.8 }, V(49.4));
tl.set("#cam2", { filter: "none" }, V(49.4) + 0.85);
// transisi: kamera masuk lewat jendela
blurOut(V(49.85), ["#c3a", "#c3b", "#c3c", "#h2 span"], { dir: 0 });
cam("#cam2", 52.2, 790, 660, 4.2, 1.1);
fade(52.75, "#outro", 1, 0.55);
fade(52.75, "#bgOutro", 1, 0.55);
tl.set(["#s2", "#bgNight"], { autoAlpha: 0 }, 53.35);
tl.to("#blobs", { opacity: 0.35, duration: 1 }, 53);

/* ---------- OUTRO ---------- */
camSet("#cam3", 52.7, 540, 960, 1.3);
cam("#cam3", 52.75, 540, 960, 1.0, 2.0);
tl.to("#cam3", { scale: 1.04, x: 540 - 540 * 1.04, y: 960 - 960 * 1.04, duration: 5, ease: "none" }, 54.8);
tl.fromTo("#oSun", { y: 90 }, { y: 0, duration: 4, ease: "out" }, 52.8);
tl.to("#oSun > circle:first-child", { scale: 1.1, svgOrigin: "860 620", duration: 1.2, repeat: 4, yoyo: true, ease: "inout" }, 53);
tl.fromTo("#oMoon", { y: -60 }, { y: 0, duration: 4, ease: "out" }, 52.8);
tl.to("#oClouds", { x: 70, duration: 7, ease: "none" }, 52.8);
blurIn(V(51.04), "#outro .t1 span", { st: 0.26 });
blurIn(V(52.75), "#outro .t2 span", { st: 0.2 });
pop(V(53.7), "#outro .bed", { y: 30 });
tl.fromTo("#oz1", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: -30, duration: 1.0 }, V(54.0));
tl.fromTo("#oz2", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: -40, duration: 1.0 }, V(54.2));
blurIn(58.0, "#outro .brand", { dir: 0, y: 20 });
tl.to("#cap", { autoAlpha: 0, duration: 0.4 }, 58.3);
tl.set({}, {}, TOTAL);

/* ================= caption karaoke ================= */
const W = WORDS.map(([w, s, e]) => ({ w, s: V(s), e: V(e) }));
const phrases = []; let cur = [];
W.forEach(w => { cur.push(w); if (/[.,!?:]$/.test(w.w) || cur.map(x => x.w).join(" ").length >= 26) { phrases.push(cur); cur = []; } });
if (cur.length) phrases.push(cur);
phrases.forEach((p, i) => { p.start = p[0].s - 0.05; p.end = i < phrases.length - 1 ? Math.min(phrases[i + 1][0].s - 0.05, p[p.length - 1].e + 0.9) : p[p.length - 1].e + 1.2; });
const box = $("#cap .box"); let shown = -1; const ease = CustomEase.get("out");
function renderCap(t) {
  const idx = phrases.findIndex(p => t >= p.start && t < p.end);
  if (idx < 0) { box.style.visibility = "hidden"; shown = -1; return; }
  box.style.visibility = "visible";
  const p = phrases[idx];
  if (idx !== shown) { box.innerHTML = p.map(w => `<span class="w">${w.w}</span>`).join(" "); shown = idx; }
  let now = -1; p.forEach((w, i) => { if (t >= w.s - 0.03) now = i; });
  p.forEach((w, i) => { box.children[i].className = "w" + (i < now ? " on" : i === now ? " now" : ""); });
  const k = ease(Math.min(1, Math.max(0, (t - p.start) / 0.25)));
  box.style.opacity = k; box.style.transform = `translateY(${(1 - k) * 16}px) scale(${0.97 + 0.03 * k})`;
}

/* ================= ikon + API ================= */
async function loadIcons() {
  await Promise.all($$("[data-icon]").map(async el => { const r = await fetch(`/assets/icons/lucide/${el.dataset.icon}.svg`); el.innerHTML = (await r.text()).replace(/<!--.*?-->/s, ""); }));
}
const grainEl = $("#grain");
window.seek = t => {
  tl.time(t, false); renderCap(t);
  const f = Math.floor(t * 24);
  grainEl.style.backgroundImage = grainFrames[f % 4];
  grainEl.style.backgroundPosition = `${(f * 73) % 256}px ${(f * 151) % 256}px`;
};
window.READY = Promise.all([loadIcons(), document.fonts.ready]).then(() => { window.seek(0); return TOTAL; });

if (!/render/.test(location.search)) {
  const fit = () => { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $("#stage").style.transform = `scale(${s})`; $("#stage").style.transformOrigin = "0 0"; };
  fit(); addEventListener("resize", fit);
  const audio = new Audio("audio-final.mp3");
  $("#stage").addEventListener("click", () => { audio.currentTime = 0; audio.play(); const loop = () => { window.seek(audio.currentTime); if (!audio.paused) requestAnimationFrame(loop); }; loop(); });
}
