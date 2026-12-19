// 2D cut-out characters drawn with Canvas2D, mounted as camera-facing cards in a 3D world.
// Units in drawing code = centimetres; each part has its own pixel density S (px per cm).
import * as THREE from 'three';

const INK = '#17120f';
const LW = 0.85;                       // outline width in cm (same on every part)

function canvas(wcm, hcm, S) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(wcm * S); c.height = Math.ceil(hcm * S);
  return c;
}
// fill + outline a path built by fn(g)
function sh(g, fn, fill, lw = LW, stroke = INK) {
  g.beginPath(); fn(g);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
const ell = (x, y, rx, ry, rot = 0) => g => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
const rr = (x, y, w, h, r) => g => g.roundRect(x, y, w, h, r);
function line(g, pts, w, col = INK) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
function curve(g, x0, y0, cx, cy, x1, y1, w, col = INK) {
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1);
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke();
}
// tiny deterministic noise for texture speckles
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function speckle(g, x, y, w, h, n, col, r, seed) {
  const R = rng(seed); g.fillStyle = col;
  for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x + R() * w, y + R() * h, r * (0.4 + R()), 0, 7); g.fill(); }
}

// ---------- texture → card mesh ----------
const texCache = new Map();
function makeTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
// part: {w,h,px,py,S,draw(g)} -> canvas with origin at pivot
function paint(p) {
  const c = canvas(p.w, p.h, p.S), g = c.getContext('2d');
  g.scale(p.S, p.S); g.translate(p.px, p.py); p.draw(g); return c;
}
export const tintUniform = { value: new THREE.Color(1, 1, 1) };
function cardMat(tex) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: true });
  m.onBeforeCompile = s => {
    s.uniforms.uTint = tintUniform;
    s.fragmentShader = 'uniform vec3 uTint;\n' + s.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb *= uTint;');
  };
  return m;
}
function cardGeo(p) {
  const g = new THREE.PlaneGeometry(p.w / 100, p.h / 100);
  g.translate((p.w / 2 - p.px) / 100, -(p.h / 2 - p.py) / 100, 0);
  return g;
}
function card(p, key) {
  let tex = key && texCache.get(key);
  if (!tex) { tex = makeTex(paint(p)); if (key) texCache.set(key, tex); }
  const m = new THREE.Mesh(cardGeo(p), cardMat(tex));
  m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  return m;
}
function swapTex(mesh, key, p) {
  let tex = texCache.get(key);
  if (!tex) { tex = makeTex(paint(p)); texCache.set(key, tex); }
  if (mesh.material.map !== tex) { mesh.material.map = tex; mesh.customDepthMaterial.map = tex; mesh.material.needsUpdate = true; mesh.customDepthMaterial.needsUpdate = true; }
}

// ---------- character definitions ----------
export const CAST = {
  ujang: { kid: true, skin: '#f3c79c', hair: '#1c1817', shirt: '#f6f5ef', low: '#b5262e', lowKind: 'shorts', leg: 44, torso: 38, headW: 48, headH: 46, arm: 30, sh: 15, hipW: 7, hairStyle: 'fringe', badge: true },
  bapak: { kid: false, skin: '#d39a6b', hair: '#a7a39c', shirt: '#6f8a7e', low: '#4a3a2c', lowKind: 'pants', leg: 76, torso: 50, headW: 46, headH: 52, arm: 54, sh: 20, hipW: 9, hairStyle: 'thin', mustache: true, wrinkles: true },
  bimo: { kid: true, skin: '#dca677', hair: '#231d1a', shirt: '#f6f5ef', low: '#b5262e', lowKind: 'shorts', leg: 42, torso: 40, headW: 52, headH: 46, arm: 30, sh: 17, hipW: 8, hairStyle: 'cap', cap: '#e8742a', badge: true, wide: true },
  tari: { kid: true, skin: '#f0c296', hair: '#2a1d18', shirt: '#f6f5ef', low: '#b5262e', lowKind: 'skirt', leg: 44, torso: 36, headW: 46, headH: 45, arm: 29, sh: 14, hipW: 6, hairStyle: 'pigtails', badge: true },
};

