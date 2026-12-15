/* =====================================================================
   WebAries — WebGL scenes
   1. Studio hero (stands in until a scroll video is uploaded in /admin)
   2. Work tunnel (white tunnel, orange track, work on the walls)
   ===================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const ORANGE = 0xff6b1a, CYAN = 0x39c2ff;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const isMobile = matchMedia('(max-width: 760px)').matches;

function makeRenderer(canvas, alpha = false) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.25 : 1.75));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}
function fit(renderer, camera, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function videoTexture(src) {
  const v = document.createElement('video');
  Object.assign(v, { src, muted: true, loop: true, playsInline: true, preload: 'metadata', crossOrigin: 'anonymous' });
  v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace;
  return { video: v, texture: t, playing: false };
}
function mediaTexture(m) {
  if (m.type === 'video') return videoTexture(m.src);
  const t = new THREE.TextureLoader().load(m.src); t.colorSpace = THREE.SRGBColorSpace;
  return { video: null, texture: t };
}
function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

/* Faceted W from the logo, upright, centred */
function buildW() {
  const g = new THREE.Group();
  const h = Math.sqrt(3) / 2, T = [];
  for (let i = 0; i < 4; i++) T.push([[i, 2 * h], [i + 1, 2 * h], [i + .5, h]]);
  for (let i = 0; i < 3; i++) T.push([[i + .5, h], [i + 1.5, h], [i + 1, 2 * h]]);
  T.push([[.5, h], [1.5, h], [1, 0]]); T.push([[2.5, h], [3.5, h], [3, 0]]);
  const cols = [0x2ec5ff, 0x1e8bff, 0x1b6bf0, 0x1456d6, 0x38d0ff, 0x1a73f5, 0x1149b8, 0x0f3e9e, 0x0c3486];
  const edge = new THREE.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .35 });
  const facets = T.map((tri, i) => {
    const c = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3];
    const s = new THREE.Shape();
    tri.forEach(([x, y], k) => { const px = (x - c[0]) * .94, py = (y - c[1]) * .94; k ? s.lineTo(px, py) : s.moveTo(px, py); });
    const geo = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 3 });
    geo.translate(0, 0, -.15);
    const mat = new THREE.MeshPhysicalMaterial({ color: cols[i], metalness: .25, roughness: .16, clearcoat: 1, clearcoatRoughness: .06, emissive: cols[i], emissiveIntensity: .18 });
    const m = new THREE.Mesh(geo, mat); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edge));
    m.userData.home = new THREE.Vector3(c[0] - 2, c[1] - h, 0);
    m.userData.from = new THREE.Vector3((Math.random() - .5) * 10, 4 + Math.random() * 5, -4 - Math.random() * 6);
    m.userData.rot = new THREE.Euler(Math.random() * 5, Math.random() * 5, Math.random() * 5);
    m.userData.delay = i * .06;
    g.add(m); return m;
  });
  return { group: g, facets };
}

/* =====================================================================
   1. STUDIO HERO
   ===================================================================== */
