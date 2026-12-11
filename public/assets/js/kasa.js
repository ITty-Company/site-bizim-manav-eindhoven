// «De Kasa» — процедурный ящик Three.js r170: сосновые планки, крафт-подкладка, овощи, фрукты, гранат (2 половины + зёрна), зелень, латунные весы.
// mode 'scroll' (главная): поза = чистая функция прогресса секции (?p=0.5 — стоп-кадр, скролл назад восстанавливает всё).
// mode 'basket' (winkel): ящик-корзина, добавленный товар падает в ящик (событие bm:cart). Mobile: лёгкий режим (без теней/bloom, меньше инстансов, DPR ≤ 1.25).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BM = window.BM || {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const span = (p, a, b) => ss((p - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ── canvas-текстуры ── */
function tex(w, h, paint, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  t.userData.paint = () => { x.clearRect(0, 0, w, h); paint(x, w, h); t.needsUpdate = true; };
  return t;
}
const speck = (x, w, h, n, a, col) => { for (let i = 0; i < n; i++) { x.fillStyle = col(); x.globalAlpha = a * rnd(); x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } x.globalAlpha = 1; };
const pineTex = () => tex(512, 128, (x, w, h) => {
  x.fillStyle = '#e6c894'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { x.strokeStyle = rnd() > .5 ? 'rgba(170,120,62,.35)' : 'rgba(250,226,180,.4)'; x.lineWidth = .6 + rnd() * 2.2; x.beginPath(); const y = rnd() * h; x.moveTo(0, y); for (let k = 0; k <= 10; k++) x.lineTo(k * w / 10, y + Math.sin(k * .9 + y) * 3 * rnd()); x.stroke(); }
  for (let k = 0; k < 2; k++) { const cx = rnd() * w, cy = rnd() * h; for (let r = 9; r > 1; r -= 2) { x.strokeStyle = `rgba(120,78,36,${.15 + (9 - r) * .05})`; x.beginPath(); x.ellipse(cx, cy, r * 1.8, r, 0, 0, 7); x.stroke(); } }
  speck(x, w, h, 1200, .2, () => '#8a6436');
});
const kraftTex = () => tex(512, 512, (x, w, h) => {
  x.fillStyle = '#b98d5a'; x.fillRect(0, 0, w, h); speck(x, w, h, 9000, .22, () => rnd() > .5 ? '#8a6436' : '#d8b886');
  x.strokeStyle = 'rgba(80,50,20,.18)'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(rnd() * w, 0); x.lineTo(rnd() * w, h); x.stroke(); }
});
const labelTex = () => tex(512, 128, (x, w, h) => {
  x.fillStyle = '#e6c894'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(29,107,58,.92)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 86px "Big Shoulders Stencil", Impact, sans-serif'; x.fillText('BİZİM · KASA 07', w / 2, h / 2 + 4);
});
const naceTex = () => tex(256, 256, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); g.addColorStop(0, '#f6d9c8'); g.addColorStop(.85, '#f0c4ae'); g.addColorStop(1, '#a8142c');
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,240,225,.9)'; x.lineWidth = 5;
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(w / 2, h / 2); const a = i * 1.047 + .3; x.quadraticCurveTo(w / 2 + Math.cos(a + .4) * 60, h / 2 + Math.sin(a + .4) * 60, w / 2 + Math.cos(a) * 118, h / 2 + Math.sin(a) * 118); x.stroke(); }
});
const dialTex = () => tex(256, 256, (x, w, h) => {
  x.fillStyle = '#f6eedc'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.strokeStyle = '#2A1A24'; x.fillStyle = '#2A1A24'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let k = 0; k <= 50; k++) { const a = -Math.PI * .75 + k / 50 * Math.PI * 1.5, r1 = k % 10 ? 104 : 96; x.lineWidth = k % 10 ? 1.5 : 3; x.beginPath(); x.moveTo(128 + Math.sin(a) * 114, 128 - Math.cos(a) * 114); x.lineTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1); x.stroke();
    if (k % 10 === 0) { x.font = '700 22px "Big Shoulders Stencil", Impact, sans-serif'; x.fillText(String(k / 10), 128 + Math.sin(a) * 80, 128 - Math.cos(a) * 80); } }
  x.font = '800 24px "Big Shoulders Stencil", Impact, sans-serif'; x.fillStyle = '#1D6B3A'; x.fillText('TERAZİ', 128, 176); x.font = '600 14px Georgia, serif'; x.fillStyle = '#6B5A4E'; x.fillText('kg', 128, 200);
});

/* ── геометрия ── */
const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
const dmy = new THREE.Object3D();
function inst(geo, mat, n, fill) { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { dmy.position.set(0, 0, 0); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1, 1); fill(i, dmy); dmy.updateMatrix(); m.setMatrixAt(i, dmy.matrix); } m.castShadow = true; m.receiveShadow = true; return m; }