// head base: back hair, ears, skin
function headBase(C) {
  const w = C.headW, h = C.headH;
  return {
    w: w + 30, h: h + 24, px: (w + 30) / 2, py: h / 2 + 14, S: 18, draw: g => {
      if (C.hairStyle === 'pigtails') {
        for (const s of [-1, 1]) {
          sh(g, ell(s * (w / 2 + 6), 6, 6.5, 10, s * 0.4), C.hair);
          sh(g, ell(s * (w / 2 - 1), -4, 3.2, 3, 0), '#e0414b');
        }
      }
      for (const s of [-1, 1]) sh(g, ell(s * (w / 2 - 0.5), 2, 4.6, 6), C.skin);
      sh(g, g2 => { // head: slightly pear shaped
        g2.moveTo(0, -h / 2);
        g2.bezierCurveTo(w * 0.56, -h / 2, w * 0.54, h * 0.2, w * 0.36, h * 0.4);
        g2.bezierCurveTo(w * 0.2, h * 0.54, -w * 0.2, h * 0.54, -w * 0.36, h * 0.4);
        g2.bezierCurveTo(-w * 0.54, h * 0.2, -w * 0.56, -h / 2, 0, -h / 2);
      }, C.skin);
      if (C.wrinkles) { // cheek folds, drawn on skin
        curve(g, -12, 7, -14, 12, -11, 16, 0.45, 'rgba(60,30,10,.45)');
        curve(g, 12, 7, 14, 12, 11, 16, 0.45, 'rgba(60,30,10,.45)');
      }
    }
  };
}
// front hair layer
function hairFront(C) {
  const w = C.headW, h = C.headH;
  return {
    w: w + 30, h: h + 24, px: (w + 30) / 2, py: h / 2 + 14, S: 18, draw: g => {
      if (C.hairStyle === 'fringe') {
        sh(g, g2 => {
          g2.moveTo(-w * 0.5, 2);
          g2.bezierCurveTo(-w * 0.64, -h * 0.82, w * 0.64, -h * 0.86, w * 0.5, 2);
          g2.lineTo(w * 0.45, -6); g2.lineTo(w * 0.36, -9);
          const n = 7; for (let i = 0; i <= n; i++) { const x = w * 0.36 - (w * 0.72) * i / n; g2.lineTo(x + 2, -11 - (i % 2) * 3.5); g2.lineTo(x - 1.5, -15); }
          g2.lineTo(-w * 0.44, -6); g2.closePath();
        }, C.hair);
        line(g, [-6, -h * 0.42, -2, -h * 0.5 - 4], 1.1); line(g, [2, -h * 0.44, 7, -h * 0.52 - 3], 1.1);
      } else if (C.hairStyle === 'thin') {
        for (const s of [-1, 1]) sh(g, g2 => {
          g2.moveTo(s * w * 0.47, 4); g2.bezierCurveTo(s * w * 0.56, -8, s * w * 0.48, -16, s * w * 0.3, -20);
          g2.lineTo(s * w * 0.34, -13); g2.bezierCurveTo(s * w * 0.42, -6, s * w * 0.42, 0, s * w * 0.4, 6); g2.closePath();
        }, C.hair);
        curve(g, -6, -h / 2 + 1.5, -1, -h / 2 - 5, 4, -h / 2 + 0.5, 0.7); curve(g, 1, -h / 2 + 1, 5, -h / 2 - 4, 9, -h / 2 + 2, 0.7);
        curve(g, -9, -15, 0, -17, 9, -15, 0.45, 'rgba(60,30,10,.5)'); curve(g, -7, -12.5, 0, -14, 7, -12.5, 0.45, 'rgba(60,30,10,.45)');
      } else if (C.hairStyle === 'cap') {
        sh(g, g2 => { g2.moveTo(-w * 0.5, -6); g2.bezierCurveTo(-w * 0.55, -h * 0.66, w * 0.55, -h * 0.66, w * 0.5, -6); g2.closePath(); }, C.cap);
        sh(g, g2 => { g2.moveTo(w * 0.32, -h * 0.4); g2.quadraticCurveTo(w * 0.7, -h * 0.5, w * 0.72, -h * 0.3); g2.lineTo(w * 0.42, -h * 0.25); g2.closePath(); }, '#c95a1b');
        sh(g, rr(-w * 0.5, -9, w, 4, 2), '#c95a1b');
        line(g, [-w * 0.44, -5, -w * 0.47, 0], 1.6, C.hair); line(g, [w * 0.44, -5, w * 0.47, 0], 1.6, C.hair);
      } else if (C.hairStyle === 'pigtails') {
        sh(g, g2 => {
          g2.moveTo(-w * 0.5, 4); g2.bezierCurveTo(-w * 0.6, -h * 0.6, w * 0.6, -h * 0.6, w * 0.5, 4);
          g2.lineTo(w * 0.42, -8); g2.quadraticCurveTo(0, -16, -w * 0.42, -8); g2.closePath();
        }, C.hair);
        curve(g, -2, -h * 0.46, 1, -h * 0.3, -1, -13, 0.5, 'rgba(255,255,255,.25)');
      }
    }
  };
}
// face layer: expression
// st: {e: expression, m: mouth open 0..1, b: blink, lx: look x (-1..1), ly}
function faceLayer(C, st) {
  const w = C.headW, h = C.headH;
  return {
    w: w + 30, h: h + 24, px: (w + 30) / 2, py: h / 2 + 14, S: 18, draw: g => {
      const e = st.e, ex = C.kid ? 9 : 9.5, ey = C.kid ? -1 : -2;
      const big = e === 'shock';
      const cry = e === 'cry' || e === 'teary' || e === 'crysmile';
      // blush
      if (C.kid || e === 'ashamed') {
        const a = e === 'ashamed' || e === 'angry' ? 0.55 : 0.28;
        for (const s of [-1, 1]) sh(g, ell(s * 14, 7, 4.5, 2.6), `rgba(240,110,110,${a})`, 0);
      }
      // eyes
      const happyEyes = e === 'laugh' || e === 'soft' || e === 'crysmile' || st.b;
      for (const s of [-1, 1]) {
        const x = s * ex;
        if (happyEyes) {
          if (st.b && !(e === 'laugh' || e === 'soft' || e === 'crysmile')) curve(g, x - 4, ey + 1, x, ey + 2.2, x + 4, ey + 1, 0.9);
          else curve(g, x - 4.2, ey + 1.5, x, ey - 3.2, x + 4.2, ey + 1.5, 1.0);
        } else {
          const rx = big ? 5.4 : 4.4, ry = big ? 6.6 : (e === 'angry' ? 4.3 : 5.2);
          sh(g, ell(x, ey, rx, ry), '#ffffff', 0.6);
          if (cry) sh(g, g2 => { g2.ellipse(x, ey, rx - 0.4, ry - 0.4, 0, 0.15, Math.PI - 0.15); }, 'rgba(120,190,255,.55)', 0);
          const pr = big ? 1.6 : (e === 'angry' ? 1.9 : 2.4);
          let lx = st.lx || 0, ly = st.ly || 0;
          if (e === 'sad' || e === 'ashamed' || cry) ly += 1;
          sh(g, ell(x + lx * (rx - pr - 0.6), ey + 0.6 + ly * 1.6, pr, pr * 1.08), INK, 0);
          sh(g, ell(x + lx * (rx - pr - 0.6) + 0.8, ey - 0.4 + ly * 1.6, pr * 0.32, pr * 0.32), '#fff', 0);
        }
        // brows
        const bw = C.kid ? 1.6 : 1.4, bc = C.mustache ? '#55524c' : INK;
        if (e === 'angry') line(g, [x - s * 5, ey - 6.5, x + s * 4.5, ey - 10.5], bw + 0.4, bc);
        else if (e === 'sad' || cry || e === 'ashamed') line(g, [x - s * 4.5, ey - 11.5, x + s * 4.5, ey - 8], bw, bc);
        else if (big) curve(g, x - 4.5, ey - 12, x, ey - 15, x + 4.5, ey - 12, bw, bc);
        else if (e === 'mock') line(g, s < 0 ? [x - 4.5, ey - 9, x + 4.5, ey - 9.5] : [x - 4.5, ey - 12.5, x + 4.5, ey - 10], bw, bc);
        else curve(g, x - 4.5, ey - 9.5, x, ey - 11.5, x + 4.5, ey - 9.5, bw, bc);
      }
      // nose
      curve(g, -1.2, 3.5, 1.6, 6.5, -0.8, 7.5, 0.7);
      // mouth
      const my = C.kid ? 12 : 13, m = st.m || 0;
      const openMouth = (wd, ht, teeth) => {
        sh(g, g2 => { g2.moveTo(-wd, my - ht * 0.25); g2.quadraticCurveTo(0, my - ht * 0.45, wd, my - ht * 0.25); g2.quadraticCurveTo(wd * 0.8, my + ht, 0, my + ht); g2.quadraticCurveTo(-wd * 0.8, my + ht, -wd, my - ht * 0.25); }, '#5b1414', 0.7);
        sh(g, ell(0, my + ht * 0.62, wd * 0.55, ht * 0.28), '#d9595f', 0);
        if (teeth) sh(g, rr(-wd * 0.7, my - ht * 0.32, wd * 1.4, ht * 0.26, 0.6), '#fff', 0);
      };
      if (e === 'laugh') openMouth(6.5, 6 + m * 2, true);
      else if (e === 'angry') { if (m > 0.05) openMouth(5.2, 2.5 + m * 5, true); else curve(g, -5, my + 2, 0, my - 1.5, 5, my + 2, 1.0); }
      else if (e === 'shock') sh(g, ell(0, my + 1.5, 2.6 + m, 3.2 + m * 1.5), '#5b1414', 0.7);
      else if (e === 'smile' || e === 'soft' || e === 'crysmile' || e === 'mock') {
        if (m > 0.05) { openMouth(5, 2 + m * 3.5, true); }
        else if (e === 'mock') curve(g, -4, my, 1, my + 3, 6, my - 2, 1.0);
        else curve(g, -5, my - 0.5, 0, my + 4, 5, my - 0.5, 1.0);
      } else if (e === 'sad' || cry || e === 'ashamed') {
        if (m > 0.05) { const ht = 2.2 + m * 3.6, wd = 4.6; sh(g, g2 => { g2.moveTo(-wd, my + ht); g2.quadraticCurveTo(0, my - ht * 0.9, wd, my + ht); g2.quadraticCurveTo(0, my + ht * 0.7, -wd, my + ht); }, '#5b1414', 0.7); sh(g, ell(0, my + ht * 0.78, wd * 0.45, ht * 0.16), '#d9595f', 0); }
        else if (e === 'ashamed') line(g, [-3.5, my + 1, -1.5, my, 0, my + 1, 1.5, my, 3.5, my + 1], 0.9);
        else curve(g, -4.5, my + 2.2, 0, my - 1.5, 4.5, my + 2.2, 1.0);
      } else { // neutral
        if (m > 0.05) openMouth(4, 1.6 + m * 3.6, false); else line(g, [-3.5, my + 0.5, 3.5, my + 0.5], 1.0);
      }
      if (C.mustache) sh(g, g2 => {
        g2.moveTo(0, my - 3.6); g2.bezierCurveTo(4, my - 6.2, 9.5, my - 4.5, 10, my - 1.4); g2.quadraticCurveTo(5, my - 3.2, 0, my - 2.2);
        g2.quadraticCurveTo(-5, my - 3.2, -10, my - 1.4); g2.bezierCurveTo(-9.5, my - 4.5, -4, my - 6.2, 0, my - 3.6);
      }, '#5e5a52', 0.6);
      // tears
      if (cry) for (const s of [-1, 1]) {
        const k = e === 'cry' ? 1 : 0.55;
        sh(g, g2 => { g2.moveTo(s * ex - 1.4, ey + 4.5); g2.quadraticCurveTo(s * (ex + 1.5), ey + 10 * k, s * ex + 0.6, ey + 14 * k + 2); g2.quadraticCurveTo(s * (ex - 2.5), ey + 10 * k, s * ex - 1.4, ey + 4.5); }, 'rgba(130,200,255,.9)', 0.4);
      }
      if (e === 'shock') sh(g, g2 => { g2.moveTo(w * 0.42, -10); g2.quadraticCurveTo(w * 0.47, -4, w * 0.42, -2.5); g2.quadraticCurveTo(w * 0.37, -4, w * 0.42, -10); }, '#8fd3ff', 0.5);
      if (e === 'angry') { line(g, [w * 0.38, -h * 0.42, w * 0.44, -h * 0.36], 0.9, '#d2232a'); line(g, [w * 0.44, -h * 0.44, w * 0.38, -h * 0.34], 0.9, '#d2232a'); }
    }
  };
}
function bodyPart(C) {
  const t = C.torso, sw = C.sh, bw = C.wide ? sw + 3 : sw + 1;
  return {
    w: sw * 2 + 14, h: t + 26, px: sw + 7, py: t + 6, S: 12, draw: g => {
      const top = -t + 2;
      if (C.lowKind === 'skirt') sh(g, g2 => { g2.moveTo(-bw + 1, -4); g2.lineTo(bw - 1, -4); g2.lineTo(bw + 4, 12); g2.lineTo(-bw - 4, 12); g2.closePath(); }, C.low);
      if (C.lowKind === 'shorts') sh(g, g2 => { g2.moveTo(-bw, -6); g2.lineTo(bw, -6); g2.lineTo(bw + 1, 10); g2.lineTo(2, 10); g2.lineTo(0, 3); g2.lineTo(-2, 10); g2.lineTo(-bw - 1, 10); g2.closePath(); }, C.low);
      if (C.lowKind === 'pants') sh(g, g2 => { g2.moveTo(-bw + 1, -8); g2.lineTo(bw - 1, -8); g2.lineTo(bw, 8); g2.lineTo(-bw, 8); g2.closePath(); }, C.low);
      // shirt
      sh(g, g2 => {
        g2.moveTo(-sw + 2, top); g2.quadraticCurveTo(0, top - 2, sw - 2, top);
        g2.quadraticCurveTo(sw + 2, top + 2, bw + 0.5, top + 10);
        g2.lineTo(bw, C.lowKind === 'pants' ? -6 : -4); g2.quadraticCurveTo(0, C.lowKind === 'pants' ? -4 : -2, -bw, C.lowKind === 'pants' ? -6 : -4);
        g2.lineTo(-bw - 0.5, top + 10); g2.quadraticCurveTo(-sw - 2, top + 2, -sw + 2, top); g2.closePath();
      }, C.shirt);
      // collar
      sh(g, g2 => { g2.moveTo(-6, top); g2.lineTo(0, top + 6); g2.lineTo(6, top); g2.lineTo(3.5, top + 7.5); g2.lineTo(0, top + 6); g2.lineTo(-3.5, top + 7.5); g2.closePath(); }, C.shirt, 0.6);
      line(g, [0, top + 6, 0, -5], 0.45, 'rgba(0,0,0,.35)');
      for (let i = 0; i < 3; i++) sh(g, ell(1.3, top + 11 + i * 8, 0.8, 0.8), '#ddd', 0.3);
      if (C.badge) { sh(g, rr(-sw + 6, top + 8, 7, 7.5, 1.2), '#ffffff', 0.5); sh(g, ell(-sw + 9.5, top + 11.5, 2.2, 2.2), '#d9a21b', 0.3); }
      if (C.lowKind === 'pants') { // patch + belt + worn shading
        sh(g, rr(sw - 11, top + 18, 7, 6, 1), '#8f7b55', 0.5);
        for (let i = 0; i < 4; i++) line(g, [sw - 10.5 + i * 1.8, top + 18.6, sw - 10.5 + i * 1.8, top + 23.4], 0.25, '#3c2f1f');
        sh(g, rr(-bw + 1, -8.5, bw * 2 - 2, 2.6, 0.5), '#2b2118', 0.4);
        speckle(g, -sw, top + 4, sw * 2, t - 8, 26, 'rgba(255,255,255,.08)', 0.9, 3);
      }
    }
  };
}
function armPart(C, side) {
  const L = C.arm, sl = C.kid ? 9 : 13;
  return {
    w: 16, h: L + 10, px: 8, py: 3, S: 12, draw: g => {
      const skinW = C.kid ? 2.6 : 3.0;
      sh(g, g2 => { g2.moveTo(-skinW, sl - 1); g2.lineTo(skinW, sl - 1); g2.lineTo(skinW * 0.9, L - 3); g2.lineTo(-skinW * 0.9, L - 3); g2.closePath(); }, C.skin);
      if (C.kid) sh(g, g2 => { g2.moveTo(-4, -2); g2.quadraticCurveTo(0, -4, 4, -2); g2.lineTo(5, sl); g2.lineTo(-5, sl); g2.closePath(); }, C.shirt);
      else { sh(g, g2 => { g2.moveTo(-4.5, -2); g2.quadraticCurveTo(0, -4, 4.5, -2); g2.lineTo(5, sl - 3); g2.lineTo(-5, sl - 3); g2.closePath(); }, C.shirt);
        sh(g, rr(-5.3, sl - 4.5, 10.6, 4.5, 1.5), '#62796f'); }
      sh(g, ell(0, L, C.kid ? 4.2 : 5, C.kid ? 4.4 : 5.2), C.skin);
      curve(g, side * -1.5, L - 2.5, side * -3.5, L - 1, side * -2.5, L + 1.5, 0.5);
    }
  };
}
function legPart(C, side) {
  const L = C.leg;
  return {
    w: 18, h: L + 6, px: 9, py: 2, S: 12, draw: g => {
      if (C.lowKind === 'pants') {
        sh(g, g2 => { g2.moveTo(-6.5, 0); g2.lineTo(6.5, 0); g2.lineTo(5.5, L - 3); g2.lineTo(-5.5, L - 3); g2.closePath(); }, C.low);
        line(g, [side * 2, 6, side * 2.4, L - 6], 0.35, 'rgba(0,0,0,.3)');
        sh(g, rr(-5.8, L - 5, 11.6, 3.2, 0.8), '#3a2d22', 0.5); // cuff
      } else {
        const w0 = 2.6;
        sh(g, g2 => { g2.moveTo(-w0, 4); g2.lineTo(w0, 4); g2.lineTo(w0 * 0.9, L - 2); g2.lineTo(-w0 * 0.9, L - 2); g2.closePath(); }, C.skin);
        sh(g, rr(-3.1, L - 6.5, 6.2, 5, 1), '#ffffff', 0.6);
      }
    }
  };
}
// feet / shoes, front 3/4 view, pivot at ground under the ankle. kind: old | new | bare | worn
function footPart(C, side, kind) {
  const k = C.kid ? 1 : 1.3;
  return {
    w: 26 * k, h: 14 * k, px: 13 * k, py: 11 * k, S: 14, draw: g => {
      g.scale(k, k); const o = side * 3;
      if (kind === 'bare') {
        const sk = C.skin;
        sh(g, g2 => { g2.moveTo(o - 4, -8); g2.lineTo(o + 4, -8); g2.quadraticCurveTo(o + side * 9, -3, o + side * 9, -0.5); g2.quadraticCurveTo(o, 1.2, o - side * 5, -0.5); g2.closePath(); }, sk);
        for (let i = 0; i < 4; i++) sh(g, ell(o + side * (8.6 - i * 2.4) - side * 1, -0.8, 1.2, 1.1), sk, 0.4);
        if (!C.kid) { line(g, [o - 2, -4, o + 1, -2.5, o + 3, -3.6], 0.35, '#5a3a22'); line(g, [o + side * 4, -2.5, o + side * 6, -1.2], 0.35, '#5a3a22'); speckle(g, o - 5, -6, 12, 6, 10, 'rgba(70,50,30,.45)', 0.5, 9 + side); }
        return;
      }
      const base = kind === 'worn' ? '#3b2f28' : '#242222';
      if (kind === 'new') sh(g, g2 => { g2.moveTo(o - side * 6, -1.5); g2.quadraticCurveTo(o + side * 11, -2.5, o + side * 11, 0.5); g2.lineTo(o + side * 10.5, 2.2); g2.quadraticCurveTo(o, 3.2, o - side * 6.5, 1.6); g2.closePath(); }, '#9b6a3c');
      sh(g, g2 => { g2.moveTo(o - 4.5, -8); g2.lineTo(o + 4.5, -8); g2.quadraticCurveTo(o + side * 10.5, -4, o + side * 10.5, -0.6); g2.quadraticCurveTo(o, 1.4, o - side * 6, -0.6); g2.closePath(); }, base);
      line(g, [o - 2, -6, o + 2, -5.4], 0.5, '#888'); line(g, [o - 2.2, -4.2, o + 2.2, -3.6], 0.5, '#888');
      if (kind === 'new') { sh(g, ell(o + side * 5.5, -3.2, 2.6, 1, -0.2 * side), 'rgba(255,255,255,.55)', 0);
        for (let i = 0; i < 6; i++) line(g, [o - side * 5 + side * i * 2.8, 0.6, o - side * 3.8 + side * i * 2.8, 0.7], 0.4, '#f3e6c8'); }
      if (kind === 'old' && side > 0) { sh(g, ell(o + side * 8.2, -1.6, 2.2, 1.6), C.skin, 0.5); speckle(g, o - 4, -7, 14, 6, 8, 'rgba(255,255,255,.18)', 0.6, 4); }
      if (kind === 'worn') speckle(g, o - 5, -7, 15, 7, 14, 'rgba(255,255,255,.14)', 0.6, 5 + side);
    }
  };
}