export function createStudio(canvas, work) {
  const renderer = makeRenderer(canvas);
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060d26);
  scene.fog = new THREE.FogExp2(0x060d26, 0.045);
  const camera = new THREE.PerspectiveCamera(isMobile ? 50 : 34, 1, .1, 120);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;

  /* floor: real reflection under a tinted gloss layer */
  const mirror = new Reflector(new THREE.PlaneGeometry(80, 80), { textureWidth: innerWidth * .6, textureHeight: innerHeight * .6, color: 0x5a6f99, clipBias: .003 });
  mirror.rotation.x = -Math.PI / 2; scene.add(mirror);
  const gloss = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x071131, roughness: .55, metalness: .3, transparent: true, opacity: .78 }));
  gloss.rotation.x = -Math.PI / 2; gloss.position.y = .003; scene.add(gloss);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(80,170,255,.55)', 'rgba(20,60,160,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .01; scene.add(pool);

  /* back wall of light strips (the studio facade) */
  const strips = new THREE.Group(); scene.add(strips);
  for (let i = -9; i <= 9; i++) {
    const tall = 3 + Math.abs(Math.sin(i * 1.7)) * 4;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.06, tall, .06), new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? ORANGE : (i % 2 ? 0x9ed8ff : 0x4f8dff), toneMapped: false }));
    m.position.set(i * 1.25, tall / 2, -9 - Math.abs(i) * .15); strips.add(m);
  }
  const header = new THREE.Mesh(new THREE.BoxGeometry(24, .05, .05), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, toneMapped: false }));
  header.position.set(0, 7.2, -9.4); strips.add(header);

  /* studio monitors playing the work */
  const screens = [], vids = [];
  const picks = work.filter((w) => w.media?.type === 'video').slice(0, 4);
  const spots = [[-5.2, 1.9, -4.5, .55], [5.4, 1.9, -4.8, -.55], [-8.5, 2.2, -7, .35], [8.8, 2.2, -7.2, -.35]];
  picks.forEach((w, i) => {
    const vt = videoTexture(w.media.src); vids.push(vt);
    const land = w.media.landscape; const W = land ? 3.4 : 1.55, H = land ? 1.9 : 2.75;
    const g = new THREE.Group();
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(W + .12, H + .12, .08), new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: .3, metalness: .7 }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: vt.texture, toneMapped: false }));
    face.position.z = .045; g.add(bezel, face);
    const [x, y, z, ry] = spots[i]; g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); screens.push(g);
  });

  /* the W and the growth arrow */
  const { group: W, facets } = buildW();
  W.position.set(0, 1.75, 0); W.scale.setScalar(.95); scene.add(W);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.3, .55, .6), new THREE.Vector3(-.9, .45, .8), new THREE.Vector3(.6, .9, .75),
    new THREE.Vector3(1.7, 1.9, .55), new THREE.Vector3(2.6, 3.3, .3),
  ]);
  const tubeGeo = new THREE.TubeGeometry(curve, 200, .085, 16, false);
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: ORANGE, emissiveIntensity: 1.25, toneMapped: false });
  const tube = new THREE.Mesh(tubeGeo, arrowMat); scene.add(tube);
  const head = new THREE.Mesh(new THREE.ConeGeometry(.26, .62, 24), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa22e, emissiveIntensity: 1.2, toneMapped: false }));
  scene.add(head);
  const totalIdx = tubeGeo.index.count;

  /* lights */
  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x050b1f, .5));
  const spot = new THREE.SpotLight(0xbfe0ff, 260, 30, .42, .55, 1.6); spot.position.set(0, 10, 3); spot.target = W; scene.add(spot, spot.target);
  const warm = new THREE.PointLight(ORANGE, 30, 12, 1.6); warm.position.set(2.5, 2.6, 1.8); scene.add(warm);
  const rimB = new THREE.PointLight(CYAN, 40, 14, 1.5); rimB.position.set(-3, 3, -2.5); scene.add(rimB);

  /* light beam + dust */
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 10, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x6fb8ff, transparent: true, opacity: .055, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.set(0, 5, .2); scene.add(beam);
  const N = isMobile ? 260 : 600, dp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() - .5) * 7; dp[i * 3 + 1] = Math.random() * 8; dp[i * 3 + 2] = (Math.random() - .5) * 6; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: .035, map: glowTexture(), transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xcfe6ff }));
  scene.add(dust);

  /* state + loop */
  const st = { p: 0, sp: 0, intro: 0, mx: 0, my: 0, smx: 0, smy: 0, visible: true };
  addEventListener('pointermove', (e) => { st.mx = e.clientX / innerWidth * 2 - 1; st.my = e.clientY / innerHeight * 2 - 1; });
  const resize = () => fit(renderer, camera, canvas); addEventListener('resize', resize); resize();
  const target = new THREE.Vector3(), tmp = new THREE.Vector3();
  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!st.visible) return;
    const t = clock.getElapsedTime();
    st.sp = lerp(st.sp, st.p, .08); st.smx = lerp(st.smx, st.mx, .05); st.smy = lerp(st.smy, st.my, .05);
    const p = st.sp;
    facets.forEach((m) => {
      const k = smooth(clamp((st.intro - m.userData.delay) / .5));
      m.position.lerpVectors(m.userData.from, m.userData.home, k);
      m.rotation.set(m.userData.rot.x * (1 - k), m.userData.rot.y * (1 - k) + Math.sin(t * .6 + m.userData.delay * 30) * .03, m.userData.rot.z * (1 - k));
    });
    const grow = smooth(clamp((st.intro - .35) / .65));
    tube.geometry.setDrawRange(0, Math.floor(totalIdx * grow / 6) * 6);
    const end = curve.getPointAt(Math.max(.001, grow)); const tan = curve.getTangentAt(Math.max(.001, grow));
    head.position.copy(end); head.quaternion.setFromUnitVectors(tmp.set(0, 1, 0), tan); head.visible = grow > .02;
    W.rotation.y = Math.sin(t * .3) * .12 + st.smx * .25;
    /* scroll: walk in from the street, around the W, toward the monitors */
    const a = smooth(clamp(p / .55)), b = smooth(clamp((p - .45) / .55));
    /* desktop: the W stands right of the headline; phone: above it */
    const cx = lerp(lerp(isMobile ? 0 : .9, .9, a), -2.4, b) + st.smx * .35;
    const cy = lerp(lerp(isMobile ? 2.3 : 1.9, 1.5, a), 2.1, b) - st.smy * .2;
    const cz = lerp(lerp(isMobile ? 13.5 : 10.5, isMobile ? 8 : 6.4, a), 2.6, b);
    camera.position.set(cx, cy, cz);
    target.set(lerp(isMobile ? 0 : -2.7, .2, a) + lerp(0, -3.2, b), lerp(isMobile ? -.2 : 1.6, 1.6, a), lerp(0, -3, b));
    camera.lookAt(target);
    dust.rotation.y = t * .02; dust.position.y = Math.sin(t * .2) * .1;
    pool.material.opacity = .8 + Math.sin(t * 1.3) * .1;
    renderer.render(scene, camera);
  })();

  return {
    setProgress: (v) => (st.p = v),
    setIntro: (v) => (st.intro = v),
    setVisible(v) { st.visible = v; vids.forEach((x) => (v ? x.video.play().catch(() => {}) : x.video.pause())); },
  };
}