const CW = 1.6, CD = 1.0, CH = 0.62;
function buildKasa(Q) {
  const pine = pineTex(), kraft = kraftTex(), lab = labelTex(), nace = naceTex(), dial = dialTex();
  document.fonts && document.fonts.ready.then(() => { lab.userData.paint(); dial.userData.paint(); });
  const M = {
    wood: phys({ map: pine, roughness: .62, clearcoat: .15, clearcoatRoughness: .6, emissive: '#ffb84a', emissiveIntensity: 0 }),
    label: std({ map: lab, roughness: .7 }),
    kraft: phys({ map: kraft, roughness: .95, sheen: .6, sheenColor: '#f2dcb0', side: THREE.DoubleSide }),
    tomato: phys({ color: '#d1261a', roughness: .22, clearcoat: .8, clearcoatRoughness: .2 }), calyx: std({ color: '#2f6b23', roughness: .6 }),
    aub: phys({ color: '#3a1238', roughness: .15, clearcoat: 1, clearcoatRoughness: .08 }), pepper: phys({ color: '#4f9a2a', roughness: .25, clearcoat: .7 }),
    lemon: phys({ color: '#f2c81e', roughness: .45, clearcoat: .3 }), grape: phys({ color: '#4a1d4f', roughness: .2, clearcoat: .9, sheen: .4, sheenColor: '#b8a0c8' }),
    fig: phys({ color: '#5b2a4a', roughness: .5, sheen: .8, sheenColor: '#a07090' }),
    nar: phys({ color: '#a8142c', roughness: .32, clearcoat: .7, clearcoatRoughness: .25 }), nace: std({ map: nace, roughness: .6, side: THREE.DoubleSide }),
    seed: phys({ color: '#c8102e', roughness: .08, clearcoat: 1, transmission: Q.hi ? .2 : 0, thickness: .02, emissive: '#7a0010', emissiveIntensity: .35 }),
    herb: std({ color: '#2f7a2d', roughness: .7, side: THREE.DoubleSide }), stem: std({ color: '#6fa64a', roughness: .7 }), band: std({ color: '#B3122E', roughness: .4 }),
    brass: phys({ color: '#c9973a', metalness: .9, roughness: .28, clearcoat: .4 }), dial: std({ map: dial, roughness: .5 }), needle: std({ color: '#B3122E', roughness: .4, emissive: '#5a0010', emissiveIntensity: .3 }),
    glass: phys({ color: '#ffffff', roughness: .04, transmission: Q.hi ? .9 : 0, transparent: true, opacity: Q.hi ? 1 : .25, thickness: .01 }),
  };
  const layers = [];
  const L = (fn) => { const g = new THREE.Group(); fn(g); layers.push(g); return g; };
  const S = Q.hi ? 1 : .45;   // доля деталей на mobile

  // 0 — Latten: сосновый ящик (стойки, борта, дно, этикетка)
  L(g => {
    const sides = { f: new THREE.Group(), b: new THREE.Group(), l: new THREE.Group(), r: new THREE.Group(), d: new THREE.Group() };
    Object.values(sides).forEach(s => g.add(s));
    [.09, .31, .53].forEach((y, k) => {
      const lf = mesh(new RoundedBoxGeometry(CW, .14, .028, 2, .01), M.wood); lf.position.set(0, y, CD / 2); sides.f.add(lf);
      const lb = mesh(new RoundedBoxGeometry(CW, .14, .028, 2, .01), M.wood); lb.position.set(0, y, -CD / 2); sides.b.add(lb);
      const ll = mesh(new RoundedBoxGeometry(.028, .14, CD, 2, .01), M.wood); ll.position.set(-CW / 2, y, 0); sides.l.add(ll);
      const lr = mesh(new RoundedBoxGeometry(.028, .14, CD, 2, .01), M.wood); lr.position.set(CW / 2, y, 0); sides.r.add(lr);
      if (k === 1) { const lbl = mesh(new THREE.PlaneGeometry(.92, .115), M.label, false); lbl.position.set(0, y, CD / 2 + .0145); sides.f.add(lbl); }
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const p = mesh(new THREE.BoxGeometry(.06, CH, .06), M.wood); p.position.set(sx * (CW / 2 - .045), CH / 2, sz * (CD / 2 - .045)); (sz > 0 ? sides.f : sides.b).add(p); });
    for (let i = 0; i < 5; i++) { const d = mesh(new RoundedBoxGeometry(CW - .04, .022, .17, 2, .006), M.wood); d.position.set(0, .011, -CD / 2 + .1 + i * .2); sides.d.add(d); }
    g.userData.sides = sides;
  });
  // 1 — Voering: крафт-бумага, края загнуты вверх
  L(g => {
    const geo = new THREE.PlaneGeometry(CW - .08, CD - .08, 40, 26), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), ex = Math.max(0, Math.abs(x) - (CW / 2 - .26)) / .22, ey = Math.max(0, Math.abs(y) - (CD / 2 - .24)) / .2;
      a.setZ(i, (ex * ex + ey * ey) * .16 + Math.sin(x * 23 + y * 7) * .006 + Math.cos(y * 19 - x * 5) * .005); }
    geo.computeVertexNormals(); const m = mesh(geo, M.kraft, false); m.rotation.x = -Math.PI / 2; m.position.y = .03; g.add(m);
  });
  // 2 — Groente: помидоры, баклажаны, длинный перец
  L(g => {
    const nT = Math.round(13 * S + 3), tp = [];
    const tom = inst(new THREE.SphereGeometry(.082, Q.hi ? 22 : 14, Q.hi ? 16 : 10), M.tomato, nT, (i, d) => { const x = -.62 + (i % 5) * .145 + (rnd() - .5) * .03, z = -.12 + Math.floor(i / 5) * .15 + (rnd() - .5) * .03;
      d.position.set(x, .1 + (i % 3) * .015, z); d.scale.set(1, .82, 1); d.rotation.y = rnd() * 6; tp.push(d.position.clone()); });
    g.add(tom);
    g.add(inst(new THREE.ConeGeometry(.03, .02, 5), M.calyx, nT, (i, d) => { d.position.copy(tp[i]).add(V(0, .068, 0)); d.rotation.y = rnd() * 6; }));
    const aubG = lathe([[0, 0], [.04, .01], [.07, .07], [.078, .15], [.06, .23], [.032, .28], [.02, .3]], Q.hi ? 24 : 14);
    [[-.5, -.34], [-.28, -.38], [-.05, -.32]].forEach(([x, z], k) => { const a = mesh(aubG, M.aub); a.rotation.set(0, .3 * k, Math.PI / 2 + .1); a.position.set(x + .15, .09, z); g.add(a);
      const c = mesh(new THREE.ConeGeometry(.035, .06, 6), M.calyx); c.position.set(x + .15 - .3, .1, z); c.rotation.z = Math.PI / 2; g.add(c); });
    for (let k = 0; k < 4; k++) { const pts = []; for (let j = 0; j < 10; j++) { const t = j / 9; pts.push(V(-.55 + t * .36 + k * .1, .16 + Math.sin(t * 3) * .02 + k * .006, .3 + Math.sin(t * 2.4 + k) * .04 - k * .03)); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .017 * (1 - k * .06), 8), M.pepper)); }
  });
  // 3 — Fruit: лимоны, виноград, инжир
  L(g => {
    g.add(inst(new THREE.SphereGeometry(.07, Q.hi ? 20 : 12, Q.hi ? 14 : 8), M.lemon, Math.round(8 * S + 2), (i, d) => { d.position.set(.22 + (i % 4) * .13, .1 + (i % 2) * .02, -.32 + Math.floor(i / 4) * .14); d.scale.set(1, .9, 1.3); d.rotation.set(rnd(), rnd() * 6, rnd()); }));
    const nG = Math.round(28 * S + 6);
    g.add(inst(new THREE.SphereGeometry(.027, 12, 8), M.grape, nG, (i, d) => { const t = i / nG, a = i * 2.4, r = .1 * (1 - t) + .02; d.position.set(.58 + Math.cos(a) * r, .1 + rnd() * .05 + (1 - t) * .04, .05 + t * .32 + Math.sin(a) * r * .5); }));
    const figG = lathe([[0, 0], [.035, .01], [.055, .05], [.05, .09], [.025, .12], [.008, .14]], 18);
    [[.25, .25], [.36, .3], [.3, .4]].forEach(([x, z]) => { const f = mesh(figG, M.fig); f.position.set(x, .06, z); f.rotation.set(rnd() * .5, rnd() * 6, Math.PI / 2 * rnd()); g.add(f); });
  });
  // 4 — Nar: гранат из двух половин + зёрна
  L(g => {
    const R = .13, halves = [];
    [1, -1].forEach(s => {
      const h = new THREE.Group();
      h.add(mesh(new THREE.SphereGeometry(R, Q.hi ? 36 : 20, Q.hi ? 24 : 14, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), M.nar));
      const face = mesh(new THREE.CircleGeometry(R * .985, 40), M.nace, false); face.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; face.position.x = s * .001; h.add(face);
      const nS = Math.round(120 * S);
      h.add(inst(new THREE.IcosahedronGeometry(.0125, 0), M.seed, nS, (i, d) => { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * R * .86; d.position.set(-s * (.004 + rnd() * .006), Math.sin(a) * r, Math.cos(a) * r); d.scale.set(.8, 1.15, .9); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); }));
      if (s > 0) { const cr = new THREE.Group(); cr.add(mesh(new THREE.CylinderGeometry(.03, .04, .035, 12), M.nar)); for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(.012, .04, 5), M.nar); c.position.set(Math.cos(k * 1.256) * .025, .03, Math.sin(k * 1.256) * .025); c.rotation.set(Math.sin(k * 1.256) * .5, 0, -Math.cos(k * 1.256) * .5); cr.add(c); } cr.position.y = R; h.add(cr); }
      h.userData.s = s; halves.push(h); g.add(h);
    });
    const nSp = Math.round(60 * S), spill = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0125, 0), M.seed, nSp); spill.castShadow = true; g.add(spill);
    const sp = Array.from({ length: nSp }, (_, i) => ({ a: rnd() * 6.28, r: .16 + rnd() * .22, h: .05 + rnd() * .25, rot: rnd() * 6 }));
    g.userData = { halves, spill, sp, R };
  });
  // 5 — Kruiden: пучок петрушки, перевязан красной резинкой
  L(g => {
    const nS = Math.round(26 * S + 6), nL = Math.round(110 * S + 20);
    g.add(inst(new THREE.CylinderGeometry(.004, .005, .34, 5), M.stem, nS, (i, d) => { const a = (i / nS - .5) * .5; d.position.set(-.1, 0, (i / nS - .5) * .05); d.rotation.set(0, 0, Math.PI / 2 + a); }));
    const leaf = new THREE.CircleGeometry(.028, 7); { const a = leaf.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 40) * .004); leaf.computeVertexNormals(); }
    g.add(inst(leaf, M.herb, nL, (i, d) => { const t = rnd(), a = rnd() * 6.28; d.position.set(.08 + t * .2, Math.sin(a) * (.03 + t * .08), Math.cos(a) * (.03 + t * .1)); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.setScalar(.7 + rnd() * .6); }));
    const b = mesh(new THREE.TorusGeometry(.03, .007, 8, 20), M.band); b.rotation.y = Math.PI / 2; b.position.x = -.12; g.add(b);
  });
  // 6 — Terazi: латунные подвесные весы (чаша в начале координат)
  L(g => {
    g.add(mesh(lathe([[0, 0], [.18, .005], [.27, .05], [.285, .07], [.275, .072], [.17, .02], [0, .015]], Q.hi ? 40 : 24), M.brass));
    for (let k = 0; k < 3; k++) { const a = k * 2.094, A = V(Math.cos(a) * .25, .07, Math.sin(a) * .25), B = V(0, .56, 0), dir = B.clone().sub(A);
      const ch = mesh(new THREE.CylinderGeometry(.0035, .0035, dir.length(), 5), M.brass); ch.position.copy(A).add(B).multiplyScalar(.5);
      ch.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize()); g.add(ch); }
    const body = new THREE.Group(); body.position.y = .72; g.add(body);
    const cas = mesh(new THREE.CylinderGeometry(.17, .17, .06, Q.hi ? 40 : 24), M.brass); cas.rotation.x = Math.PI / 2; body.add(cas);
    const face = mesh(new THREE.CircleGeometry(.15, 40), M.dial, false); face.position.z = .031; body.add(face);
    const gl = mesh(new THREE.CircleGeometry(.15, 40), M.glass, false); gl.position.z = .036; body.add(gl);
    const nd = new THREE.Group(); nd.position.z = .034; body.add(nd);
    const ndl = mesh(new THREE.BoxGeometry(.008, .12, .004), M.needle, false); ndl.position.y = .05; nd.add(ndl); const hub = mesh(new THREE.CylinderGeometry(.012, .012, .01, 12), M.brass, false); hub.rotation.x = Math.PI / 2; nd.add(hub);
    const hk = mesh(new THREE.TorusGeometry(.045, .009, 8, 24, Math.PI * 1.5), M.brass); hk.position.y = .24; hk.rotation.z = Math.PI * .25; body.add(hk);
    const rod = mesh(new THREE.CylinderGeometry(.006, .006, 8, 6), M.brass, false); rod.position.y = .24 + .045 + 4; body.add(rod);   // подвес уходит вверх, за кадр
    const st = mesh(new THREE.CylinderGeometry(.008, .008, .18, 8), M.brass); st.position.y = -.17; body.add(st);
    g.userData = { needle: nd };
  });
  return { layers, M };
}