// ---------- assembled character ----------
export function makeChar(id, opts = {}) {
  const C = CAST[id];
  const root = new THREE.Group(); root.name = id;
  const pivot = new THREE.Group(); root.add(pivot);          // billboard yaw + lean
  const hip = new THREE.Group(); hip.position.y = C.leg / 100; pivot.add(hip);
  const Z = i => i * 0.004;                                  // layer spacing
  const legs = [-1, 1].map(s => { const gr = new THREE.Group(); gr.position.set(s * C.hipW / 100, 0, Z(1)); hip.add(gr); const m = card(legPart(C, s), id + 'leg' + s); gr.add(m); return gr; });
  const feet = [-1, 1].map((s, i) => { const m = card(footPart(C, s, opts.shoes || 'old'), id + 'foot' + s + (opts.shoes || 'old')); m.position.set(0, -C.leg / 100, Z(1)); legs[i].add(m); return m; });
  const body = card(bodyPart(C), id + 'body'); body.position.z = Z(3); hip.add(body);
  const shoulderY = (C.torso - 4) / 100;
  const arms = [-1, 1].map(s => { const gr = new THREE.Group(); gr.position.set(s * C.sh / 100, shoulderY, s < 0 ? Z(2) : Z(4)); hip.add(gr); gr.add(card(armPart(C, s), id + 'arm' + s)); return gr; });
  const neck = new THREE.Group(); neck.position.set(0, (C.torso - 1) / 100, Z(5)); hip.add(neck);
  const head = new THREE.Group(); head.position.y = (C.headH / 2 - 2) / 100; neck.add(head);
  head.add(card(headBase(C), id + 'head'));
  const face = card(faceLayer(C, { e: 'neutral' }), null); face.position.z = Z(1); head.add(face);
  const hair = card(hairFront(C), id + 'hair'); hair.position.z = Z(2); head.add(hair);
  const props = { L: new THREE.Group(), R: new THREE.Group() };
  props.L.position.set(0, -C.arm / 100, 0.006); arms[0].add(props.L);
  props.R.position.set(0, -C.arm / 100, 0.006); arms[1].add(props.R);
  // pose state
  const ch = {
    id, C, root, pivot, hip, legs, feet, body, arms, neck, head, face, hair, props, shoes: opts.shoes || 'old',
    setShoes(kind) { if (kind === ch.shoes) return; ch.shoes = kind; feet.forEach((m, i) => swapTex(m, id + 'foot' + (i ? 1 : -1) + kind, footPart(C, i ? 1 : -1, kind))); },
    setFace(st) {
      const key = `${id}|${st.e}|${(st.m || 0) > 0.05 ? Math.round((st.m) * 4) : 0}|${st.b ? 1 : 0}|${Math.round((st.lx || 0) * 4)}|${Math.round((st.ly || 0) * 4)}`;
      const q = { ...st, m: (st.m || 0) > 0.05 ? Math.round(st.m * 4) / 4 : 0, lx: Math.round((st.lx || 0) * 4) / 4, ly: Math.round((st.ly || 0) * 4) / 4 };
      swapTex(face, key, faceLayer(C, q));
    },
    // p: {armL, armR (rad, 0 = down, + = outward/up), walk (phase, rad), walkAmt, sit (0..1), bob, lean, headTilt, squash}
    pose(p = {}) {
      const walk = p.walkAmt || 0, ph = p.walk || 0;
      const sit = p.sit || 0;
      hip.position.y = (C.leg / 100) * (1 - sit * 0.42) + Math.abs(Math.sin(ph)) * 0.025 * walk + (p.bob || 0);
      legs.forEach((l, i) => { const s = i ? 1 : -1; l.rotation.z = Math.sin(ph) * 0.38 * walk * s; l.scale.y = 1 - sit * 0.42; });
      feet.forEach(f => f.scale.y = 1 / Math.max(0.3, 1 - sit * 0.42));
      arms[0].rotation.z = -(p.armL ?? 0.12) - Math.sin(ph) * 0.35 * walk;
      arms[1].rotation.z = (p.armR ?? 0.12) - Math.sin(ph) * 0.35 * walk;
      pivot.rotation.z = p.lean || 0;
      head.rotation.z = p.headTilt || 0;
      neck.position.y = (C.torso - 1) / 100 + (p.headBob || 0);
      const sq = p.squash || 0; hip.scale.set(1 + sq * 0.5, 1 - sq, 1);
    },
  };
  ch.pose({});
  return ch;
}

