// 3D set: small Indonesian shop-house street with a cobbler's stall in front of a home.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { propCard } from './chars.js';

const TL = new THREE.TextureLoader();
const texCache = {};
function tex(name, map, srgb) {
  const k = name + map; if (texCache[k]) return texCache[k];
  const t = TL.load(`assets/tex/${name}/${map}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return (texCache[k] = t);
}
// PBR material with world-ish repeat
export function pbr(name, rx = 1, ry = 1, o = {}) {
  const set = t => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
  const m = new THREE.MeshStandardMaterial({
    map: set(tex(name, 'diff', true)), normalMap: set(tex(name, 'nor')), roughnessMap: set(tex(name, 'rough')),
    color: o.color || 0xffffff, roughness: o.rough ?? 1, metalness: o.metal ?? 0, normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1),
  });
  return m;
}
const std = (c, r = 0.8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; parent && parent.add(m); return m;
}
function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// --- canvas textures ---
function signTex(text, sub, bg, fg, w = 1024, h = 256) {
  return cv(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(255,255,255,.18)'); grd.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = fg; g.textAlign = 'center'; g.font = `800 ${sub ? 104 : 120}px "Baloo 2"`; g.fillText(text, w / 2, sub ? 128 : 168);
    if (sub) { g.font = '700 54px "Baloo 2"'; g.globalAlpha = .9; g.fillText(sub, w / 2, 205); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  });
}
function windowTex(glow, curtain = '#d9c7a1') {
  return cv(256, 320, (g, w, h) => {
    g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, w, h);
    const inner = glow ? g.createLinearGradient(0, 0, 0, h) : null;
    if (glow) { inner.addColorStop(0, '#ffd59a'); inner.addColorStop(1, '#f0a050'); }
    g.fillStyle = glow ? inner : '#2b3138'; g.fillRect(18, 18, w - 36, h - 36);
    if (!glow) { const r = g.createLinearGradient(0, 18, w, h); r.addColorStop(0, 'rgba(255,255,255,.28)'); r.addColorStop(.5, 'rgba(255,255,255,0)'); r.addColorStop(.7, 'rgba(255,255,255,.12)'); g.fillStyle = r; g.fillRect(18, 18, w - 36, h - 36); }
    g.fillStyle = curtain; g.globalAlpha = .9; g.beginPath(); g.moveTo(18, 18); g.lineTo(90, 18); g.quadraticCurveTo(60, 160, 34, h - 18); g.lineTo(18, h - 18); g.fill();
    g.beginPath(); g.moveTo(w - 18, 18); g.lineTo(w - 90, 18); g.quadraticCurveTo(w - 60, 160, w - 34, h - 18); g.lineTo(w - 18, h - 18); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#f4f0e6'; g.fillRect(w / 2 - 6, 18, 12, h - 36); g.fillRect(18, h * 0.42, w - 36, 10);
    g.strokeStyle = '#7a6a55'; g.lineWidth = 6; g.strokeRect(15, 15, w - 30, h - 30);
  });
}
function doorTex() {
  return cv(256, 512, (g, w, h) => {
    const p = g.createLinearGradient(0, 0, w, 0); p.addColorStop(0, '#6b3f22'); p.addColorStop(.5, '#7d4a28'); p.addColorStop(1, '#623a20');
    g.fillStyle = p; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(40,20,8,${.1 + Math.random() * .15})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 8, h / 3, x - 8, h * 2 / 3, x + 3, h); g.stroke(); }
    g.strokeStyle = 'rgba(30,14,5,.8)'; g.lineWidth = 8;
    g.strokeRect(34, 40, w - 68, 180); g.strokeRect(34, 270, w - 68, 200);
    g.fillStyle = 'rgba(255,220,160,.25)'; g.fillRect(40, 46, w - 80, 10);
    g.fillStyle = '#d6b25a'; g.beginPath(); g.arc(w - 40, 260, 10, 0, 7); g.fill();
  });
}
function shutterMat(col) {
  const m = pbr('corrugated_iron_02', 1, 3, { color: col, metal: 0.4, rough: 1 }); m.map.rotation = Math.PI / 2; m.normalMap.rotation = Math.PI / 2; m.roughnessMap.rotation = Math.PI / 2; return m;
}

export function buildWorld(scene) {
  const W = new THREE.Group(); scene.add(W);
  // ground
  const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), pbr('asphalt_02', 14, 5.2)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 10.5); road.receiveShadow = true; W.add(road);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(70, 3.6), pbr('concrete_pavers', 28, 1.45, { color: 0xd8d0c4 })); walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.15, -4.3); walk.receiveShadow = true; W.add(walk);
  box(70, 0.16, 0.22, pbr('concrete_wall_006', 40, 0.2, { color: 0xc8c4bc }), 0, 0.08, -2.5, W);
  // painted curb stripes (black / white) — very local look
  for (let i = -30; i < 30; i++) box(0.98, 0.162, 0.225, std(i % 2 ? 0xf2f0ea : 0x2a2a2a, 0.7), i + 0.5, 0.081, -2.5, W);
  // road marking
  for (let i = -30; i < 30; i += 3) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.14), std(0xf3efe6, 0.6)); m.rotation.x = -Math.PI / 2; m.position.set(i, 0.006, 3.2); W.add(m); }

  // --- ruko row ---
  const units = [
    { x: -15.5, w: 4.5, kind: 'shop', col: 0xd9cdb0, sign: ['FOTOKOPI', 'ATK • JILID • LAMINATING', '#1f5fa8', '#fff'] },
    { x: -11, w: 4.5, kind: 'shop', col: 0xc9d9c4, sign: ['TOKO SRI REJEKI', 'SEMBAKO • KELONTONG', '#c0392b', '#fff4d6'] },
    { x: -6.5, w: 4.5, kind: 'shutter', col: 0xe3c9a8, sign: ['APOTEK SEHAT', null, '#1e8a57', '#fff'] },
    { x: -2, w: 4.6, kind: 'home', col: 0xf0e2c2 },
    { x: 2.6, w: 4.5, kind: 'shop', col: 0xbfd3dc, sign: ['SERVIS HP', 'PULSA • AKSESORIS', '#f2b705', '#1d1d1d'] },
    { x: 7.1, w: 4.5, kind: 'shutter', col: 0xe6d3c2, sign: ['BENGKEL JAYA', 'TAMBAL BAN', '#2c3e50', '#ffd04d'] },
    { x: 11.6, w: 4.5, kind: 'shop', col: 0xd8c2c9, sign: ['WARUNG MAKAN', 'BU NINGSIH', '#7d3c98', '#fff'] },
  ];
  const winGlow = [];
  for (const [i, u] of units.entries()) {
    const G = new THREE.Group(); G.position.x = u.x + u.w / 2; W.add(G);
    const H = u.kind === 'home' ? 3.6 : 7.2;
    const wall = pbr('painted_plaster_wall', u.w / 2.5, H / 2.5, { color: u.col, ns: 0.6 });
    box(u.w, H, 0.3, wall, 0, H / 2, -6.15, G);
    box(0.25, H + 0.3, 0.45, pbr('painted_plaster_wall', 0.2, 3, { color: 0xf3efe6 }), -u.w / 2 + 0.12, (H + 0.3) / 2, -5.95, G);
    if (u.kind !== 'home') {
      box(u.w, 0.5, 0.5, pbr('painted_plaster_wall', 2, 0.2, { color: 0xf4f1ea }), 0, H + 0.25, -6.0, G); // parapet
      // upper windows
      for (const s of [-1, 1]) {
        const lit = (i + s) % 3 === 0;
        const wm = new THREE.MeshStandardMaterial({ map: windowTex(lit, ['#d9c7a1', '#b9d3c9', '#e3b7a5'][i % 3]), roughness: 0.3, emissiveMap: null, emissive: 0x000000 });
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), wm); win.position.set(s * 1.05, 5.2, -5.99); G.add(win);
        if (lit) winGlow.push(wm);
        box(1.3, 0.08, 0.25, std(0xf4f1ea), s * 1.05, 4.45, -5.9, G);
      }
      // balcony slab + railing
      box(u.w, 0.18, 0.9, pbr('concrete_wall_006', 2, 0.3, { color: 0xdcd6cc }), 0, 3.9, -5.6, G);
      for (let k = 0; k < 14; k++) box(0.03, 0.75, 0.03, std(0x3d3a36, 0.5, { metalness: 0.6 }), -u.w / 2 + 0.2 + k * (u.w - 0.4) / 13, 4.37, -5.2, G);
      box(u.w - 0.2, 0.05, 0.05, std(0x3d3a36, 0.5, { metalness: 0.6 }), 0, 4.75, -5.2, G);
      // signboard
      const sgn = new THREE.Mesh(new THREE.BoxGeometry(u.w - 0.4, 0.95, 0.08), [std(0x333), std(0x333), std(0x333), std(0x333), new THREE.MeshStandardMaterial({ map: signTex(...u.sign), roughness: 0.5 }), std(0x333)]);
      sgn.position.set(0, 3.25, -5.65); sgn.castShadow = true; G.add(sgn);
      // shop front
      if (u.kind === 'shutter') { const s = new THREE.Mesh(new THREE.PlaneGeometry(u.w - 0.5, 2.7), shutterMat(0xbfc3c4)); s.position.set(0, 1.5, -5.99); G.add(s); }
      else {
        const inside = new THREE.Mesh(new THREE.PlaneGeometry(u.w - 0.5, 2.7), new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 1 })); inside.position.set(0, 1.5, -5.99); G.add(inside);
        // shelves with goods
        for (let r = 0; r < 3; r++) { box(u.w - 0.9, 0.04, 0.4, std(0x8a6a48), 0, 0.6 + r * 0.7, -5.75, G);
          for (let k = 0; k < 9; k++) box(0.22 + (k % 3) * 0.05, 0.25 + ((k * 7 + r) % 4) * 0.06, 0.2, std(new THREE.Color().setHSL(((k * 0.13 + r * 0.31 + i * 0.07) % 1), 0.55, 0.5), 0.6), -u.w / 2 + 0.7 + k * (u.w - 1.4) / 8, 0.75 + r * 0.7, -5.75, G); }
        const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff1d0 })); lamp.position.set(0, 2.75, -5.97); G.add(lamp);
      }
      // awning
      const aw = new THREE.Mesh(new THREE.PlaneGeometry(u.w - 0.1, 1.3), pbr('corrugated_iron_02', 3, 1, { color: [0x3d7ea6, 0xc0392b, 0x2e8b57, 0xd35400][i % 4], metal: 0.3 }));
      aw.material.side = THREE.DoubleSide; aw.rotation.x = -Math.PI / 2 + 0.35; aw.position.set(0, 2.92, -5.35); aw.castShadow = aw.receiveShadow = true; G.add(aw);
      // rooftop water tank + AC
      if (i % 2 === 0) { const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 20), std(0xe0742a, 0.5)); tank.position.set(u.w / 4, H + 1.0, -6.6); tank.castShadow = true; G.add(tank); }
      box(0.75, 0.5, 0.3, std(0xe9e9e6, 0.4), -u.w / 4, 6.2, -5.85, G);
    } else homeFront(G, u);
  }
  // back skyline: taller blocks + a mosque
  const sk = [0xcab9a0, 0xb8b3a8, 0xd1bfa9, 0xa9b4b8];
  for (let i = 0; i < 12; i++) { const h = 9 + ((i * 37) % 7); box(5.5, h, 4, std(sk[i % 4], 0.95), -28 + i * 5.2, h / 2, -12 - (i % 3), W); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0x3f8f6b, 0.45, { metalness: 0.2 })); dome.position.set(-9, 13, -18); W.add(dome);
  box(5, 13, 5, std(0xe8dcc6, 0.9), -9, 6.5, -18, W);
  const mn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 20, 16), std(0xeae0cc, 0.9)); mn.position.set(-4.5, 10, -19); W.add(mn);
  const mt = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2, 16), std(0x3f8f6b, 0.45)); mt.position.set(-4.5, 21, -19); W.add(mt);

  // tree in planter
  const tree = makeTree(); tree.position.set(-3.4, 0.15, -3.25); W.add(tree);
  const tree2 = makeTree(1.3, 7); tree2.position.set(8.8, 0.15, -3.2); W.add(tree2);
  // power poles + wires
  const poles = [-12, -1.2, 9.6].map(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 9, 12), std(0x9c9a94, 0.8)); p.position.set(x, 4.5, -2.75); p.castShadow = true; W.add(p); box(1.4, 0.1, 0.1, std(0x6b6760), x, 8.3, -2.75, W); return x; });
  for (let k = 0; k < 4; k++) for (let i = 0; i < poles.length - 1; i++) {
    const a = new THREE.Vector3(poles[i], 8.25 - (k % 2) * 0.02, -2.75 + (k - 1.5) * 0.4), b = new THREE.Vector3(poles[i + 1], 8.25, -2.75 + (k - 1.5) * 0.4);
    const pts = []; for (let j = 0; j <= 24; j++) { const t = j / 24; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * (0.6 + k * 0.12); pts.push(p); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 5), std(0x1c1c1c, 0.6)); W.add(w);
  }
  // the cobbler stall
  const stall = makeStall(); stall.position.set(-0.3, 0.15, -4.6); W.add(stall);
  return { W, winGlow, stall };
}

function homeFront(G, u) {
  // roof canopy (tiles), door, window, plants, doormat, low fence
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(u.w + 0.3, 2.0), pbr('clay_roof_tiles_02', 2.2, 1.0, { color: 0xc27a52 }));
  roof.material.side = THREE.DoubleSide; roof.rotation.x = -Math.PI / 2 + 0.42; roof.position.set(0, 3.55, -5.25); roof.castShadow = roof.receiveShadow = true; G.add(roof);
  box(u.w + 0.3, 3.8, 0.3, pbr('painted_plaster_wall', 2, 1.4, { color: 0xf0e2c2, ns: 0.6 }), 0, 5.6, -6.4, G); // upper wall behind roof
  for (const x of [-1.1, 1.1]) { const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), new THREE.MeshStandardMaterial({ map: windowTex(false, '#cfe0d6'), roughness: 0.3 })); w2.position.set(x, 5.3, -6.24); G.add(w2); box(1.2, 0.08, 0.22, std(0xf4f1ea), x, 4.65, -6.15, G); }
  const ros = cv(256, 64, (g) => { g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#3a342c'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32, 32, 11, 0, 7); g.fill(); } });
  const rm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: ros, roughness: 0.9 })); rm.position.set(0, 6.6, -6.24); G.add(rm);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.1), new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.6 })); door.position.set(1.0, 1.2, -5.99); door.receiveShadow = true; G.add(door);
  box(1.12, 0.1, 0.12, std(0x5a351d), 1.0, 2.3, -5.95, G); box(0.08, 2.2, 0.12, std(0x5a351d), 0.48, 1.2, -5.95, G); box(0.08, 2.2, 0.12, std(0x5a351d), 1.52, 1.2, -5.95, G);
  box(1.3, 0.22, 0.6, pbr('concrete_wall_006', 1, 0.2, { color: 0xc9c2b6 }), 1.0, 0.26, -5.7, G); // step
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.5), new THREE.MeshStandardMaterial({ map: cv(256, 160, (g, w, h) => { g.fillStyle = '#8a5a2b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 28; i++) { g.fillStyle = i % 2 ? '#a06b35' : '#7a4c22'; g.fillRect(i * 9.2, 0, 4, h); } g.strokeStyle = '#5a3a1a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }), roughness: 1 }));
  mat.rotation.x = -Math.PI / 2; mat.position.set(1.0, 0.162, -5.05); mat.receiveShadow = true; G.add(mat); mat.name = 'doormat';
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.25), new THREE.MeshStandardMaterial({ map: windowTex(false, '#e8c9a0'), roughness: 0.3 })); win.position.set(-1.0, 1.5, -5.99); G.add(win);
  box(1.5, 0.08, 0.25, std(0xf4f1ea), -1.0, 0.85, -5.9, G);
  // potted plants
  for (const [x, z, s] of [[-1.8, -5.6, 1], [-0.25, -5.65, 0.8], [1.85, -5.55, 0.9]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.12 * s, 0.3 * s, 16), std(0xb5562f, 0.8)); pot.position.set(x, 0.15 + 0.15 * s, z); pot.castShadow = true; G.add(pot);
    for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 10, 8), std(new THREE.Color().setHSL(0.29 + k * 0.01, 0.5, 0.28 + (k % 3) * 0.05), 0.7)); l.scale.set(1, 1.6, 0.6); l.position.set(x + Math.sin(k * 2.4) * 0.12 * s, 0.15 + 0.38 * s + (k % 3) * 0.08 * s, z + Math.cos(k * 2.4) * 0.08); l.rotation.z = Math.sin(k * 2.4) * 0.6; l.castShadow = true; G.add(l); }
  }
  // house number plate
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), new THREE.MeshStandardMaterial({ map: cv(128, 80, (g) => { g.fillStyle = '#1d4e89'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#fff'; g.font = '800 52px "Baloo 2"'; g.textAlign = 'center'; g.fillText('17', 64, 60); }) }));
  num.position.set(1.85, 2.0, -5.98); G.add(num);
}

function makeTree(s = 1, seed = 3) {
  const T = new THREE.Group();
  box(0.9, 0.35, 0.9, pbr('concrete_wall_006', 0.6, 0.25, { color: 0xbdb6aa }), 0, 0.17, 0, T);
  const trunkCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.08, 1.2 * s, 0), new THREE.Vector3(-0.1, 2.4 * s, 0.05), new THREE.Vector3(0.05, 3.2 * s, 0)]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 20, 0.14 * s, 10), pbr('bark_brown_02', 1, 3)); trunk.castShadow = true; T.add(trunk);
  let r = seed;
  const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const N = 1400, geo = new THREE.PlaneGeometry(0.55 * s, 0.55 * s);
  const mat = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  const im = new THREE.InstancedMesh(geo, mat, N); im.castShadow = true; im.receiveShadow = true;
  im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.45 });
  const blobs = []; for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = R() * 0.9 * s; blobs.push([Math.cos(a) * d, (3.4 + R() * 1.3) * s, Math.sin(a) * d * 0.8, (0.9 + R() * 0.5) * s]); }
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const b = blobs[i % blobs.length]; let x, y, z; do { x = R() * 2 - 1; y = R() * 2 - 1; z = R() * 2 - 1; } while (x * x + y * y + z * z > 1);
    const sh = Math.cbrt(R()) ; o.position.set(b[0] + x * b[3], b[1] + y * b[3] * 0.75, b[2] + z * b[3]);
    o.rotation.set(R() * 6.28, R() * 6.28, R() * 6.28); o.scale.setScalar(0.7 + R() * 0.6); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    const top = (o.position.y - 3.0 * s) / (2.2 * s); c.setHSL(0.22 + R() * 0.07, 0.45 + R() * 0.15, 0.22 + top * 0.12 + R() * 0.08); im.setColorAt(i, c);
  }
  T.add(im);
  return T;
}

function leafTex() {
  return cv(256, 256, (g) => {
    let r = 77; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9; i++) {
      const x = 40 + R() * 176, y = 40 + R() * 176, a = R() * 6.28, L = 50 + R() * 30;
      g.save(); g.translate(x, y); g.rotate(a);
      const gr = g.createLinearGradient(-L / 2, 0, L / 2, 0); gr.addColorStop(0, '#5f8f3a'); gr.addColorStop(1, '#9cc45a');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -L * 0.32, L / 2, 0); g.quadraticCurveTo(0, L * 0.32, -L / 2, 0); g.fill();
      g.strokeStyle = 'rgba(40,70,20,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); g.restore();
    }
  });
}

function makeStall() {
  const S = new THREE.Group();
  const wood = pbr('rough_wood', 1, 0.5, { color: 0xc89a6a });
  // low work table
  box(1.0, 0.06, 0.55, wood, 0, 0.55, 0.45, S);
  for (const [x, z] of [[-0.45, 0.22], [0.45, 0.22], [-0.45, 0.68], [0.45, 0.68]]) box(0.05, 0.55, 0.05, wood, x, 0.27, z, S);
  box(1.0, 0.25, 0.04, pbr('rough_wood', 1, 0.3, { color: 0xa87a4f }), 0, 0.35, 0.72, S);
  // tools on table
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.13, 16), std(0xd4a017, 0.4, { metalness: 0.5 })); can.position.set(0.32, 0.645, 0.4); can.castShadow = true; S.add(can);
  box(0.24, 0.03, 0.04, std(0x6b4a2b), -0.25, 0.6, 0.5, S); box(0.05, 0.05, 0.1, std(0x555, 0.4, { metalness: 0.8 }), -0.13, 0.6, 0.5, S);
  // stool
  box(0.34, 0.05, 0.34, wood, 0, 0.42, -0.1, S); for (const [x, z] of [[-0.14, -0.24], [0.14, -0.24], [-0.14, 0.04], [0.14, 0.04]]) box(0.04, 0.42, 0.04, wood, x, 0.2, z, S);
  // shoe rack (two shelves with shoes as cards)
  const R = new THREE.Group(); R.position.set(-0.95, 0, 0.15); S.add(R);
  for (const y of [0.35, 0.8]) box(0.7, 0.04, 0.35, wood, 0, y, 0, R);
  for (const x of [-0.33, 0.33]) box(0.04, 1.0, 0.35, wood, x, 0.5, 0, R);
  for (const [x, y, k] of [[-0.15, 0.37, 'shoeOld'], [0.15, 0.37, 'shoeNoSole'], [0, 0.82, 'shoeNew']]) { const c = propCard(k); c.scale.setScalar(0.62); c.position.set(x, y, 0.05); c.name = 'rackShoe'; R.add(c); }
  // umbrella
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 8), std(0xdddddd, 0.3, { metalness: 0.8 })); pole.position.set(0.15, 1.15, -0.25); S.add(pole);
  const ug = new THREE.ConeGeometry(1.35, 0.55, 16, 1, true); const cols = []; const p = ug.attributes.position;
  for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)); const seg = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8); const c = new THREE.Color(seg % 2 ? 0xf2efe6 : 0xd8432f); cols.push(c.r, c.g, c.b); }
  ug.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const um = new THREE.Mesh(ug, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, flatShading: true })); um.position.set(0.15, 2.3, -0.25); um.castShadow = true; S.add(um);
  // cardboard sign leaning on table
  const sign = propCard('sign'); sign.position.set(-0.62, 0.02, 0.82); sign.rotation.set(-0.1, 0.4, 0); S.add(sign);
  return S;
}

// HDRI sky + env
export async function loadSky(renderer, file) {
  const hdr = await new RGBELoader().loadAsync('assets/' + file);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(hdr).texture; pm.dispose();
  return { bg: hdr, env };
}
