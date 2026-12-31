/* Video "Kenapa langit biru? / Tidak tidur 3 hari?" — 60 detik, 1080x1920, versi 3D (Three.js + GSAP).
   Satu gsap.timeline (paused) menggerakkan kamera 3D, objek, lampu, dan UI. Tiap frame = fungsi tl.time()
   (deterministik), jadi bisa di-seek & dirender per frame. V(t): waktu kata di VO mentah -> waktu di video. */
gsap.registerPlugin(CustomEase);
CustomEase.create("out", "0.23,1,0.32,1");
CustomEase.create("inout", "0.77,0,0.175,1");

const TOTAL = 60;
const off = t => (t < 4.6 ? 0.6 : t < 29.7 ? 1.4 : t < 50.1 ? 2.4 : 3.2);
const V = t => +(t + off(t)).toFixed(3);
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(11);
const T = THREE, v3 = (x, y, z) => new T.Vector3(x, y, z);
const appliers = [];  // dijalankan tiap frame setelah tl.time()

/* ================= renderer ================= */
const renderer = new T.WebGLRenderer({ canvas: $("#gl"), antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(40, 1080 / 1920, 0.05, 300);
const look = v3(0, 0, 0), roll = { z: 0 };

/* ================= helper ================= */
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
const glowTex = canvasTex(256, 256, g => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.22, "rgba(255,255,255,.55)"); r.addColorStop(0.5, "rgba(255,255,255,.15)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
const glow = (color, size, op = 1) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.set(size, size, 1); return s; };
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: o.t ?? false, opacity: o.op ?? 1, map: o.map ?? null, side: o.side ?? T.FrontSide });
const mesh = (geo, mat, p = [0, 0, 0], parent, o = {}) => { const m = new T.Mesh(geo, mat); m.position.set(...p); if (o.rot) m.rotation.set(...o.rot); if (o.sc) m.scale.set(...o.sc); m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; parent && parent.add(m); return m; };
const box = (w, h, d, mat, p, parent, o) => mesh(new T.BoxGeometry(w, h, d), mat, p, parent, o);
const ball = (r, mat, p, parent, o = {}) => mesh(new T.SphereGeometry(r, o.ws ?? 48, o.hs ?? 32, 0, Math.PI * 2, 0, o.th ?? Math.PI), mat, p, parent, o);
// tabung cahaya yang "menggambar" dirinya (drawRange dari proxy P.p 0..1)
function tube(curve, radius, color, o = {}) {
  const seg = o.seg ?? 120, rs = 10, g = new T.Group();
  const geo = new T.TubeGeometry(curve, seg, radius, rs, false);
  const mat = new T.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 1, map: o.map ?? null });
  g.add(new T.Mesh(geo, mat));
  let gm = null;
  if (o.glow) { gm = new T.Mesh(new T.TubeGeometry(curve, seg, o.glow, rs, false), new T.MeshBasicMaterial({ color, transparent: true, opacity: o.glowOp ?? 0.28, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); g.add(gm); }
  const P = { p: o.p ?? 0 };
  appliers.push(() => { const n = Math.round(P.p * seg) * rs * 6; geo.setDrawRange(0, n); gm && gm.geometry.setDrawRange(0, n); g.visible = P.p > 0.001; });
  return { g, P, mat, gmat: gm && gm.material };
}
function vnoise(seed) {
  const r = rng(seed), N = 256, p = new Float32Array(N * N); for (let i = 0; i < N * N; i++) p[i] = r();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = t => t * t * (3 - 2 * t);
    const A = p[(yi & 255) * N + (xi & 255)], B = p[(yi & 255) * N + ((xi + 1) & 255)], C = p[((yi + 1) & 255) * N + (xi & 255)], D = p[((yi + 1) & 255) * N + ((xi + 1) & 255)];
    const u = s(xf), v = s(yf); return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v; };
}
const fbm = (n, x, y, o = 5) => { let a = 0, f = 1, w = 0.5; for (let i = 0; i < o; i++) { a += n(x * f, y * f) * w; f *= 2; w *= 0.5; } return a; };
const textTex = (txt, o = {}) => canvasTex(o.w ?? 256, o.h ?? 256, (g, w, h) => { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); } g.fillStyle = o.color ?? "#fff"; g.font = `${o.size ?? 200}px ${o.font ?? "Archivo"}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + (o.dy ?? 10)); });

/* ================= dunia: HOOK + LANGIT ================= */
const skyW = new T.Group(); scene.add(skyW);
const hemi = new T.HemisphereLight(0x9fd0ff, 0x1a2040, 0.9); scene.add(hemi);
const sunLight = new T.DirectionalLight(0xfff0d8, 2.4); sunLight.position.set(-6, 9, 6); scene.add(sunLight);
const SUN = v3(-1.6, 5.2, -1), PRISM = v3(0.45, 5.2, -1), HERO = v3(0, 2.6, 2), EYE = v3(0, 1.75, 3.9);

// "?" 3D: tabung emas + bola (bola kemudian terbang menjadi matahari)
const qG = new T.Group(); qG.position.set(0, 0, 4); skyW.add(qG);
const qCurve = new T.CatmullRomCurve3([v3(-0.82, 4.45, 0), v3(-0.62, 5.05, 0), v3(0, 5.32, 0), v3(0.62, 5.05, 0), v3(0.8, 4.5, 0), v3(0.5, 4.0, 0), v3(0.06, 3.75, 0), v3(0, 3.55, 0)]);
const qMat = std(0xffb41f, { r: 0.22, m: 0.55, e: 0x7a3a00, ei: 0.35 });
const qGeo = new T.TubeGeometry(qCurve, 160, 0.24, 24, false), qMesh = new T.Mesh(qGeo, qMat); qG.add(qMesh);
const qCap = ball(0.24, qMat, [-0.82, 4.45, 0], qG), qCap2 = ball(0.24, qMat, [0, 3.55, 0], qG);
const qP = { p: 0 };
appliers.push(() => { qMesh.geometry.setDrawRange(0, Math.round(qP.p * 160) * 24 * 6); qCap.visible = qP.p > 0.01; qCap2.visible = qP.p > 0.98; });
const qGlow = glow(0xffc04d, 6, 0); qGlow.position.set(0, 4.4, -0.5); qG.add(qGlow);
const sunSurf = canvasTex(512, 256, (g, w, h) => { const n = vnoise(5); const img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(n, x / 28, y / 28, 4); const i = (y * w + x) * 4; img.data[i] = 255; img.data[i + 1] = 150 + v * 100; img.data[i + 2] = 20 + v * 60; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); });
const sunMat = new T.MeshBasicMaterial({ map: sunSurf, toneMapped: false });
const dot = ball(0.26, sunMat, [0, 3.2, 4], skyW);
// matahari
const sunG = new T.Group(); sunG.position.copy(SUN); skyW.add(sunG);
ball(0.8, sunMat, [0, 0, 0], sunG, { cast: false });
const sunGlow1 = glow(0xffd25a, 3.2, 0.9), sunGlow2 = glow(0xff9a1a, 6.5, 0.45); sunG.add(sunGlow1, sunGlow2);
const raysTex = canvasTex(512, 512, g => { g.translate(256, 256); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const gr = g.createLinearGradient(0, 0, 0, -250); gr.addColorStop(0, "rgba(255,220,120,.9)"); gr.addColorStop(1, "rgba(255,180,60,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, i % 2 ? -200 : -250); g.lineTo(14, 0); g.fill(); } });
const sunRays = new T.Sprite(new T.SpriteMaterial({ map: raysTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); sunRays.scale.set(3.4, 3.4, 1); sunG.add(sunRays);
const sunPt = new T.PointLight(0xffc070, 1.2, 14); sunG.add(sunPt);
// prisma kaca + sinar putih + pelangi
const prism = new T.Group(); prism.position.copy(PRISM); skyW.add(prism);
const prGeo = new T.CylinderGeometry(0.42, 0.42, 0.9, 3); prGeo.rotateX(Math.PI / 2);
mesh(prGeo, new T.MeshStandardMaterial({ color: 0xd6ecff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false }), [0, 0, 0], prism, { cast: false });
const prEdge = new T.LineSegments(new T.EdgesGeometry(prGeo), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); prism.add(prEdge);
const beam = tube(new T.LineCurve3(v3(SUN.x + 0.75, SUN.y, SUN.z), v3(PRISM.x - 0.2, PRISM.y, PRISM.z)), 0.06, 0xffffff, { glow: 0.16, seg: 40 }); skyW.add(beam.g);
const SPEC = [0xff4d4d, 0xff9a3d, 0xffd23d, 0x4cd964, 0x3da5ff, 0x3d5bff, 0x9b5cff];
const spectrum = SPEC.map((c, i) => { const tb = tube(new T.LineCurve3(v3(PRISM.x + 0.3, PRISM.y - 0.02 * (i - 3), PRISM.z), v3(3.9, 3.9 + i * 0.38, PRISM.z - 1.0 + i * 0.2)), 0.05, c, { glow: 0.13, seg: 40 }); skyW.add(tb.g); return tb; });
const photons = [0, 1, 2, 3, 4].map(() => { const s = glow(0xffffff, 0.5, 0); skyW.add(s); s.position.copy(SUN); return s; });
// Bumi + awan + atmosfer bercahaya (fresnel)
const earthG = new T.Group(); earthG.position.set(0, -14.2, -3); skyW.add(earthG);
const earthTex = canvasTex(1024, 512, (g, w, h) => { const n = vnoise(21), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(n, x / 90, y / 90, 5), i = (y * w + x) * 4, land = v > 0.52;
    const d = (v - 0.52) * 4; img.data[i] = land ? 40 + d * 90 : 20 + v * 30; img.data[i + 1] = land ? 150 + d * 60 : 80 + v * 60; img.data[i + 2] = land ? 70 : 170 + v * 60; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); });
const earth = ball(15, std(0xffffff, { map: earthTex, r: 0.75 }), [0, 0, 0], earthG, { ws: 128, hs: 64, rot: [-Math.PI / 2, 0, 0], cast: false });
const cloudTex = canvasTex(1024, 512, (g, w, h) => { const n = vnoise(33), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(n, x / 60, y / 40, 5), i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.max(0, (v - 0.58) * 600); }
  g.putImageData(img, 0, 0); });
const cloudPivot = new T.Group(); earthG.add(cloudPivot);
ball(15.12, std(0xffffff, { map: cloudTex, t: true, r: 0.9 }), [0, 0, 0], cloudPivot, { ws: 128, hs: 64, rot: [-Math.PI / 2, 0, 0], cast: false });
const atmoMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(0x6cc4ff) }, k: { value: 0.75 } },
  vertexShader: "varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); p = mv.xyz; gl_Position = projectionMatrix*mv; }",
  fragmentShader: "uniform vec3 c; uniform float k; varying vec3 n; varying vec3 p; void main(){ float f = pow(1.-abs(dot(normalize(-p), n)), 4.5); gl_FragColor = vec4(c*k, f); }" });
ball(15.9, atmoMat, [0, 0, 0], earthG, { ws: 128, hs: 64, cast: false });
// molekul udara: pasangan bola mengilap
const molMat = std(0x9ec8ff, { r: 0.25, m: 0.15, t: true, op: 0 });
const molGeo = new T.SphereGeometry(0.075, 24, 16);
const mols = [];
for (let i = 0; i < 46; i++) {
  let x, y, z; do { x = -3 + R() * 6; y = 1.25 + R() * 3.2; z = -3.5 + R() * 5.0; } while (v3(x, y, z).distanceTo(HERO) < 0.9);
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(R() * 3, R() * 3, R() * 3);
  mesh(molGeo, molMat, [-0.065, 0, 0], g, { cast: false }); mesh(molGeo, molMat, [0.065, 0, 0], g, { cast: false });
  skyW.add(g); mols.push(g);
}
const heroG = new T.Group(); heroG.position.copy(HERO); skyW.add(heroG);
const heroMat = std(0xd8ebff, { r: 0.15, m: 0.1, e: 0x2a5ab0, ei: 0.35, t: true, op: 0 });
ball(0.14, heroMat, [-0.12, 0, 0], heroG, { cast: false }); ball(0.14, heroMat, [0.12, 0, 0], heroG, { cast: false });
const ringTex = canvasTex(256, 256, g => { g.strokeStyle = "#fff"; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke(); });
const heroRing = new T.Sprite(new T.SpriteMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); heroRing.position.copy(HERO); skyW.add(heroRing);
const heroGlow = glow(0x9fd4ff, 1.6, 0); heroGlow.position.copy(HERO); skyW.add(heroGlow);
// sinar datang, hamburan biru bergelombang (3D, ke segala arah), merah lurus
const hit = tube(new T.LineCurve3(v3(SUN.x + 0.5, SUN.y - 0.45, SUN.z + 0.3), HERO.clone()), 0.035, 0xffffff, { glow: 0.1, seg: 40 }); skyW.add(hit.g);
const dirIn = HERO.clone().sub(SUN).normalize();
const rays = [];
for (let i = 0; i < 22; i++) {
  const y = 1 - (i + 0.5) / 22 * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996, d = v3(Math.cos(th) * rr, y, Math.sin(th) * rr);
  const u = v3(0, 1, 0).cross(d).normalize(); if (u.lengthSq() < 0.01) u.set(1, 0, 0);
  const L = 1.6 + (i % 3) * 0.6, pts = [];
  for (let s = 0.25; s <= L; s += 0.05) pts.push(HERO.clone().addScaledVector(d, s).addScaledVector(u, Math.sin(s * 14) * 0.05));
  const tb = tube(new T.CatmullRomCurve3(pts), 0.022, 0x4fb3ff, { glow: 0.07, glowOp: 0.35, seg: 140 }); skyW.add(tb.g); rays.push(tb);
}
const red = tube(new T.LineCurve3(HERO.clone().addScaledVector(dirIn, 0.25), HERO.clone().addScaledVector(dirIn, 3.6)), 0.03, 0xff5a4e, { glow: 0.09, seg: 40 }); skyW.add(red.g);
// percik cahaya biru di seluruh langit (urut dari dekat molekul)
const spk = []; for (let i = 0; i < 420; i++) spk.push([-5 + R() * 10, 0.8 + R() * 9, -6 + R() * 9]);
spk.sort((a, b) => v3(...a).distanceTo(HERO) - v3(...b).distanceTo(HERO));
const spGeo = new T.BufferGeometry(); spGeo.setAttribute("position", new T.Float32BufferAttribute(spk.flat(), 3));
const spMat = new T.PointsMaterial({ map: glowTex, color: 0xa8dcff, size: 0.16, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
const sparks = new T.Points(spGeo, spMat); skyW.add(sparks);
const spP = { n: 0 }; appliers.push(() => spGeo.setDrawRange(0, Math.round(spP.n)));
// mata 3D (bola mata menatap kamera) + aliran cahaya biru
const irisTex = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = "#f4f6fb"; g.fillRect(0, 0, w, h);
  const cx = w * 0.25, cy = h * 0.5, ri = 66; const gr = g.createRadialGradient(cx, cy, 10, cx, cy, ri); gr.addColorStop(0, "#9fe0ff"); gr.addColorStop(0.55, "#2f8cff"); gr.addColorStop(1, "#0b3b9e");
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, ri, ri, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); g.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); g.stroke(); }
  g.fillStyle = "#03020a"; g.beginPath(); g.arc(cx, cy, 27, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(200,80,80,.25)"; g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); const x0 = cx + 260 + i * 30; g.moveTo(x0, 60 + i * 20); g.quadraticCurveTo(x0 - 80, cy, cx + 110, cy + (i - 7) * 10); g.stroke(); } });
const eyeG = new T.Group(); eyeG.position.copy(EYE); skyW.add(eyeG);
const eyeBall = ball(0.5, std(0xffffff, { map: irisTex, r: 0.12 }), [0, 0, 0], eyeG, { ws: 96, hs: 64, cast: false });
const eyeHi = glow(0xffffff, 0.22, 0.9); eyeHi.position.set(0.12, 0.14, 0.5); eyeG.add(eyeHi);
const dashTex = canvasTex(128, 8, g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 8); }, false); dashTex.wrapS = T.RepeatWrapping; dashTex.repeat.set(10, 1);
const eyeRays = [];
for (let i = 0; i < 10; i++) {
  const a = v3(-2.6 + i * 0.58, 5.2 + Math.abs(i - 4.5) * 0.35, -2 + (i % 3)), b = EYE.clone().add(v3((i - 4.5) * 0.03, 0.15, 0));
  const tb = tube(new T.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(v3(0, 0.4, 0)), b]), 0.025, 0xeaf7ff, { seg: 60, map: dashTex, glow: 0.06, glowOp: 0.18 }); skyW.add(tb.g); eyeRays.push(tb);
}
appliers.push(() => { eyeG.lookAt(camera.position); });

/* ================= dunia: KAMAR (3D clay) ================= */
const X0 = 100, room = new T.Group(); room.position.set(X0, 0, 0); room.visible = false; scene.add(room);
const amb = new T.HemisphereLight(0xd8d0ff, 0x140f30, 0.25); amb.visible = false; scene.add(amb);
const lamp = new T.SpotLight(0xffc27a, 3.2, 9, 0.95, 0.6, 1.2); lamp.position.set(X0 - 1.2, 2.15, 0.45); lamp.target.position.set(X0 - 0.2, 1.1, 0.1);
lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; lamp.visible = false; scene.add(lamp, lamp.target);
const faceL = new T.PointLight(0xffb88a, 2.0, 6); faceL.position.set(X0 + 0.8, 3.0, 2.2); faceL.visible = false; scene.add(faceL);
const screenL = new T.PointLight(0x7cc8ff, 1.6, 3.2); screenL.position.set(X0, 1.85, 0.35); screenL.visible = false; scene.add(screenL);
const dayL = new T.DirectionalLight(0xfff2d8, 0); dayL.position.set(X0 + 2, 5, -8); dayL.target.position.set(X0, 1, 0); dayL.visible = false; scene.add(dayL, dayL.target);
const moonL = new T.DirectionalLight(0x9aa8ff, 0.5); moonL.position.set(X0 + 2, 4, -6); moonL.target.position.set(X0, 1, 0); moonL.visible = false; scene.add(moonL, moonL.target);
const dotsTex = canvasTex(128, 128, g => { g.fillStyle = "#2c2575"; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(255,255,255,.07)"; for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }); dotsTex.wrapS = dotsTex.wrapT = T.RepeatWrapping; dotsTex.repeat.set(14, 9);
mesh(new T.PlaneGeometry(14, 9), std(0xffffff, { map: dotsTex, r: 0.9 }), [0, 4.5, -2.2], room, { cast: false });
mesh(new T.PlaneGeometry(14, 9), std(0x231d63, { r: 0.9 }), [-3.4, 4.5, 2], room, { rot: [0, Math.PI / 2, 0], cast: false });
mesh(new T.PlaneGeometry(14, 14), std(0x1a1446, { r: 0.85 }), [0, 0, 2], room, { rot: [-Math.PI / 2, 0, 0], cast: false });
box(14, 0.22, 0.08, std(0x3b3299), [0, 0.11, -2.16], room);
// jendela: langit malam / siang (time-lapse)
const winTex = (day) => canvasTex(512, 576, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); if (day) { gr.addColorStop(0, "#2f8cff"); gr.addColorStop(1, "#cdeaff"); } else { gr.addColorStop(0, "#0b1040"); gr.addColorStop(1, "#2b2f7a"); } g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (!day) { const r = rng(4); g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.5, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(380, 130, 52, 0, 7); g.fill(); g.fillStyle = "#141a52"; g.beginPath(); g.arc(404, 112, 46, 0, 7); g.fill(); }
  else { g.fillStyle = "#fff"; g.globalAlpha = 0.85; for (const [x, y, ww] of [[60, 380, 180], [300, 300, 150]]) { g.beginPath(); g.roundRect(x, y, ww, 40, 20); g.fill(); } } });
const WIN = v3(1.15, 3.45, -2.17);
const winG = new T.Group(); winG.position.copy(WIN); room.add(winG);
mesh(new T.PlaneGeometry(1.6, 1.8), new T.MeshBasicMaterial({ map: winTex(false), toneMapped: false }), [0, 0, 0], winG, { cast: false, recv: false });
const winDayMat = new T.MeshBasicMaterial({ map: winTex(true), toneMapped: false, transparent: true, opacity: 0 });
mesh(new T.PlaneGeometry(1.6, 1.8), winDayMat, [0, 0, 0.005], winG, { cast: false, recv: false });
const winSun = glow(0xffd25a, 0.6, 0); winSun.position.set(-0.7, -0.6, 0.02); winG.add(winSun);
const frameM = std(0xe9e2ff, { r: 0.5 });
for (const [w, h, x, y] of [[1.8, 0.12, 0, 0.96], [1.8, 0.12, 0, -0.96], [0.12, 2.04, -0.86, 0], [0.12, 2.04, 0.86, 0], [0.06, 1.8, 0, 0], [1.6, 0.06, 0, 0]]) box(w, h, 0.14, frameM, [x, y, 0.06], winG);
box(2.0, 0.08, 0.3, frameM, [0, -1.04, 0.14], winG);
const curtM = std(0x6a4cff, { r: 0.8 });
for (let i = 0; i < 4; i++) { mesh(new T.CylinderGeometry(0.11, 0.13, 2.5, 24), curtM, [-1.12 + i * 0.13, -0.15, 0.22 + (i % 2) * 0.05], winG); mesh(new T.CylinderGeometry(0.11, 0.13, 2.5, 24), curtM, [0.73 + i * 0.13, -0.15, 0.22 + (i % 2) * 0.05], winG); }
mesh(new T.CylinderGeometry(0.035, 0.035, 2.8, 12), std(0xd9ceff, { m: 0.6, r: 0.3 }), [0, 1.12, 0.26], winG, { rot: [0, 0, Math.PI / 2] });
// jam dinding
const clockFace = canvasTex(512, 512, g => { g.fillStyle = "#f7f4ff"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.strokeStyle = "#0d1b2a"; g.lineCap = "round";
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 14 : 34; g.lineWidth = i % 5 ? 5 : 12; g.beginPath(); g.moveTo(256 + Math.cos(a) * 228, 256 + Math.sin(a) * 228); g.lineTo(256 + Math.cos(a) * (228 - L), 256 + Math.sin(a) * (228 - L)); g.stroke(); } });
const clockG = new T.Group(); clockG.position.set(-1.25, 3.95, -2.12); room.add(clockG);
mesh(new T.CylinderGeometry(0.56, 0.56, 0.12, 64), std(0x3b2f9e, { r: 0.4, m: 0.2 }), [0, 0, 0], clockG, { rot: [Math.PI / 2, 0, 0] });
mesh(new T.CircleGeometry(0.5, 64), std(0xffffff, { map: clockFace, r: 0.4 }), [0, 0, 0.065], clockG);
const hHand = new T.Group(), mHand = new T.Group(); hHand.position.z = 0.08; mHand.position.z = 0.09; clockG.add(hHand, mHand);
box(0.06, 0.26, 0.02, std(0x0d1b2a), [0, 0.12, 0], hHand); box(0.035, 0.4, 0.02, std(0xff5a4e), [0, 0.19, 0], mHand);
ball(0.045, std(0x0d1b2a), [0, 0, 0.1], clockG);
// kalender sobek
const calG = new T.Group(); calG.position.set(-1.25, 2.6, -2.12); room.add(calG);
box(0.95, 1.05, 0.06, std(0xffffff, { r: 0.6 }), [0, 0, 0], calG);
box(0.95, 0.24, 0.08, std(0xf0483e, { r: 0.5 }), [0, 0.41, 0.01], calG);
mesh(new T.PlaneGeometry(0.6, 0.16), new T.MeshBasicMaterial({ map: textTex("HARI", { w: 256, h: 64, size: 44, dy: 4 }), transparent: true }), [0, 0.41, 0.055], calG, { cast: false });
const pages = ["?", "1", "2", "3"].map((txt, i) => { const piv = new T.Group(); piv.position.set(0, 0.29, 0.035 + i * 0.004); calG.add(piv);
  mesh(new T.PlaneGeometry(0.9, 0.78), new T.MeshStandardMaterial({ map: textTex(txt, { bg: "#ffffff", color: "#0d1b2a", size: 190 }), roughness: 0.7, side: T.DoubleSide }), [0, -0.39, 0], piv, { cast: false });
  piv.visible = i === 0; return piv; });
// meja, laptop, lampu, cangkir
const wood = std(0x8a5e45, { r: 0.6 });
box(3.6, 0.14, 1.5, wood, [0, 1.15, 0.4], room);
box(3.6, 1.1, 0.1, std(0x4a2f22, { r: 0.8 }), [0, 0.55, 1.12], room);
const lap = std(0xcfd8ea, { r: 0.35, m: 0.5 });
box(1.15, 0.05, 0.75, lap, [0, 1.245, 0.45], room);
const lid = new T.Group(); lid.position.set(0, 1.27, 0.8); lid.rotation.x = 0.3; room.add(lid);
box(1.15, 0.62, 0.04, lap, [0, 0.31, 0], lid);
mesh(new T.PlaneGeometry(1.05, 0.54), new T.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false }), [0, 0.31, -0.025], lid, { rot: [0, Math.PI, 0], cast: false });
mesh(new T.CircleGeometry(0.07, 32), std(0xaab6cf, { m: 0.6, r: 0.3 }), [0, 0.33, 0.022], lid, { cast: false });
const lampM = std(0xe7e2ff, { r: 0.4, m: 0.2 });
mesh(new T.CylinderGeometry(0.22, 0.26, 0.06, 32), lampM, [-1.35, 1.25, 0.35], room);
mesh(new T.CylinderGeometry(0.03, 0.03, 0.8, 12), lampM, [-1.35, 1.64, 0.35], room);
mesh(new T.ConeGeometry(0.3, 0.36, 32, 1, true), std(0xffd45e, { r: 0.5, e: 0xffa020, ei: 0.5, side: T.DoubleSide }), [-1.22, 2.08, 0.38], room, { rot: [0, 0, 0.55] });
const lampGlow = glow(0xffc06a, 1.8, 0.65); lampGlow.position.set(-1.15, 1.95, 0.42); room.add(lampGlow);
const mugM = std(0xff6f61, { r: 0.35 });
mesh(new T.CylinderGeometry(0.16, 0.14, 0.32, 32), mugM, [1.25, 1.38, 0.45], room);
mesh(new T.TorusGeometry(0.09, 0.028, 12, 32), mugM, [1.43, 1.38, 0.45], room, { rot: [0, 0, 0] });
const steam = [0, 1].map(i => { const s = glow(0xffffff, 0.35, 0); s.position.set(1.22 + i * 0.08, 1.6, 0.45); room.add(s); return s; });
// tokoh (clay)
const skin = std(0xffb985, { r: 0.55 }), hood = std(0x6a4cff, { r: 0.75 }), hairM = std(0x150c1e, { r: 0.5 });
const body = mesh(new T.CapsuleGeometry(0.66, 0.5, 12, 32), hood, [0, 1.42, -0.75], room, { sc: [1.18, 1, 0.82] });
mesh(new T.TorusGeometry(0.3, 0.07, 16, 48), std(0x5137d8, { r: 0.8 }), [0, 2.05, -0.62], room, { rot: [Math.PI / 2.4, 0, 0] });
const arm = (a, b) => { const d = b.clone().sub(a), L = d.length(), m = mesh(new T.CapsuleGeometry(0.15, L, 8, 24), hood, [0, 0, 0], room); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); return m; };
arm(v3(-0.68, 1.85, -0.7), v3(-0.36, 1.33, 0.25)); arm(v3(0.68, 1.85, -0.7), v3(0.36, 1.33, 0.25));
const hands = [ball(0.14, skin, [-0.34, 1.33, 0.32], room), ball(0.14, skin, [0.34, 1.33, 0.32], room)];
const headG = new T.Group(); headG.position.set(0, 2.5, -0.7); room.add(headG);
ball(0.62, skin, [0, 0, 0], headG);
ball(0.14, skin, [-0.6, -0.02, 0], headG); ball(0.14, skin, [0.6, -0.02, 0], headG);
ball(0.66, hairM, [0, 0.06, -0.04], headG, { th: Math.PI * 0.4 });
ball(0.42, hairM, [0.08, 0.36, 0.3], headG, { sc: [1.25, 0.42, 0.6], rot: [0.35, 0, -0.18] });
const eyes = [-1, 1].map(sx => { const g = new T.Group(); g.position.set(sx * 0.22, 0.03, 0.52); g.scale.set(1, 1.1, 0.6); headG.add(g);
  ball(0.14, std(0xffffff, { r: 0.15 }), [0, 0, 0], g, { cast: false });
  ball(0.075, std(0x0d1b2a, { r: 0.1 }), [0.01, -0.02, 0.105], g, { cast: false, sc: [1, 1, 0.6] });
  ball(0.025, new T.MeshBasicMaterial({ color: 0xffffff }), [0.04, 0.02, 0.15], g, { cast: false });
  const lidM = ball(0.152, std(0xeeb07a, { r: 0.55 }), [0, 0, 0], g, { th: Math.PI / 2, cast: false }); lidM.rotation.x = -1.45;
  return { g, lid: lidM }; });
const lids3 = eyes.map(e => e.lid.rotation);
const brows = [-1, 1].map(sx => box(0.26, 0.05, 0.05, hairM, [sx * 0.22, 0.26, 0.56], headG, { cast: false }));
const mouthN = mesh(new T.TorusGeometry(0.11, 0.022, 12, 32, Math.PI), std(0x7a3b2a), [0, -0.24, 0.57], headG, { rot: [0, 0, Math.PI], cast: false });
const mouthF = mesh(new T.TorusGeometry(0.11, 0.022, 12, 32, Math.PI), std(0x7a3b2a), [0, -0.33, 0.56], headG, { cast: false }); mouthF.visible = false;
const cheekM = std(0xff8a8a, { t: true, op: 0.5 });
ball(0.09, cheekM, [-0.37, -0.12, 0.47], headG, { sc: [1, 1, 0.35], cast: false }); ball(0.09, cheekM, [0.37, -0.12, 0.47], headG, { sc: [1, 1, 0.35], cast: false });
const bagM = std(0x8a5cc8, { t: true, op: 0 });
[-1, 1].forEach(sx => mesh(new T.TorusGeometry(0.09, 0.016, 8, 24, Math.PI), bagM, [sx * 0.22, -0.13, 0.57], headG, { rot: [0, 0, Math.PI], cast: false }));
const angerTex = canvasTex(256, 256, g => { g.strokeStyle = "#ff4b3e"; g.lineWidth = 26; g.lineCap = "round"; for (const [a, b, c, d] of [[70, 40, 110, 100], [186, 40, 146, 100], [70, 216, 110, 156], [186, 216, 146, 156]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(128, 128, c, d); g.stroke(); } });
const anger = new T.Sprite(new T.SpriteMaterial({ map: angerTex, transparent: true, opacity: 0, depthWrite: false })); anger.position.set(0.62, 0.62, 0.35); anger.scale.set(0.45, 0.45, 1); headG.add(anger);
const zTex = textTex("Z", { size: 200 });
const zz = [0, 1, 2].map(i => { const s = new T.Sprite(new T.SpriteMaterial({ map: zTex, transparent: true, opacity: 0, depthWrite: false })); const k = 0.34 - i * 0.07; s.scale.set(k, k, 1); s.position.set(0.75 + i * 0.22, 0.55 + i * 0.25, 0.2); headG.add(s); return s; });
const halMats = [0xff5ac8, 0x4cd964, 0xffd23d, 0x3da5ff, 0x9b5cff, 0xff9a3d].map(c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8, roughness: 0.2, transparent: true, opacity: 0 }));
const hal = halMats.map((m, i) => { const b = ball(0.12 + (i % 3) * 0.05, m, [0, 0, 0], room, { cast: false }); return b; });
const halP = { a: 0 };
appliers.push(() => hal.forEach((b, i) => { const a = halP.a + i * (Math.PI * 2 / 6); b.position.set(Math.cos(a) * 1.05, 2.55 + Math.sin(a * 1.7 + i) * 0.35, -0.7 + Math.sin(a) * 0.7); }));
const fogs = [[-0.3, 3.15, -0.4, 1.3], [0.35, 3.05, -0.3, 1.1], [0, 3.35, -0.5, 1.5]].map(([x, y, z, s]) => { const f = glow(0xdfe6ff, s, 0); f.material.blending = T.NormalBlending; f.position.set(x, y, z); room.add(f); return f; });

/* ================= dunia: OUTRO ================= */
const X2 = 200, outW = new T.Group(); outW.visible = false; scene.add(outW);
const oSun = new T.Group(); oSun.position.set(X2 + 1.55, 2.2, 0); outW.add(oSun);
ball(0.55, sunMat, [0, 0, 0], oSun, { cast: false }); oSun.add(glow(0xffd25a, 2.4, 0.9), glow(0xff9a1a, 4.6, 0.4));
const moonTex = canvasTex(512, 256, (g, w, h) => { const n = vnoise(9), img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 200 + fbm(n, x / 20, y / 20, 4) * 55, i = (y * w + x) * 4; img.data[i] = v; img.data[i + 1] = v - 6; img.data[i + 2] = v - 20; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); const r = rng(3); for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(120,110,90,.35)"; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); g.fill(); } });
const oMoon = new T.Group(); oMoon.position.set(X2 - 1.75, 0.55, 0); outW.add(oMoon);
const moonBall = ball(0.42, std(0xffffff, { map: moonTex, r: 0.9 }), [0, 0, 0], oMoon, { cast: false }); oMoon.add(glow(0xfff3cf, 2.0, 0.25));
const outL = new T.DirectionalLight(0xffffff, 0); outL.position.set(X2 + 3, 1.5, -2.5); outL.target.position.set(X2 - 1.75, 0.55, 0); scene.add(outL, outL.target);

/* ================= grain ================= */
const grainFrames = [0, 1, 2, 3].map(k => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), img = g.createImageData(256, 256), r = rng(100 + k); for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); return `url(${c.toDataURL()})`; });
// 2D: bintang latar, gelombang kartu, bintang outro
const NS = "http://www.w3.org/2000/svg", mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
for (let i = 0; i < 90; i++) mk("circle", { cx: R() * 1080, cy: R() * 1450, r: 1.2 + R() * 3, fill: "#fff", opacity: 0.25 + R() * 0.65 }, $("#stars"));
for (let i = 0; i < 40; i++) mk("circle", { cx: R() * 1080, cy: 990 + R() * 900, r: 1.2 + R() * 2.6, opacity: 0.3 + R() * 0.6 }, $("#oStars"));
const wave = (yc, amp, wl) => { let d = `M46 ${yc}`; for (let x = 46; x <= 874; x += 4) d += ` L${x} ${(yc + Math.sin(((x - 46) / wl) * Math.PI * 2) * amp).toFixed(1)}`; return d; };
$("#waveB").setAttribute("d", wave(140, 40, 68)); $("#waveR").setAttribute("d", wave(312, 40, 270));

/* ================= timeline ================= */
const tl = gsap.timeline({ paused: true, defaults: { ease: "out", duration: 0.7 } });
const blurIn = (t, el, o = {}) => tl.fromTo(el, { autoAlpha: 0, x: (o.dir ?? -1) * 80, y: o.y ?? 0, filter: "blur(16px)" }, { autoAlpha: 1, x: 0, y: 0, filter: "blur(0px)", duration: o.d ?? 0.6, stagger: o.st ?? 0.08, ease: "out" }, t);
const blurOut = (t, el, o = {}) => tl.to(el, { autoAlpha: 0, x: (o.dir ?? 1) * 80, filter: "blur(16px)", duration: o.d ?? 0.4, stagger: o.st ?? 0.03, ease: "out" }, t);
const draw = (t, el, d = 0.6, st = 0) => tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, stagger: st, ease: "inout" }, t);
const fade = (t, el, a, d = 0.8) => tl.to(el, { autoAlpha: a, duration: d, ease: "inout" }, t);
const grow = (t, tb, d = 0.7, st = 0) => tl.fromTo((Array.isArray(tb) ? tb : [tb]).map(x => x.P), { p: 0 }, { p: 1, duration: d, stagger: st, ease: "inout" }, t);
const opa = (t, mats, op, d = 0.6) => tl.to(mats, { opacity: op, duration: d, ease: "inout" }, t);
const shot = (t, pos, tgt, d, ease = "inout") => { tl.to(camera.position, { x: pos[0], y: pos[1], z: pos[2], duration: d, ease }, t); tl.to(look, { x: tgt[0], y: tgt[1], z: tgt[2], duration: d, ease }, t); };
const cut = (t, pos, tgt) => { tl.set(camera.position, { x: pos[0], y: pos[1], z: pos[2] }, t); tl.set(look, { x: tgt[0], y: tgt[1], z: tgt[2] }, t); };
const scl = (t, obj, from, to, d = 0.7, ease = "out") => tl.fromTo(obj.scale, { x: from, y: from, z: from }, { x: to, y: to, z: to, duration: d, ease }, t);

gsap.set(["#hook .chip", "#hook .timer", "#hook .card", ".pill", ".note", "#stars", "#s2", "#battery", "#oz1", "#oz2", "#outro .bed", "#outro"], { autoAlpha: 0 });
[sunG, prism, earthG, heroG, eyeG, ...mols].forEach(o => (o.visible = false));
tl.fromTo("#prog", { scaleX: 0 }, { scaleX: 1, duration: TOTAL, ease: "none" }, 0);
tl.to("#b1", { x: 380, y: 260, duration: 9, repeat: 6, yoyo: true, ease: "inout" }, 0);
tl.to("#b2", { x: -360, y: -300, duration: 11, repeat: 5, yoyo: true, ease: "inout" }, 0);
tl.to("#b3", { x: 420, y: -160, duration: 8, repeat: 7, yoyo: true, ease: "inout" }, 0);
fade(0, "#stars", 0.9, 1.4); tl.to("#stars", { y: -40, duration: 30, ease: "none" }, 0);

/* ---------- HOOK: "?" emas 3D ---------- */
cut(0, [0, 3.5, 13], [0, 3.4, 4]);
shot(0, [0.6, 3.6, 12.2], [0, 3.4, 4], 5.2, "none");
blurIn(0.15, "#hook .chip", { dir: 0, y: -30 });
tl.fromTo(qP, { p: 0 }, { p: 1, duration: 1.1, ease: "inout" }, 0.3);
tl.fromTo(qG.rotation, { y: -0.9 }, { y: 0.35, duration: 2.4, ease: "out" }, 0.3);
tl.to(qG.rotation, { y: -0.35, duration: 1.4, ease: "inout", yoyo: true, repeat: 1 }, 2.7);
dot.visible = false; tl.set(dot, { visible: true }, 1.0);
scl(1.0, dot, 0.6, 1, 0.6);
opa(1.0, qGlow.material, 0.55, 1.0);
blurIn(V(0.32), "#hook .c1", { dir: -1 });
blurIn(V(0.32) + 0.18, "#hook .c2", { dir: 1 });
blurIn(V(2.64), "#hook .timer", { dir: 1 });
tl.fromTo("#timerArc", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.0, ease: "none" }, V(3.68));
blurOut(5.0, "#hook .c1", { dir: -1 }); blurOut(5.05, "#hook .c2", { dir: 1 }); blurOut(5.0, ["#hook .chip", "#hook .timer"], { dir: 0 });
tl.to(qP, { p: 0, duration: 0.6, ease: "inout" }, 5.0);
opa(5.0, qGlow.material, 0, 0.5);
// bola terbang menjadi matahari, kamera ikut
tl.to(dot.position, { x: SUN.x, y: SUN.y, z: SUN.z, duration: 1.2, ease: "inout" }, 5.2);
tl.to(dot.scale, { x: 3.08, y: 3.08, z: 3.08, duration: 1.2, ease: "inout" }, 5.2);
shot(5.15, [0.1, 5.5, 7.6], [-0.9, 5.15, -1], 1.5);
tl.set(sunG, { visible: true }, 6.38); tl.set(dot, { visible: false }, 6.4); tl.set(qG, { visible: false }, 6.4);
scl(6.38, sunGlow2, 2, 6.5, 1.0); scl(6.38, sunRays, 1.5, 3.4, 1.0);
tl.to(sunRays.material, { rotation: 1.6, duration: 25, ease: "none" }, 6.4);
tl.to(sunGlow1.scale, { x: 3.6, y: 3.6, duration: 1.2, repeat: 9, yoyo: true, ease: "inout" }, 7.4);

/* ---------- ADEGAN 1: langit biru ---------- */
blurIn(V(5.6), "#h1 span", { st: 0.22 });
shot(6.65, [0.3, 5.55, 7.0], [-0.6, 5.15, -1], 3.0);
tl.set(prism, { visible: true }, V(7.4));
scl(V(7.4), prism, 0.7, 1, 0.7);
tl.fromTo(prism.rotation, { y: -0.6 }, { y: 0.5, duration: 6, ease: "none" }, V(7.4));
grow(V(7.7), beam, 0.7);
photons.forEach((p, i) => tl.fromTo(p.position, { x: SUN.x + 0.8 }, { x: PRISM.x - 0.25, duration: 0.8, ease: "none", repeat: 3 }, V(8.2) + i * 0.17));
photons.forEach((p, i) => tl.fromTo(p.material, { opacity: 0 }, { opacity: 0.9, duration: 0.2 }, V(8.2) + i * 0.17));
blurIn(V(8.5), "#nWhite", { dir: -1 });
shot(9.9, [2.3, 5.5, 7.6], [1.7, 5.0, -1], 2.2);
grow(V(9.56), spectrum, 0.8, 0.05);
blurIn(V(10.4), "#nRainbow", { dir: 1 });
// ke atmosfer
blurOut(V(11.6), ["#nWhite", "#nRainbow"]);
opa(V(11.6), [beam.mat, beam.gmat, ...spectrum.flatMap(s => [s.mat, s.gmat]), ...photons.map(p => p.material)], 0, 0.5);
tl.set(prism, { visible: false }, V(12.2));
shot(13.1, [0, 3.6, 12.5], [0, 2.7, 0], 1.6);
tl.set(earthG, { visible: true }, V(11.7));
tl.fromTo(earthG.position, { y: -21 }, { y: -14.2, duration: 1.7, ease: "inout" }, V(11.7));
tl.to(cloudPivot.rotation, { y: 0.12, duration: 40, ease: "none" }, V(11.7));
tl.set(mols, { visible: true }, V(12.6));
opa(V(12.6), molMat, 0.85, 0.8);
mols.forEach((m, i) => { tl.fromTo(m.scale, { x: 0.5, y: 0.5, z: 0.5 }, { x: 1, y: 1, z: 1, duration: 0.6 }, V(12.6) + (i % 12) * 0.04); tl.to(m.position, { y: `+=${(i % 2 ? 1 : -1) * 0.12}`, duration: 1.5 + (i % 5) * 0.2, repeat: 11, yoyo: true, ease: "inout" }, V(13.4) + (i % 7) * 0.1); tl.to(m.rotation, { y: `+=${2 + (i % 3)}`, duration: 16, ease: "none" }, V(13.4)); });
tl.set(heroG, { visible: true }, V(13.6)); opa(V(13.6), heroMat, 1, 0.6); scl(V(13.6), heroG, 0.6, 1, 0.7);
tl.to(heroG.rotation, { y: Math.PI * 2, z: 0.6, duration: 14, ease: "none" }, V(13.6));
// close-up molekul + orbit pelan
shot(15.3, [1.0, 3.15, 5.7], [0, 2.85, 2], 1.4);
grow(V(14.0), hit, 0.55);
blurIn(V(14.64), "#nMol", { dir: 1 });
const ring = t => { tl.fromTo(heroRing.scale, { x: 0.4, y: 0.4 }, { x: 1.5, y: 1.5, duration: 0.9, immediateRender: false }, t); tl.fromTo(heroRing.material, { opacity: 0.9 }, { opacity: 0, duration: 0.9, immediateRender: false }, t); };
ring(V(14.5)); ring(V(15.5)); ring(V(19.6)); ring(V(20.5));
blurOut(V(16.6), "#nMol");
shot(V(16.8), [-0.9, 3.3, 5.5], [0, 2.85, 2], 5.4);
blurIn(V(16.9), "#waveCard", { dir: 0, y: 40 });
draw(V(17.2), "#waveB", 1.0); draw(V(17.8), "#waveR", 1.0);
// hamburan
blurOut(V(19.5), "#waveCard", { dir: 0 });
grow(V(19.6), rays, 0.9, 0.025);
opa(V(19.6), heroGlow.material, 0.9, 0.6);
const sky = { r: 0 };
tl.to(sky, { r: 700, duration: 2.0, ease: "out" }, V(19.8));
blurIn(V(20.4), "#pBlue", { dir: -1 });
shot(22.5, [0, 3.6, 12.5], [0, 2.95, 0], 1.7);
tl.to(sky, { r: 1100, duration: 1.6, ease: "inout" }, 22.5);
tl.fromTo(spP, { n: 0 }, { n: 420, duration: 2.4, ease: "none" }, 22.6);
grow(V(22.4), red, 0.6);
blurIn(V(22.84), "#pRed", { dir: 1 });
blurIn(V(23.5), "#rayCard", { dir: 0, y: 40 });
tl.fromTo(["#barB", "#barR"], { scaleY: 0 }, { scaleY: 1, duration: 0.8, stagger: 0.15, ease: "inout" }, V(23.75));
// langit biru penuh, cahaya masuk ke mata
blurOut(V(25.65), ["#rayCard", "#pBlue", "#pRed"], { dir: 0 });
opa(V(25.7), [...rays.flatMap(r => [r.mat, r.gmat]), hit.mat, hit.gmat, red.mat, red.gmat, heroMat, heroGlow.material], 0, 0.6);
tl.set(heroG, { visible: false }, V(26.4));
tl.to(sky, { r: 4200, duration: 1.8, ease: "inout" }, V(25.7));
fade(V(25.7), "#stars", 0, 1.2); fade(V(25.7), "#b3", 0, 1.2);
opa(V(26.2), spMat, 0.45, 1.2);
shot(V(25.8), [0.4, 3.1, 9.6], [0, 2.3, 2.6], 2.6);
tl.set(eyeG, { visible: true }, V(26.0)); scl(V(26.0), eyeG, 0.6, 1, 0.8);
tl.fromTo(eyeRays.map(e => e.P), { p: 0 }, { p: 1, duration: 0.9, stagger: 0.05, ease: "inout" }, V(26.3));
tl.to(dashTex.offset, { x: -6, duration: 4.6, ease: "none" }, V(26.3));
blurOut(V(29.2), "#h1 span", { st: 0.05 });
// kamera menembus pupil -> gelap -> kamar malam
const into = EYE.clone().add(v3(0.4, 3.1, 9.6).sub(EYE).normalize().multiplyScalar(0.58));
shot(30.85, [into.x, into.y, into.z], [EYE.x, EYE.y, EYE.z], 1.05);
tl.to("#iris", { clipPath: "circle(1300px at 540px 960px)", duration: 0.5, ease: "inout" }, 31.4);

/* ---------- ADEGAN 2: kamar 3D ---------- */
const SW = 31.92;
tl.set([skyW, hemi, sunLight], { visible: false }, SW);
tl.set([room, amb, lamp, screenL, dayL, moonL, faceL], { visible: true }, SW);
tl.set(["#s1", "#bgDay", "#bgSpace", "#stars"], { autoAlpha: 0 }, SW);
tl.set(["#bgNight", "#s2"], { autoAlpha: 1 }, SW);
tl.to("#blobs", { opacity: 0.7, duration: 1 }, SW);
tl.to("#iris", { autoAlpha: 0, duration: 0.6, ease: "out" }, SW + 0.03);
cut(SW, [X0 + 2.6, 3.4, 10.5], [X0 + 0.1, 2.5, -0.6]);
shot(SW + 0.03, [X0 + 1.3, 2.95, 8.4], [X0 + 0.1, 2.45, -0.6], 2.4);
tl.to(mHand.rotation, { z: -1.5, duration: 4, ease: "none" }, 32);
steam.forEach((s, i) => { tl.fromTo(s.position, { y: 1.6 }, { y: 2.3, duration: 1.6, repeat: 12, ease: "none" }, 32 + i * 0.8); tl.fromTo(s.material, { opacity: 0.5 }, { opacity: 0, duration: 1.6, repeat: 12, ease: "none" }, 32 + i * 0.8); });
hands.forEach((h, i) => tl.to(h.position, { y: "+=0.04", duration: 0.16, repeat: 41, yoyo: true, ease: "inout" }, 33 + i * 0.08));
blurIn(V(30.72), "#h2 span", { st: 0.2 });
blurIn(V(32.4), "#battery", { dir: -1 });
const flipTo = (n, t) => { tl.set(pages[n], { visible: true }, t); tl.fromTo(pages[n].rotation, { x: -1.9 }, { x: 0, duration: 0.6, ease: "out" }, t); };
const timelapse = t => {
  tl.to(mHand.rotation, { z: "-=12.566", duration: 1.1, ease: "inout" }, t);
  tl.to(hHand.rotation, { z: "-=6.283", duration: 1.1, ease: "inout" }, t);
  tl.to(winDayMat, { opacity: 1, duration: 0.35, yoyo: true, repeat: 1, ease: "inout" }, t + 0.1);
  tl.to(dayL, { intensity: 2.2, duration: 0.35, yoyo: true, repeat: 1, ease: "inout" }, t + 0.1);
  tl.fromTo(winSun.position, { x: -0.7 }, { x: 0.7, duration: 0.8, ease: "none" }, t + 0.1);
  tl.fromTo(winSun.position, { y: -0.6 }, { y: 0.55, duration: 0.4, yoyo: true, repeat: 1, ease: "out" }, t + 0.1);
  tl.fromTo(winSun.material, { opacity: 0 }, { opacity: 1, duration: 0.15, yoyo: true, repeat: 1, repeatDelay: 0.5 }, t + 0.1);
  tl.to(lamp, { intensity: 0.8, duration: 0.35, yoyo: true, repeat: 1, ease: "inout" }, t + 0.1);
};
const battery = (t, level, color) => tl.to("#battery .fill", { scaleX: level, backgroundColor: color, color, duration: 0.7, ease: "inout" }, t);
// hari 1
timelapse(V(33.6)); flipTo(1, V(33.84) + 0.3); battery(V(33.84), 0.66, "#ffd23d");
shot(V(33.84), [X0 + 0.9, 2.85, 6.2], [X0, 2.4, -0.6], 1.5);
blurIn(V(34.84), "#c1a", { dir: -1 });
blurIn(V(36.0), "#c1b", { dir: 1 });
tl.to(brows[0].rotation, { z: -0.35, duration: 0.3 }, V(36.0)); tl.to(brows[1].rotation, { z: 0.35, duration: 0.3 }, V(36.0));
tl.set(mouthN, { visible: false }, V(36.0)); tl.set(mouthF, { visible: true }, V(36.0));
tl.fromTo(anger.material, { opacity: 0 }, { opacity: 1, duration: 0.3 }, V(37.08)); scl(V(37.08), anger, 0.25, 0.45, 0.4);
tl.to(headG.position, { x: 0.06, duration: 0.05, repeat: 9, yoyo: true, ease: "none" }, V(37.08));
tl.to("#bgNight", { backgroundColor: "#3a0d2a", duration: 0.2, yoyo: true, repeat: 1 }, V(37.08));
// hari 2: tidur mikro
blurOut(V(37.9), ["#c1a", "#c1b"], { dir: 0 });
opa(V(37.9), anger.material, 0, 0.3);
tl.to(brows.map(b => b.rotation), { z: 0, duration: 0.4 }, V(37.9));
tl.set(mouthF, { visible: false }, V(37.9)); tl.set(mouthN, { visible: true }, V(37.9));
timelapse(V(37.85)); flipTo(2, V(38.08) + 0.3); battery(V(38.08), 0.33, "#ff9a3d");
tl.to(lids3, { x: 0.0, duration: 0.6, ease: "inout" }, V(38.6));
opa(V(38.6), bagM, 0.85, 0.6);
blurIn(V(39.24), "#c2a", { dir: -1 });
zz.forEach((z, i) => { tl.fromTo(z.material, { opacity: 0 }, { opacity: 1, duration: 0.5 }, V(39.6) + i * 0.15); tl.fromTo(z.position, { y: 0.55 + i * 0.25 }, { y: 0.75 + i * 0.25, duration: 3, ease: "inout" }, V(39.6) + i * 0.15); });
shot(V(39.0), [X0 + 0.3, 2.62, 2.9], [X0, 2.5, -0.7], 1.4);
blurOut(V(38.9), "#h2 span", { dir: 0 });
const lids = (t, hold, close = 0.3) => {
  tl.to(lids3, { x: 1.5, duration: close * 0.8, ease: "inout" }, t);
  tl.to("#lidTop", { y: 1070, duration: close, ease: "inout" }, t); tl.to("#lidBot", { y: -1010, duration: close, ease: "inout" }, t);
  tl.to(["#lidTop", "#lidBot"], { y: 0, duration: 0.2, ease: "out" }, t + close + hold);
  tl.to(lids3, { x: -0.15, duration: 0.18, ease: "out" }, t + close + hold);
};
lids(V(40.0), 0.85);
blurIn(V(40.2), "#msLabel", { dir: 0, y: 20, d: 0.4 }); blurOut(V(41.15), "#msLabel", { dir: 0, d: 0.2 });
tl.to(headG.position, { y: 2.56, duration: 0.12, yoyo: true, repeat: 1, ease: "out" }, V(41.18));
lids(V(42.0), 0.3, 0.2);
// hari 3: halusinasi, sulit mikir, imun anjlok
blurOut(V(43.6), "#c2a", { dir: 0 });
opa(V(43.6), zz.map(z => z.material), 0, 0.4);
blurIn(V(43.7), "#h2 span", { st: 0.08 });
shot(V(43.6), [X0 + 1.1, 2.9, 6.4], [X0, 2.45, -0.6], 1.5);
timelapse(V(43.6)); flipTo(3, V(43.84) + 0.3); battery(V(43.84), 0.08, "#ff5a4e");
tl.to("#battery", { opacity: 0.35, duration: 0.25, repeat: 13, yoyo: true, ease: "none" }, V(44.6));
tl.to(lids3, { x: 0.35, duration: 0.5 }, V(44.2));
blurIn(V(45.44), "#c3a", { dir: 0, y: 30 });
tl.set("#gl", { filter: "url(#warp) drop-shadow(0px 0 0 rgba(255,0,90,0)) drop-shadow(0px 0 0 rgba(0,210,255,0))" }, V(45.3));
tl.to("#gl", { filter: "url(#warp) drop-shadow(9px 0 0 rgba(255,0,90,.55)) drop-shadow(-9px 0 0 rgba(0,210,255,.55))", duration: 0.8, ease: "inout" }, V(45.4));
tl.to("#disp", { attr: { scale: 26 }, duration: 0.9, ease: "inout" }, V(45.4));
tl.to("#turb", { attr: { baseFrequency: "0.012 0.02" }, duration: 6, ease: "none" }, V(45.4));
opa(V(45.44), halMats, 0.95, 0.6);
tl.to(halP, { a: Math.PI * 4, duration: 6, ease: "none" }, V(45.44));
tl.to(roll, { z: 0.07, duration: 0.9, repeat: 5, yoyo: true, ease: "inout" }, V(45.6));
tl.to(headG.rotation, { z: 0.12, duration: 0.6, repeat: 6, yoyo: true, ease: "inout" }, V(45.8));
blurIn(V(46.68), "#c3b", { dir: 0, y: 30 });
opa(V(46.68), fogs.map(f => f.material), 0.8, 0.8);
fogs.forEach((f, i) => tl.to(f.position, { x: `+=${(i % 2 ? -1 : 1) * 0.25}`, duration: 2.4, yoyo: true, repeat: 1, ease: "inout" }, V(46.9)));
blurIn(V(48.24), "#c3c", { dir: 0, y: 30 });
tl.to("#disp", { attr: { scale: 0 }, duration: 0.8, ease: "inout" }, V(49.4));
opa(V(49.4), [...halMats, ...fogs.map(f => f.material)], 0, 0.8);
tl.to(roll, { z: 0, duration: 0.8 }, V(49.4));
tl.to("#gl", { filter: "url(#warp) drop-shadow(0px 0 0 rgba(255,0,90,0)) drop-shadow(0px 0 0 rgba(0,210,255,0))", duration: 0.8 }, V(49.4));
tl.set("#gl", { filter: "none" }, V(49.4) + 0.85);
// kamera terbang masuk lewat jendela
blurOut(V(49.85), ["#c3a", "#c3b", "#c3c", "#h2 span", "#battery"], { dir: 0 });
shot(52.1, [X0 + WIN.x, WIN.y, -1.45], [X0 + WIN.x, WIN.y, -3], 1.2);
tl.to("#gl", { autoAlpha: 0, duration: 0.5, ease: "inout" }, 52.85);
fade(52.75, ["#bgOutro", "#outroBack", "#outro"], 1, 0.55);
tl.set(["#s2", "#bgNight"], { autoAlpha: 0 }, 53.35);
tl.to("#blobs", { opacity: 0.35, duration: 1 }, 53);

/* ---------- OUTRO: matahari & bulan 3D ---------- */
const SO = 53.36;
tl.set([room, amb, lamp, screenL, dayL, moonL, faceL], { visible: false }, SO);
tl.set([outW, sunLight, outL], { visible: true }, SO); tl.set(outL, { intensity: 2.2 }, SO);
cut(SO, [X2, 1, 13.5], [X2, 1, 0]);
shot(SO, [X2 + 0.3, 1.05, 12], [X2, 1, 0], 4.5, "out");
tl.to("#gl", { autoAlpha: 1, duration: 0.6 }, SO);
tl.fromTo(oSun.position, { y: 1.6 }, { y: 2.2, duration: 4, ease: "out" }, SO);
tl.fromTo(oMoon.position, { y: 1.3 }, { y: 0.55, duration: 4, ease: "out" }, SO);
tl.to(moonBall.rotation, { y: 1.2, duration: 6.6, ease: "none" }, SO);
tl.to("#oClouds", { x: 70, duration: 7, ease: "none" }, 52.8);
blurIn(V(51.04), "#outro .t1 span", { st: 0.26 });
blurIn(V(52.75), "#outro .t2 span", { st: 0.2 });
blurIn(V(53.7), "#outro .bed", { dir: 0, y: 30 });
tl.fromTo("#oz1", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: -30, duration: 1.0 }, V(54.0));
tl.fromTo("#oz2", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: -40, duration: 1.0 }, V(54.2));
blurIn(58.0, "#outro .brand", { dir: 0, y: 20 });
tl.to("#cap", { autoAlpha: 0, duration: 0.4 }, 58.3);
tl.set({}, {}, TOTAL);

/* ================= label menempel pada titik 3D ================= */
const anchors = [["#nWhite", v3(-0.75, 5.55, -1), -130, -110], ["#nRainbow", v3(2.0, 4.25, -1), -120, 40], ["#nMol", v3(0.35, 2.95, 2), 40, -150]];
const tmp = v3(0, 0, 0);
appliers.push(() => {
  anchors.forEach(([sel, p, dx, dy]) => { tmp.copy(p).project(camera); const el = $(sel); el.style.left = `${(tmp.x * 0.5 + 0.5) * 1080 + dx}px`; el.style.top = `${(-tmp.y * 0.5 + 0.5) * 1920 + dy}px`; });
  if (skyW.visible) { tmp.copy(HERO).project(camera); const bg = $("#bgDay").style; bg.setProperty("--r", `${sky.r}px`); bg.setProperty("--cy", `${Math.max(0, Math.min(1920, (-tmp.y * 0.5 + 0.5) * 1920))}px`); }
});

/* ================= caption karaoke ================= */
const W = WORDS.map(([w, s, e]) => (window.WORDS_VIDEO_TIME ? { w, s, e } : { w, s: V(s), e: V(e) }));
const phrases = []; let cur = [];
W.forEach(w => { cur.push(w); if (/[.,!?:]$/.test(w.w) || cur.map(x => x.w).join(" ").length >= 26) { phrases.push(cur); cur = []; } });
if (cur.length) phrases.push(cur);
phrases.forEach((p, i) => { p.start = p[0].s - 0.05; p.end = i < phrases.length - 1 ? Math.min(phrases[i + 1][0].s - 0.05, p[p.length - 1].e + 0.9) : p[p.length - 1].e + 1.2; });
const capBox = $("#cap .box"); let shown = -1; const ease = CustomEase.get("out");
function renderCap(t) {
  const idx = phrases.findIndex(p => t >= p.start && t < p.end);
  if (idx < 0) { capBox.style.visibility = "hidden"; shown = -1; return; }
  capBox.style.visibility = "visible";
  const p = phrases[idx];
  if (idx !== shown) { capBox.innerHTML = p.map(w => `<span class="w">${w.w}</span>`).join(" "); shown = idx; }
  let now = -1; p.forEach((w, i) => { if (t >= w.s - 0.03) now = i; });
  p.forEach((w, i) => { capBox.children[i].className = "w" + (i < now ? " on" : i === now ? " now" : ""); });
  const k = ease(Math.min(1, Math.max(0, (t - p.start) / 0.25)));
  capBox.style.opacity = k; capBox.style.transform = `translateY(${(1 - k) * 16}px) scale(${0.97 + 0.03 * k})`;
}

/* ================= API render ================= */
async function loadIcons() { await Promise.all($$("[data-icon]").map(async el => { const r = await fetch(`/assets/icons/lucide/${el.dataset.icon}.svg`); el.innerHTML = (await r.text()).replace(/<!--.*?-->/s, ""); })); }
const grainEl = $("#grain");
window.seek = t => {
  tl.time(t, false);
  camera.lookAt(look); camera.rotateZ(roll.z); camera.updateMatrixWorld();
  appliers.forEach(f => f());
  renderer.render(scene, camera);
  renderCap(t);
  const f = Math.floor(t * 24); grainEl.style.backgroundImage = grainFrames[f % 4]; grainEl.style.backgroundPosition = `${(f * 73) % 256}px ${(f * 151) % 256}px`;
};
window.READY = Promise.all([loadIcons(), document.fonts.ready]).then(() => { renderer.compile(scene, camera); window.seek(0); return TOTAL; });

if (!/render/.test(location.search)) {
  const fit = () => { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $("#stage").style.transform = `scale(${s})`; $("#stage").style.transformOrigin = "0 0"; };
  fit(); addEventListener("resize", fit);
  const audio = new Audio("audio-final.mp3");
  $("#stage").addEventListener("click", () => { audio.currentTime = 0; audio.play(); const loop = () => { window.seek(audio.currentTime); if (!audio.paused) requestAnimationFrame(loop); }; loop(); });
}