// ---------- big detailed prop sprites (side views for close-ups) ----------
export function propCard(kind) {
  const P = PROPS[kind];
  return card(P, 'prop' + kind);
}
const PROPS = {
  // kid school shoe, side view, toe hole with toe peeking, peeling sole
  shoeOld: { w: 34, h: 18, px: 17, py: 16, S: 30, draw: g => {
    sh(g, g2 => { g2.moveTo(-15, -2); g2.lineTo(9, -2); g2.quadraticCurveTo(15.5, -2, 15, 0.4); g2.lineTo(-15, 0.4); g2.closePath(); }, '#5a5650');
    sh(g, g2 => { g2.moveTo(9, -1.2); g2.quadraticCurveTo(13, 1.8, 16, 0.6); g2.lineTo(15, -1.5); }, '#5a5650', 0.6);
    sh(g, g2 => { g2.moveTo(-14.5, -2); g2.lineTo(-14, -11); g2.quadraticCurveTo(-12, -13.5, -7, -13); g2.lineTo(-2, -11); g2.quadraticCurveTo(8, -9, 13, -5); g2.quadraticCurveTo(15.5, -3, 14.5, -2); g2.closePath(); }, '#262422');
    sh(g, ell(10.5, -4.6, 2.6, 2), '#f3c79c', 0.6); line(g, [8.3, -5.6, 7.8, -3.6], 0.35, '#262422');
    for (let i = 0; i < 3; i++) line(g, [-3 + i * 2.6, -10.8 + i * 0.6, -1 + i * 2.6, -11.5 + i * 0.6], 0.6, '#ddd');
    speckle(g, -13, -11, 24, 9, 30, 'rgba(255,255,255,.16)', 0.35, 11);
    line(g, [-6, -6, -2, -7.5, 2, -6.4], 0.3, 'rgba(255,255,255,.3)');
  } },
  shoeNew: { w: 34, h: 19, px: 17, py: 16, S: 30, draw: g => {
    sh(g, g2 => { g2.moveTo(-15.5, -2.5); g2.lineTo(10, -2.5); g2.quadraticCurveTo(16.5, -2.5, 16, 1.6); g2.lineTo(-15.5, 1.6); g2.closePath(); }, '#9b6a3c');
    for (let i = 0; i < 12; i++) line(g, [-14 + i * 2.5, 0.9, -13 + i * 2.5, 0.9], 0.5, '#6d4524');
    sh(g, g2 => { g2.moveTo(-14.5, -2.5); g2.lineTo(-14, -11); g2.quadraticCurveTo(-12, -13.5, -7, -13); g2.lineTo(-2, -11); g2.quadraticCurveTo(8, -9, 13, -5.5); g2.quadraticCurveTo(15.5, -3.5, 14.5, -2.5); g2.closePath(); }, '#1f1d1c');
    for (let i = 0; i < 14; i++) line(g, [-13.5 + i * 2.05, -3.6, -12.6 + i * 2.05, -3.6], 0.45, '#f4ead3');
    sh(g, g2 => { g2.moveTo(10.2, -4.5); g2.quadraticCurveTo(12.6, -4.6, 13, -3.6); }, null, 0.45, '#f4ead3');
    for (let i = 0; i < 3; i++) line(g, [-3 + i * 2.6, -10.8 + i * 0.6, -1 + i * 2.6, -11.5 + i * 0.6], 0.6, '#fff');
    sh(g, ell(4, -8, 5, 1.1, -0.35), 'rgba(255,255,255,.5)', 0);
    for (const [x, y, r] of [[15, -10, 1.6], [-10, -15, 1.1], [18, -4, 0.9]]) sh(g, g2 => { g2.moveTo(x, y - r * 2); g2.quadraticCurveTo(x, y, x + r * 2, y); g2.quadraticCurveTo(x, y, x, y + r * 2); g2.quadraticCurveTo(x, y, x - r * 2, y); g2.quadraticCurveTo(x, y, x, y - r * 2); }, '#fff6c8', 0.3);
  } },
  // Bapak's old shoe with its sole cut away
  shoeNoSole: { w: 40, h: 20, px: 20, py: 17, S: 26, draw: g => {
    sh(g, g2 => { g2.moveTo(-17, -1); g2.lineTo(-16.5, -12); g2.quadraticCurveTo(-14, -15, -8, -14.5); g2.lineTo(-2, -12); g2.quadraticCurveTo(10, -10, 15, -5.5); g2.quadraticCurveTo(18, -3, 16.5, -1); g2.quadraticCurveTo(0, 0.5, -17, -1); g2.closePath(); }, '#3b2f28');
    line(g, [-17, -0.6, -8, 0.4, 0, -0.2, 8, 0.6, 16, -0.6], 0.6, '#8a7258');
    for (let i = 0; i < 9; i++) line(g, [-15 + i * 3.6, -0.2, -15.6 + i * 3.6, 2.2 + (i % 2)], 0.35, '#c9b590');
    speckle(g, -15, -13, 30, 11, 40, 'rgba(255,255,255,.13)', 0.4, 21);
    line(g, [-6, -9, -2, -7, 3, -8.5], 0.35, 'rgba(0,0,0,.5)');
  } },
  // Bapak's bare feet, side view: cracked heels, dust, worn toenails
  bareFeet: { w: 44, h: 22, px: 22, py: 19, S: 28, draw: g => {
    const foot = (dx, sk, back) => {
      g.save(); g.translate(dx, 0);
      sh(g, g2 => { g2.moveTo(-14, -15); g2.lineTo(-6, -15); g2.quadraticCurveTo(-4, -9, 2, -6.5); g2.quadraticCurveTo(12, -4.5, 15.5, -2.2);
        g2.quadraticCurveTo(17.5, 0, 15, 0.6); g2.lineTo(-13, 0.6); g2.quadraticCurveTo(-17.5, 0.4, -16.8, -4.5); g2.quadraticCurveTo(-16, -9, -14, -15); g2.closePath(); }, sk);
      sh(g, g2 => { g2.moveTo(-14, -17); g2.lineTo(-6, -17); g2.lineTo(-6.2, -14); g2.lineTo(-13.8, -14); g2.closePath(); }, '#4a3a2c', 0.6);
      sh(g, g2 => { g2.moveTo(11, -4.6); g2.quadraticCurveTo(17.6, -4.4, 17.2, -1.2); g2.quadraticCurveTo(16.8, 0.6, 13.5, 0.6); g2.lineTo(11, 0.6); }, sk, 0.6);
      sh(g, g2 => { g2.moveTo(14.2, -4.2); g2.quadraticCurveTo(16.9, -4.1, 16.9, -2.2); g2.quadraticCurveTo(15.2, -2.2, 14.2, -4.2); }, '#ead2b4', 0.35);
      curve(g, 11, -4.2, 10.4, -2, 11.2, 0.4, 0.4, 'rgba(80,45,25,.7)'); curve(g, 8.6, -5.1, 8.2, -2.6, 8.9, 0.3, 0.35, 'rgba(80,45,25,.5)');
      if (!back) { // heel cracks
        line(g, [-16.6, -3.5, -14.5, -2.6, -13.2, -3.4], 0.4, '#5c3620'); line(g, [-16.2, -1.4, -14.2, -0.9, -12.2, -1.6, -11, -1.1], 0.4, '#5c3620');
        line(g, [-15.6, -6, -14.2, -5.2], 0.35, '#5c3620'); line(g, [-12, -0.3, -10.6, -1.4], 0.35, '#5c3620');
        line(g, [-3, -4.6, 0, -4.2, 3, -4.8], 0.3, 'rgba(90,55,30,.55)');
      }
      speckle(g, -16, -8, 32, 9, 70, 'rgba(70,45,25,.35)', 0.35, 41 + dx);
      g.restore();
    };
    foot(-5, '#b98258', true); foot(3, '#c98d61', false);
    g.globalAlpha = 0.35; sh(g, ell(0, 1.0, 22, 1.4), '#000', 0); g.globalAlpha = 1;
  } },
  // needle with thread
  needle: { w: 16, h: 40, px: 8, py: 4, S: 20, draw: g => {
    line(g, [0, -2, 0, 7], 0.55, '#d8d8dc'); line(g, [0, 7, 0, 7.6], 0.4, '#aaa');
    g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(3, 8, -3, 18, 1.5, 34); g.lineWidth = 0.35; g.strokeStyle = '#f2ecd8'; g.stroke();
  } },
  // cardboard sign
  sign: { w: 60, h: 34, px: 30, py: 34, S: 14, draw: g => {
    sh(g, g2 => { g2.moveTo(-28, -32); g2.lineTo(27, -33); g2.lineTo(28.5, -9); g2.lineTo(-27.5, -8); g2.closePath(); }, '#c99a5c', 0.6);
    speckle(g, -26, -31, 52, 22, 40, 'rgba(90,60,20,.18)', 0.5, 31);
    g.fillStyle = '#20180f'; g.font = '900 9px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.fillText('SOL', -0.5, -20.5);
    g.font = '800 7.8px "Baloo 2", sans-serif'; g.fillText('SEPATU', 0, -11.5);
    line(g, [-1, -8, -1, 0], 1.3, '#5b4128');
  } },
};