/* =====================================================================
   2. WORK TUNNEL
   ===================================================================== */
function wordTexture(word, color = '#FF6B1A') {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.font = 'italic 600 330px "Mona Sans", system-ui, sans-serif'; g.fillStyle = color; g.textBaseline = 'middle';
  g.save(); g.translate(40, 256); g.fillText(word, 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* 3D words in the site's own font: draw the word, trace its outline, extrude it */
function traceText(text, px = 200) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const setFont = () => { g.font = `800 ${px}px "Mona Sans", system-ui, sans-serif`; if ('fontStretch' in g) g.fontStretch = 'semi-expanded'; if ('letterSpacing' in g) g.letterSpacing = `${-px * .012}px`; };
  setFont();
  const m = g.measureText(text), pad = 8;
  const L = Math.ceil(m.actualBoundingBoxLeft), Rt = Math.ceil(m.actualBoundingBoxRight);
  const A = Math.ceil(m.actualBoundingBoxAscent), D = Math.ceil(m.actualBoundingBoxDescent);
  c.width = L + Rt + pad * 2; c.height = A + D + pad * 2;
  setFont(); g.fillStyle = '#fff'; g.fillText(text, pad + L, pad + A);
  const w = c.width, h = c.height, src = g.getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) alpha[i] = src[i * 4 + 3];
  const unit = 1 / (m.actualBoundingBoxAscent || px * .72); // 1 unit = the height of a capital
  const loops = traceLoops(alpha, w, h).map((l) => simplify(l, .45).map(([x, y]) => new THREE.Vector2((x - pad - L) * unit, -(y - pad - A) * unit)));
  // even-odd nesting: a loop inside another one is a hole (the counters of O, A, R, B)
  const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
  const depth = loops.map((l, i) => loops.reduce((n, o, j) => n + (i !== j && inside(l[0], o) ? 1 : 0), 0));
  const shapes = [];
  loops.forEach((l, i) => { if (depth[i] % 2 === 0) { const s = new THREE.Shape(l); s.src = l; shapes.push(s); } });
  loops.forEach((l, i) => { if (depth[i] % 2) { const host = shapes.find((s) => inside(l[0], s.src)); host && host.holes.push(new THREE.Path(l)); } });
  return { shapes, advance: m.width * unit };
}
function traceLoops(a, w, h, T = 128) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x]);
  const W1 = w + 2, pts = new Map(), adj = new Map();
  const hid = (x, y) => ((y + 1) * W1 + x + 1) * 2, vid = (x, y) => ((y + 1) * W1 + x + 1) * 2 + 1;
  const pt = (id, x0, y0, x1, y1) => { if (!pts.has(id)) { const p = at(x0, y0), q = at(x1, y1), f = (T - p) / (q - p); pts.set(id, [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f]); } return id; };
  const link = (p, q) => { (adj.get(p) || adj.set(p, []).get(p)).push(q); (adj.get(q) || adj.set(q, []).get(q)).push(p); };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const code = (at(x, y) >= T ? 8 : 0) | (at(x + 1, y) >= T ? 4 : 0) | (at(x + 1, y + 1) >= T ? 2 : 0) | (at(x, y + 1) >= T ? 1 : 0);
    if (!code || code === 15) continue;
    const Tp = () => pt(hid(x, y), x, y, x + 1, y), Bp = () => pt(hid(x, y + 1), x, y + 1, x + 1, y + 1);
    const Lp = () => pt(vid(x, y), x, y, x, y + 1), Rp = () => pt(vid(x + 1, y), x + 1, y, x + 1, y + 1);
    switch (code) {
      case 1: case 14: link(Lp(), Bp()); break;
      case 2: case 13: link(Bp(), Rp()); break;
      case 3: case 12: link(Lp(), Rp()); break;
      case 4: case 11: link(Tp(), Rp()); break;
      case 6: case 9: link(Tp(), Bp()); break;
      case 7: case 8: link(Lp(), Tp()); break;
      default: { // saddles: the average of the four corners decides which way they join
        const mid = (at(x, y) + at(x + 1, y) + at(x + 1, y + 1) + at(x, y + 1)) / 4 >= T;
        if ((code === 5) === mid) { link(Lp(), Tp()); link(Bp(), Rp()); } else { link(Tp(), Rp()); link(Lp(), Bp()); }
      }
    }
  }
  const loops = [], seen = new Set();
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let prev = -1, cur = start;
    while (cur !== undefined && !seen.has(cur)) { seen.add(cur); loop.push(pts.get(cur)); const nb = adj.get(cur); const nx = nb[0] !== prev ? nb[0] : nb[1]; prev = cur; cur = nx; }
    if (loop.length > 12) loops.push(loop);
  }
  return loops;
}
function simplify(p, eps) {
  const n = p.length, out = [];
  const rdp = (i0, i1) => {
    const [ax, ay] = p[i0 % n], [bx, by] = p[i1 % n], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
    let md = 0, mi = -1;
    for (let i = i0 + 1; i < i1; i++) { const [x, y] = p[i % n], d = Math.abs((x - ax) * dy - (y - ay) * dx) / len; if (d > md) { md = d; mi = i; } }
    if (md > eps) { rdp(i0, mi); rdp(mi, i1); } else out.push(p[i0 % n]);
  };
  rdp(0, n >> 1); rdp(n >> 1, n);
  return out;
}
function word3D(text, cap, side, height) {
  const { shapes, advance } = traceText(text);
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: .26, bevelEnabled: true, bevelThickness: .05, bevelSize: .022, bevelSegments: 3, curveSegments: 1 });
  geo.computeBoundingBox(); const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -bb.max.z);
  const face = new THREE.MeshPhysicalMaterial({ color: cap, roughness: .26, metalness: .08, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .9 });
  const sides = new THREE.MeshPhysicalMaterial({ color: side, roughness: .38, metalness: .15, clearcoat: .6, envMapIntensity: .7 });
  const m = new THREE.Mesh(geo, [face, sides]); m.scale.setScalar(height);
  m.userData.width = (bb.max.x - bb.min.x) * height; m.userData.advance = advance * height;
  return m;
}