/* ── сцена ── */
export function initKasa(root, mode = 'scroll') {
  const cv = root.querySelector('.k3-cv'); if (!cv) return;
  const mob = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer:coarse)').matches, RM = !!BM.RM, SCROLL = mode === 'scroll';
  const Q = { hi: !mob, dpr: Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75) };
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !mob, powerPreference: 'high-performance', alpha: false }); if (!R.capabilities.isWebGL2) throw 0; }
  catch (e) { root.classList.add('no-gl'); return; }
  R.setPixelRatio(Q.dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.outputColorSpace = THREE.SRGBColorSpace;
  R.shadowMap.enabled = Q.hi; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const BG = '#13231B';
  const S = new THREE.Scene(); S.background = new THREE.Color(BG); S.fog = new THREE.Fog(BG, 8, 18);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .45;
  const C = new THREE.PerspectiveCamera(34, 1, .05, 50);
  const hemi = new THREE.HemisphereLight('#ffe6b8', '#1d3a2a', .8); S.add(hemi);
  const key = new THREE.DirectionalLight('#ffd9a0', 2.6); key.position.set(2.5, 5, 3); key.castShadow = Q.hi; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4.5, bottom: -1.5, near: .5, far: 14 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; S.add(key);
  const rim = new THREE.DirectionalLight('#9ec8b0', .9); rim.position.set(-3, 2.2, -3); S.add(rim);
  const glow = new THREE.PointLight('#ff6a4a', 0, 3, 1.5); S.add(glow);
  // пол: тёмная терраццо-плоскость + мягкая тень
  const floorT = tex(512, 512, (x, w, h) => { x.fillStyle = '#1b3226'; x.fillRect(0, 0, w, h); speck(x, w, h, 2600, .5, () => ['#2e4a3a', '#d9c8a0', '#0e1a13', '#6b5a4e'][(rnd() * 4) | 0]); }, [8, 8]);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), std({ map: floorT, roughness: .85 }), false); floor.rotation.x = -Math.PI / 2; floor.position.y = -.005; S.add(floor);
  const blob = mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshBasicMaterial({ map: tex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false }), false);
  blob.rotation.x = -Math.PI / 2; blob.position.y = .002; S.add(blob);

  const world = new THREE.Group(); S.add(world);
  const { layers, M } = buildKasa(Q); layers.forEach(l => world.add(l));
  // материалы — копии на слой, чтобы приглушать нефокусные
  layers.forEach(layer => { const seen = new Map(), mats = [];
    layer.traverse(o => { if (!o.material) return; const one = m => { if (!seen.has(m)) { const c = m.clone(); seen.set(m, c); mats.push({ m: c, c: c.color.clone(), e: c.emissive ? c.emissive.clone() : null }); } return seen.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
    layer.userData.mats = mats; layer.userData.dim = 0; });
  const woodMat = layers[0].userData.mats.find(q => q.m.map && q.m.emissiveIntensity !== undefined && q.m.clearcoat !== undefined);

  // позы: покой (в ящике) и разлёт (стопка слоёв с выносом влево/вправо)
  const REST = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(.05, .14, .2), V(.12, .19, -.26), V(1.45, .55, -.35)];
  const EXP = [V(0, 0, 0), V(-.25, .66, 0), V(.3, 1.12, 0), V(-.3, 1.55, 0), V(.3, 1.95, .05), V(-.25, 2.3, 0), V(.32, 2.55, -.05)];
  const ANCH = [V(-.8, .35, .5), V(-.75, .2, .3), V(.55, .2, .2), V(-.8, .15, .2), V(.15, .12, 0), V(-.4, .02, 0), V(.2, .72, 0)];   // точки выносок в локальных координатах слоя
  const FOC_ORDER = [0, 1, 2, 3, 4, 5, 6];
  const wide = () => { const a = W / H; return a < .6 ? 1.75 : a < .8 ? 1.45 : a < 1.2 ? 1.3 : a < 1.5 ? 1.12 : 1; };
  const port = () => W / H < .8;
  const lx = () => (port() ? .1 : .25);
  let W = 1, H = 1;
  function camKeys() {
    const k = wide(), ks = [
      { p: 0, pos: V(lx() - .25, 1.55, 4.3 * k), look: V(lx(), port() ? .5 : .55, 0) }, { p: .08, pos: V(lx() - .25, 1.55, 4.3 * k), look: V(lx(), port() ? .5 : .55, 0) },
      { p: .19, pos: V(port() ? 1.6 : 2.3, 1.7, (port() ? 5.6 : 2.9 * k)), look: V(.1, port() ? .5 : .75, 0) }, { p: .33, pos: V(.1, 2.6, (port() ? 7.9 : 7.9 * k)), look: V(0, 1.65, 0) }];
    FOC_ORDER.forEach((i, r) => { const e = EXP[i], t = .4 + (r + .5) * .05, s = e.x >= 0 ? 1 : -1;
      const dz = (i < 2 ? (port() ? 4.8 : 3.1) : i === 6 ? 2.5 : 2.1) * (port() ? 1.05 : k > 1 ? 1.35 : 1); ks.push({ p: t, pos: V(e.x + s * .6, e.y + .75 + (i < 2 ? .45 : 0), e.z + dz), look: V(e.x * .9, e.y + (i === 6 ? .45 : .12), e.z) }); });
    ks.push({ p: .8, pos: V(0, 2.8, port() ? 7.2 : 7.2 * k), look: V(0, 1.8, 0) }, { p: .9, pos: V(1.7, 1.6, 3.9 * k), look: V(.4, .6, 0) }, { p: 1, pos: V(-.2, 1.35, 3.9 * k), look: V(lx() + .2, .65, 0) });
    return ks;
  }
  let KEYS = [];
  function camAt(p) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = ss((p - a.p) / ((b.p - a.p) || 1));
    return { pos: a.pos.clone().lerp(b.pos, t), look: a.look.clone().lerp(b.look, t) };
  }
  const focusAt = p => (p < .4 || p > .75) ? -1 : FOC_ORDER[clamp(Math.floor((p - .4) / .05), 0, 6)];
  const explodeAt = (p, i) => { const d = (6 - i) * .012; return span(p, .2 + d, .31 + d) * (1 - span(p, .755 + i * .008, .84 + i * .008)); };

  // postFX: bloom + grade (виньетка, зерно, тёплая цветокоррекция, «волна света»)
  let comp = null, grade = null, bloom = null;
  if (Q.hi) try {
    comp = new EffectComposer(R); comp.addPass(new RenderPass(S, C));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .25, .55, .9); comp.addPass(bloom);
    comp.addPass(new OutputPass());
    grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWave: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uWave;uniform vec2 uRes;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;q.x*=uRes.x/uRes.y;float d=length(q);
          c.rgb*=mix(.58,1.,smoothstep(.95,.22,d));
          c.rgb=mix(c.rgb,c.rgb*vec3(1.06,1.,.9),.45);
          float w=uWave<0.?0.:exp(-pow((vUv.x+vUv.y*.35-uWave*1.7+.2)*7.,2.))*.22;c.rgb+=w*vec3(1.,.82,.45);
          c.rgb+=(h(vUv*uRes+uTime)-.5)*.04;gl_FragColor=c;}` });
    comp.addPass(grade);
  } catch (e) { comp = null; }

  function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; REST[6].set(W / H < .8 ? .5 : 1.45, W / H < .8 ? .62 : .55, W / H < .8 ? -.6 : -.35); R.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix(); if (comp) { comp.setSize(W, H); comp.setPixelRatio(Q.dpr); } if (grade) grade.uniforms.uRes.value.set(W, H); KEYS = camKeys(); }
  addEventListener('resize', size); size();

  // DOM
  const labs = SCROLL ? [...root.querySelectorAll('.klab')] : [];
  const svg = root.querySelector('.k3-lines'), lines = [];
  if (svg) labs.forEach(() => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3.5); svg.append(l, c); lines.push([l, c]); });
  const head = root.querySelector('.k3-head'), panel = root.querySelector('.k3-panel'), end = root.querySelector('.k3-end'), prog = [...root.querySelectorAll('.kp-sl i')];
  const kpN = root.querySelector('[data-kp-n]'), kpT = root.querySelector('[data-kp-t]'), kpD = root.querySelector('[data-kp-d]');
  const sec = root.closest('section') || root;
  const sTop = () => sec.getBoundingClientRect().top + scrollY;
  const goLayer = i => { const r = FOC_ORDER.indexOf(i), p = .4 + (r + .5) * .05, y = sTop() + p * (sec.offsetHeight - innerHeight); BM.lenis ? BM.lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  labs.forEach((b, i) => { b.addEventListener('click', () => goLayer(i)); b.addEventListener('mouseenter', () => hoverDom = i); b.addEventListener('mouseleave', () => hoverDom = -1); });
  let hoverDom = -1;

  // пружины и курсор (аддитивно поверх позы)
  const spr = layers.map(() => ({ x: 0, v: 0 })), tilt = { x: 0, y: 0, vx: 0, vy: 0 };
  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(); let hover = -1, mx = .5, my = .5;
  const pointerEl = SCROLL ? root : cv;
  pointerEl.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mouse.set(mx * 2 - 1, -(my * 2 - 1)); });
  pointerEl.addEventListener('pointerleave', () => { mouse.set(9, 9); hover = -1; BM.cursorLabel && BM.cursorLabel(null); });
  const boxes = layers.map(() => new THREE.Box3());
  function pick() {
    if (mouse.x > 5) return -1; ray.setFromCamera(mouse, C); let best = -1, bd = 1e9; const hit = new THREE.Vector3();
    layers.forEach((l, i) => { if (!l.visible) return; boxes[i].setFromObject(l).expandByScalar(.01); if (ray.ray.intersectBox(boxes[i], hit)) { const d = hit.distanceTo(C.position) + (i === 0 ? .6 : 0); if (d < bd) { bd = d; best = i; } } });
    return best;
  }
  cv.addEventListener('click', () => { if (SCROLL && hover >= 0) goLayer(hover); });

  // ── режим корзины: товары падают в ящик ──
  const drops = [];
  const PROTO = { tomaat: ['r', '#d1261a', 1], sivri: ['l', '#4f9a2a', .8], kapya: ['l', '#c42a1a', .9], aubergine: ['l', '#3a1238', 1.1], courgette: ['l', '#3d7a2a', 1.1], komkommer: ['l', '#2f6b23', 1.1],
    ui: ['r', '#d9b88a', .9], aardappel: ['r', '#b89260', .9], nar: ['n', '#a8142c', 1.2], limon: ['r', '#f2c81e', .85], portakal: ['r', '#f08a1c', 1], uzum: ['r', '#4a1d4f', .6], incir: ['r', '#5b2a4a', .75],
    karpuz: ['r', '#2f6b23', 1.9], elma: ['r', '#b8261e', .95] };
  const CATP = { kruiden: ['h', '#2f7a2d', 1], slagerij: ['p', '#d8c6a8', 1], kast: ['b', '#b98d5a', 1] };
  const GEO = { r: new THREE.SphereGeometry(.075, 16, 12), l: new THREE.CapsuleGeometry(.04, .2, 4, 10), n: new THREE.SphereGeometry(.08, 18, 14), h: new THREE.CylinderGeometry(.06, .02, .26, 8), p: new RoundedBoxGeometry(.24, .08, .16, 2, .02), b: new RoundedBoxGeometry(.14, .2, .1, 2, .015) };
  const matCache = {};
  const dropMat = (c, kind) => matCache[c + kind] || (matCache[c + kind] = phys({ color: c, roughness: kind === 'p' || kind === 'b' ? .9 : .3, clearcoat: kind === 'r' || kind === 'n' || kind === 'l' ? .7 : 0 }));
  function protoFor(id) { const P = (window.BM_CART || {}).prods || {}; const c = (P[id] || {}).c; return PROTO[id] || CATP[c] || ['r', '#d1261a', 1]; }
  function slot(k) { const x = -.6 + (k % 6) * .24, z = -.3 + (Math.floor(k / 6) % 4) * .2, y = .1 + Math.floor(k / 24) * .14; return V(x + (rnd() - .5) * .04, y, z + (rnd() - .5) * .04); }
  function syncDrops(instant) {
    const st = (BM.store ? BM.store.get() : {}).items || {}, want = [];
    Object.keys(st).forEach(id => { const q = Math.min(st[id].q || 0, 4); for (let i = 0; i < q; i++) want.push(id); });
    want.splice(48);
    for (let k = drops.length - 1; k >= 0; k--) { const d = drops[k]; const idx = want.indexOf(d.id); if (idx >= 0) want.splice(idx, 1); else { world.remove(d.m); drops.splice(k, 1); } }
    want.forEach(id => { const [kind, col, sc] = protoFor(id), m = mesh(GEO[kind], dropMat(col, kind)); m.scale.setScalar(sc); const s = slot(drops.length);
      m.rotation.set(kind === 'l' ? Math.PI / 2 : 0, rnd() * 6, kind === 'h' ? Math.PI / 2 : 0); m.position.set(s.x, instant ? s.y : 2.4 + rnd() * .4, s.z); world.add(m);
      drops.push({ id, m, y: m.position.y, vy: 0, rest: s.y, done: !!instant }); });
  }
  if (!SCROLL) { syncDrops(true); addEventListener('bm:cart', () => syncDrops(false)); }

  // прогресс
  const P0 = BM.Q && BM.Q.get('p'); const frozen = P0 != null && SCROLL;
  function progress() { if (!SCROLL) return 0; const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, sec.offsetHeight - innerHeight)); }
  let lastR = 0, ps = frozen ? +P0 : progress(), vis = true, last = performance.now(), clock = 0, lastF = -2, slowT = 0, fastT = 0;
  new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '15% 0px' }).observe(root);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let fAmt = 0;

  function pose(p, dt) {
    const f = SCROLL ? focusAt(p) : -1, kf = frozen || RM ? 1 : 1 - Math.exp(-6 * dt);
    fAmt += ((f >= 0 ? 1 : 0) - fAmt) * kf;
    layers.forEach((L, i) => {
      const e = SCROLL ? explodeAt(p, i) : 0;
      L.userData.f = (L.userData.f || 0) + ((i === f ? 1 : 0) - (L.userData.f || 0)) * kf;
      tmp.copy(REST[i]).lerp(EXP[i], e);
      // «продукты подпрыгивают» 0.08–0.2: каждый слой со своей фазой
      if (SCROLL && i >= 2 && i <= 5) { const t = clamp((p - .08 - (i - 2) * .012) / .1); tmp.y += Math.sin(t * Math.PI) * .32 * (1 - e); }
      tmp.y += spr[i].x + L.userData.f * .05;
      L.position.copy(tmp); L.scale.setScalar(i >= 2 && i <= 5 ? 1 + e * .5 + L.userData.f * .15 : 1);
      L.rotation.y = e * (i % 2 ? .22 : -.22) + L.userData.f * Math.sin(clock * .7) * .18 * (i ? 1 : .3);
      // борта ящика расходятся
      if (i === 0) { const sd = L.userData.sides, o = e * .22; sd.f.position.z = o; sd.b.position.z = -o; sd.l.position.x = -o * 1.3; sd.r.position.x = o * 1.3; sd.d.position.y = -o * .15; }
      const dim = fAmt * (1 - L.userData.f) * .6;
      if (Math.abs(dim - L.userData.dim) > .002) { L.userData.dim = dim; L.userData.mats.forEach(q => { q.m.color.copy(q.c).multiplyScalar(1 - dim); if (q.e) q.m.emissive.copy(q.e).multiplyScalar(1 - dim); }); }
    });
    // гранат раскрывается, когда камера у него (и остаётся открытым в разлёте)
    const nar = layers[4].userData, open = SCROLL ? span(p, .58, .62) * (1 - span(p, .75, .8)) + span(p, .28, .34) * .25 * (1 - span(p, .58, .62)) * (1 - span(p, .75, .8)) : .3;
    nar.halves.forEach(h => { const s = h.userData.s; h.position.x = s * open * .11; h.rotation.y = s * open * 1.05; });
    const sp = SCROLL ? span(p, .6, .66) * (1 - span(p, .75, .8)) : 0;
    nar.sp.forEach((q, i) => { const a = q.a + sp * .6, r = q.r * sp; dmy.position.set(Math.cos(a) * r, -.12 * sp + Math.sin(sp * Math.PI) * q.h, Math.sin(a) * r * .8); dmy.rotation.set(q.rot, q.rot * 2, 0); dmy.scale.setScalar(sp > .01 ? 1 : .001); dmy.updateMatrix(); nar.spill.setMatrixAt(i, dmy.matrix); });
    nar.spill.instanceMatrix.needsUpdate = true;
    glow.position.copy(layers[4].position).add(V(0, .2, .3)); glow.intensity = (Q.hi ? .9 : .6) * open;
    // весы: стрелка взвешивает (чистая функция p), волна света в финале
    const nd = layers[6].userData.needle, wgt = SCROLL ? span(p, .88, .95) : .45 + Math.sin(clock * .8) * .05, wob = SCROLL && p > .95 ? Math.sin((p - .95) * 160) * Math.exp(-(p - .95) * 70) * .25 : 0;
    nd.rotation.z = -(-2.2 + wgt * 3.1 + wob);
    const wave = SCROLL ? span(p, .93, 1) : -1;
    if (grade) grade.uniforms.uWave.value = SCROLL && p > .93 ? wave : -1;
    if (woodMat) woodMat.m.emissiveIntensity = SCROLL ? Math.sin(span(p, .93, 1) * Math.PI) * .25 : 0;
    if (bloom) bloom.strength = .22 + open * .25 + (SCROLL ? Math.sin(span(p, .93, 1) * Math.PI) * .35 : 0);
    // камера
    if (SCROLL) { const c = camAt(p); C.position.copy(c.pos); C.lookAt(c.look); }
    else { const a = RM ? .6 : .6 + Math.sin(clock * .15) * .5, k = wide(); const bd = 3.9 * k * (W < 600 ? .8 : 1); C.position.set(.5 + Math.sin(a) * bd, 2.2, Math.cos(a) * bd); C.lookAt(.55, .45, 0); }
    return { f };
  }

  function labels(p, st) {
    if (!SCROLL) return;
    if (head) head.style.opacity = String(1 - span(p, .12, .19));
    if (end) end.classList.toggle('is-on', p > .9);
    const show = span(p, .27, .33) * (1 - span(p, .755, .79));
    prog.forEach((s, k) => s.classList.toggle('on', st.f >= 0 ? FOC_ORDER.indexOf(st.f) >= k : show > .5 || (p > .79 ? false : false)));
    if (panel) panel.classList.toggle('is-on', st.f >= 0);
    if (st.f !== lastF) { lastF = st.f; if (st.f >= 0 && labs[st.f]) { kpN.textContent = '0' + (st.f + 1) + ' / 07'; kpT.textContent = labs[st.f].querySelector('b').textContent; kpD.textContent = labs[st.f].querySelectorAll('span')[1].textContent; } }
    if (!labs.length || getComputedStyle(labs[0].parentElement).display === 'none') return;
    const pts = layers.map((L, i) => { tmp.copy(ANCH[i]); L.localToWorld(tmp); tmp.project(C); return { i, x: (tmp.x * .5 + .5) * W, y: (-tmp.y * .5 + .5) * H, left: false }; });
    ['L', 'R'].forEach(sd => {
      const col = pts.filter(q => (sd === 'L') === q.left).sort((a, b) => a.y - b.y); let minY = 120;
      col.forEach(q => { q.ly = Math.max(minY, Math.min(H - 170, q.y - 30)); minY = q.ly + 78; });
      for (let k = col.length - 1, maxY = H - 170; k >= 0; k--) { col[k].ly = Math.min(col[k].ly, maxY); maxY = col[k].ly - 78; }
    });
    pts.forEach(q => {
      const el = labs[q.i], lx = Math.min(W - 244, Math.max(W * .66, q.x + 140));
      const off = st.f >= 0 && st.f !== q.i, o = off ? 0 : show;
      el.style.transform = `translate(${lx.toFixed(1)}px,${q.ly.toFixed(1)}px)`; el.style.opacity = o.toFixed(3); el.style.pointerEvents = o > .3 ? 'auto' : 'none';
      el.classList.toggle('is-r', !q.left); el.classList.toggle('is-focus', st.f === q.i || hoverDom === q.i || hover === q.i);
      const [ln, c] = lines[q.i], ax = q.left ? lx + 220 : lx, ay = q.ly + 26;
      ln.setAttribute('x1', ax); ln.setAttribute('y1', ay); ln.setAttribute('x2', q.x); ln.setAttribute('y2', q.y); ln.style.opacity = (o * .85).toFixed(3);
      c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.style.opacity = o.toFixed(3);
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // в покое (скролл стоит, нет наведения, пружины спят) — 30 fps
    const idle = Math.abs((frozen ? +P0 : progress()) - ps) < 1e-4 && hover < 0 && hoverDom < 0 && spr.every(q => Math.abs(q.v) < 1e-3) && drops.every(d => d.done);
    if (idle && now - lastR < 32) return; lastR = now;
    const dtr = (now - last) / 1000, dt = Math.max(0, Math.min(.05, dtr)); last = now;
    if (!vis || document.hidden) return;
    // адаптивный DPR: медленно > 1 с → −0.12, быстро 4 с → +0.06
    if (idle) {} else if (dtr > 1 / 28) { slowT += dtr; fastT = 0; if (slowT > 1 && Q.dpr > .9) { Q.dpr = Math.max(.9, Q.dpr - .12); R.setPixelRatio(Q.dpr); size(); slowT = 0; } }
    else { fastT += dtr; slowT = 0; if (fastT > 4 && Q.dpr < Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75)) { Q.dpr = Math.min(Q.dpr + .06, mob ? 1.25 : 1.75); R.setPixelRatio(Q.dpr); size(); fastT = 0; } }
    if (!frozen && !RM) clock += dt;
    const target = frozen ? +P0 : progress();
    ps += (target - ps) * (frozen || RM ? 1 : 1 - Math.exp(-5 * dt));
    hover = RM ? -1 : pick();
    layers.forEach((_, i) => { const s = spr[i], goal = (i === hover || i === hoverDom) && i ? .08 : 0; s.v += ((goal - s.x) * 190 - s.v * 19) * dt; s.x += s.v * dt; });
    const tx = mouse.x > 5 ? 0 : (my - .5) * .06, ty = mouse.x > 5 ? 0 : (mx - .5) * .12;
    tilt.vx += ((tx - tilt.x) * 38 - tilt.vx * 8.5) * dt; tilt.x += tilt.vx * dt; tilt.vy += ((ty - tilt.y) * 38 - tilt.vy * 8.5) * dt; tilt.y += tilt.vy * dt;
    world.rotation.x = RM ? 0 : tilt.x; world.rotation.y = RM ? 0 : tilt.y + (SCROLL ? 0 : Math.sin(clock * .3) * .1);
    world.position.y = RM || frozen ? 0 : Math.sin(clock * 1.1) * .012;
    if (hover >= 0 && SCROLL) BM.cursorLabel && BM.cursorLabel('laag');
    // падения в режиме корзины (гравитация + отскок)
    for (const d of drops) { if (d.done) continue; d.vy -= 9.8 * dt; d.y += d.vy * dt; if (d.y < d.rest) { d.y = d.rest; d.vy = -d.vy * .38; if (Math.abs(d.vy) < .25) { d.vy = 0; d.done = true; } } d.m.position.y = d.y; }
    const st = pose(ps, dt);
    labels(ps, st);
    if (grade) grade.uniforms.uTime.value = frozen ? 1 : clock;
    if (comp) comp.render(); else R.render(S, C);
  }
  requestAnimationFrame(frame);
  root.classList.add('gl-ok');
  BM.kasa3d = BM.kasa3d || []; BM.kasa3d.push({ mode, get p() { return ps; }, dbg: () => ({ cam: C.position.toArray().map(v => +v.toFixed(2)), layers: layers.map(l => l.position.toArray().map(v => +v.toFixed(3))), drops: drops.length }) });
}