export function createTunnel(canvas, work, hooks = {}) {
  const renderer = makeRenderer(canvas);
  renderer.toneMappingExposure = .95;
  const FOG = 0xebe5dc; // porcelain daylight, matches the page ground
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.Fog(FOG, 8, 46);
  const camera = new THREE.PerspectiveCamera(isMobile ? 72 : 60, 1, .1, 200);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.add(new THREE.HemisphereLight(0xfff4ea, 0x9a8f84, .95));
  const camLight = new THREE.PointLight(0xffffff, 40, 22, 1.5); scene.add(camLight);

  const R = 4.4, lift0 = new THREE.Vector3(0, -.9, 0); // the camera rides a little below the tunnel's centre line
  const curve = new THREE.CatmullRomCurve3([
    [0, 0, 8], [0, 0, -10], [1.8, .2, -32], [-1.6, 0, -56], [2, .3, -80], [-1.4, 0, -104], [1, .1, -126], [0, 0, -146], [0, 0, -166],
  ].map((p) => new THREE.Vector3(...p)), false, 'catmullrom', .5);
  const segs = isMobile ? 500 : 900;
  const up = new THREE.Vector3(0, 1, 0);

  // surface patch on the tube between t0..t1 and angles a0..a1 (0 = right wall, PI/2 = ceiling, -PI/2 = floor)
  function patch(t0, t1, a0, a1, mat, inset = .02, uSteps = 120, vSteps = 8) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= uSteps; i++) {
      const t = t0 + (t1 - t0) * i / uSteps, P = curve.getPointAt(t), T = curve.getTangentAt(t);
      const side = new THREE.Vector3().crossVectors(T, up).normalize(), U = new THREE.Vector3().crossVectors(side, T).normalize();
      for (let j = 0; j <= vSteps; j++) {
        const a = a0 + (a1 - a0) * j / vSteps, r = R - inset;
        const p = P.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(U, Math.sin(a) * r);
        pos.push(p.x, p.y, p.z); uv.push(i / uSteps, j / vSteps);
      }
    }
    for (let i = 0; i < uSteps; i++) for (let j = 0; j < vSteps; j++) { const a = i * (vSteps + 1) + j, b = a + vSteps + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); scene.add(m); return m;
  }

  /* shell: satin white walls */
  const shell = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, R, isMobile ? 32 : 56, false), new THREE.MeshStandardMaterial({ color: 0xf1ebe3, roughness: .38, metalness: .05, side: THREE.BackSide, envMapIntensity: .6 }));
  scene.add(shell);
  /* road: dark glossy lane, orange edge lines, white dashes */
  const F = -Math.PI / 2;
  patch(0, 1, F - .5, F + .5, new THREE.MeshStandardMaterial({ color: 0x151b2c, roughness: .22, metalness: .3, envMapIntensity: 1.2 }), .03, 600, 6);
  const orangeLine = new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false });
  patch(0, 1, F - .55, F - .5, orangeLine, .035, 600, 1);
  patch(0, 1, F + .5, F + .55, orangeLine.clone(), .035, 600, 1);
  const dash = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let k = 0; k < 110; k++) { const t = k / 110; patch(t, t + .0035, F - .014, F + .014, dash, .04, 2, 1); }
  /* light: a glowing ceiling strip, two blue side bands, ribs every few metres */
  patch(0, 1, Math.PI / 2 - .05, Math.PI / 2 + .05, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), .03, 600, 1);
  const band = new THREE.MeshBasicMaterial({ color: 0xa9c2ff, toneMapped: false }); // sky light
  patch(0, 1, Math.PI / 2 - .62, Math.PI / 2 - .58, band, .03, 600, 1);
  patch(0, 1, Math.PI / 2 + .58, Math.PI / 2 + .62, new THREE.MeshBasicMaterial({ color: 0xffc7a1, toneMapped: false }), .03, 600, 1); // apricot light
  const rib = new THREE.MeshStandardMaterial({ color: 0xddd3c7, roughness: .5 });
  const ribs = isMobile ? 70 : 120;
  for (let k = 0; k < ribs; k++) { const t = k / ribs; patch(t, t + .0018, F + .58, F + 2 * Math.PI - .58, rib, .06, 1, 24); }
  /* the big words and orange speed stripes on the walls */
  const words = ['CREATE', 'GROW', 'SCALE', 'WEBARIES'];
  words.forEach((wd, i) => {
    const t0 = .1 + i * .22, side = i % 2 ? Math.PI : 0, s = i % 2 ? -1 : 1;
    patch(t0, t0 + .07, side + s * -.12, side + s * .4, new THREE.MeshBasicMaterial({ map: wordTexture(wd, i === 3 ? '#2A5BFF' : '#F0601A'), transparent: true, depthWrite: false }), .08, 40, 4); // in front of the ribs
    patch(t0 - .03, t0 + .1, side + s * -.36, side + s * -.31, new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false }), .075, 60, 1);
    patch(t0 - .03, t0 + .1, side + s * -.28, side + s * -.26, new THREE.MeshBasicMaterial({ color: 0x0c1326 }), .075, 60, 1);
  });

  /* work frames on the walls */
  let items = [], frameMeshes = [], players = [];
  const group = new THREE.Group(); scene.add(group);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 });
  function build(list) {
    players.forEach((p) => { if (p.video) { p.video.pause(); p.video.removeAttribute('src'); p.video.load(); } p.texture.dispose(); });
    group.clear(); frameMeshes = []; players = []; items = list;
    const n = list.length;
    list.forEach((w, i) => {
      const t = .07 + (i + .5) * (.86 / n);
      const P = curve.getPointAt(t), T = curve.getTangentAt(t);
      const side = new THREE.Vector3().crossVectors(T, up).normalize();
      const s = i % 2 ? -1 : 1;
      const land = w.media?.landscape;
      const W = land ? 3.9 : 2.05, H = land ? 2.19 : 3.64;
      const pos = P.clone().addScaledVector(side, s * (R - 1.55)).add(new THREE.Vector3(0, .3, 0));
      const g = new THREE.Group(); g.position.copy(pos);
      // turn each frame to face the visitor riding toward it
      g.lookAt(P.clone().add(new THREE.Vector3(0, .3, 0)).addScaledVector(T, -7));
      const pl = mediaTexture(w.media); players.push(pl);
      const border = new THREE.Mesh(new THREE.BoxGeometry(W + .16, H + .16, .06), frameMat);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: pl.texture, toneMapped: false }));
      face.position.z = .035; face.userData.work = w; face.userData.t = t;
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.3, H * 1.3), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(10,21,51,.35)', 'rgba(10,21,51,0)'), transparent: true, depthWrite: false }));
      shadow.position.set(.12, -.12, -.05);
      g.add(shadow, border, face); group.add(g); frameMeshes.push(face);
    });
  }
  build(work);

  /* GROW WITH US: waits in the tunnel's exit at the end of the ride, turning slowly */
  const title = new THREE.Group(); title.visible = false; scene.add(title);
  const titleMats = [];
  title.position.copy(curve.getPointAt(1)).add(new THREE.Vector3(0, -.45, 0));
  title.lookAt(curve.getPointAt(.945).add(lift0)); // face the visitor's last stop
  (document.fonts?.load('800 200px "Mona Sans"') || Promise.resolve()).catch(() => {}).then(() => {
    const grow = word3D('GROW', ORANGE, 0xc4470f, 1.35);
    const withUs = word3D('WITH US', 0x13204a, 0x34467a, .52);
    grow.position.y = .5; withUs.position.y = -.75;
    // no fog and softer reflections on the words, so the brand orange and navy stay rich
    [grow, withUs].forEach((m, i) => { m.userData.lag = i * .45; m.material.forEach((x) => { x.transparent = true; x.fog = false; x.envMapIntensity *= .55; x.clearcoat *= .6; titleMats.push(x); }); title.add(m); });
  });
  // a gentle sway, and every nine seconds one smooth full turn (WITH US follows a beat later)
  const turn = (time, lag) => { const ph = ((time - lag) % 9 + 9) % 9 / 9; return Math.sin(time * .55 - lag) * .3 + smooth(clamp((ph - .72) / .28)) * Math.PI * 2; };
  const clock = new THREE.Clock();

  /* state */
  const st = { p: 0, sp: 0, visible: false, mx: 0, my: 0, current: -1 };
  addEventListener('pointermove', (e) => { st.mx = e.clientX / innerWidth * 2 - 1; st.my = e.clientY / innerHeight * 2 - 1; });
  const resize = () => fit(renderer, camera, canvas); addEventListener('resize', resize); resize();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.style.pointerEvents = 'auto';
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(frameMeshes)[0];
    if (hit && hooks.open) hooks.open(hit.object.userData.work);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    canvas.style.cursor = ray.intersectObjects(frameMeshes).length ? 'pointer' : 'default';
  });

  const look = new THREE.Vector3(), lift = lift0;
  (function loop() {
    requestAnimationFrame(loop);
    if (!st.visible) return;
    st.sp = lerp(st.sp, st.p, .075);
    const u = .015 + st.sp * .93;
    const P = curve.getPointAt(u);
    camera.position.copy(P).add(lift).add(new THREE.Vector3(st.mx * .35, -st.my * .2, 0));
    look.copy(curve.getPointAt(Math.min(1, u + .03))).add(new THREE.Vector3(0, -.6, 0));
    camera.lookAt(look);
    camLight.position.copy(camera.position).add(new THREE.Vector3(0, 1, -3));
    /* the words fade in as the exit comes into view, and shrink to fit narrow screens */
    const show = smooth(clamp((st.sp - .8) / .14)), time = clock.getElapsedTime();
    title.visible = show > .01 && titleMats.length > 0;
    if (title.visible) {
      titleMats.forEach((m) => (m.opacity = show));
      title.children.forEach((m) => (m.rotation.y = turn(time, m.userData.lag)));
      const gw = title.children[0].userData.width, seen = 2 * camera.position.distanceTo(title.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect;
      title.scale.setScalar((.92 + show * .08) * Math.min(1, .8 * seen / gw));
    }
    /* play only the frames near the camera; report the one in view */
    let best = -1, bestD = 1e9;
    frameMeshes.forEach((f, i) => {
      const d = f.userData.t - u; const near = d > -.02 && d < .12;
      const pl = players[i];
      if (pl.video) { if (near && !pl.playing) { pl.video.play().catch(() => {}); pl.playing = true; } else if (!near && pl.playing) { pl.video.pause(); pl.playing = false; } }
      const dd = Math.abs(d - .045); if (dd < bestD) { bestD = dd; best = i; }
    });
    if (best !== st.current) { st.current = best; hooks.current && hooks.current(items[best]); }
    renderer.render(scene, camera);
  })();

  return {
    setProgress: (v) => (st.p = v),
    setVisible(v) { st.visible = v; if (!v) players.forEach((p) => { if (p.video) { p.video.pause(); p.playing = false; } }); },
    filter(list) { build(list); st.current = -1; },
  };
}
