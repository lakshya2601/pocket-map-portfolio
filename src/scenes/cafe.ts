import * as THREE from 'three';
import { Book } from '../engine/book';
import { makePiece, makeSheet, FaceSpec } from '../engine/paper';
import { SpreadScene } from '../engine/popup';
import { LightName } from '../engine/light';
import { rng } from '../engine/motion';
import { C, Ctx, cut, rr, poly, dots, shade, grain, glowPool, text } from './kit';

// neighbourhood, Saket Nagar, Indore. Drawn from the cafe's own photos: a white front with dark wooden
// French doors and two black lanterns, three stone steps, pots everywhere, an A-frame that says
// "in coffee we trust", and a courtyard of terracotta jaali steps under a frangipani.
// Scale: 1 unit is about 0.8 m. The spine is x = 0; the courtyard is the left page, the cafe the right.

const SKY: Record<LightName, [string, string]> = {
  morning: ['#a9cbe0', '#f4dcc0'], day: ['#7fb2dc', '#d6e8f0'], golden: ['#e9905a', '#f7cf8e'], night: ['#121633', '#2a2d58'],
};
const PLASTER = '#f2efe8', WOOD = '#5a3220', WOOD_DARK = '#3d2014', JAALI = '#cf8458', SAGE = '#8fa58a', STONE = '#d9d0bd';

// ---------- the ground, printed across both pages ----------
export const groundFace = (side: 'L' | 'R', w: number, h: number): FaceSpec => ({
  base: STONE, rough: 0.9, grain: 0.8,
  draw(c, W, H) {
    c.save(); c.scale(W / w, H / h); c.translate(side === 'L' ? w : 0, h / 2);
    const r = rng(side === 'L' ? 51 : 52);
    const t = 0.62;
    for (let x = -w - t; x < w + t; x += t) {
      for (let z = -h / 2 - t; z < h / 2 + t; z += t) {
        const k = r();
        c.fillStyle = `rgb(${206 + k * 16},${197 + k * 14},${178 + k * 12})`;
        c.fillRect(x + 0.01, z + 0.01, t - 0.02, t - 0.02);
        dots(c, x, z, t, t, 'rgba(110,95,70,.5)', 'flat', 60, Math.floor(k * 1e6), 0.009);
      }
    }
    // fallen frangipani flowers under the tree, a few leaves
    for (let i = 0; i < 26; i++) {
      const x = -4.9 + r() * 2.6, z = -1.4 + r() * 2.2;
      if (r() < 0.75) flower(c, x, z, 0.06 + r() * 0.03, r() * 6);
      else { c.fillStyle = C.leaf; c.beginPath(); c.ellipse(x, z, 0.05, 0.12, r() * 3, 0, 7); c.fill(); }
    }
    // a drain grate, old stains, little weeds in the joints
    c.fillStyle = '#6d665a'; c.fillRect(4.3, -0.35, 0.7, 0.28);
    c.fillStyle = '#3f3a33'; for (let x = 4.34; x < 4.98; x += 0.07) c.fillRect(x, -0.32, 0.035, 0.22);
    for (const [sx, sz, sr] of [[1.2, 0.8, 0.5], [-3.6, 1.6, 0.45], [3.8, 2.4, 0.35], [-1.2, 2.8, 0.4]] as const) {
      const sg = c.createRadialGradient(sx, sz, 0, sx, sz, sr); sg.addColorStop(0, 'rgba(120,100,70,.16)'); sg.addColorStop(1, 'rgba(120,100,70,0)');
      c.fillStyle = sg; c.beginPath(); c.ellipse(sx, sz, sr * 1.3, sr, 0.3, 0, 7); c.fill();
    }
    c.strokeStyle = '#6f8a45'; c.lineWidth = 0.012; c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const wx = Math.round((-5 + r() * 10) / t) * t + 0.01, wz = -1.9 + r() * 0.5 + (r() < 0.5 ? 0 : 3.2 * r());
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(wx, wz); c.lineTo(wx + (r() - 0.5) * 0.08, wz - 0.03 - r() * 0.05); c.stroke(); }
    }
    // coir doormat at the foot of the steps
    c.fillStyle = '#7a5a3a'; c.fillRect(2.05, -0.65, 1.1, 0.42);
    c.strokeStyle = 'rgba(40,25,10,.5)'; c.lineWidth = 0.01;
    for (let x = 2.08; x < 3.13; x += 0.035) { c.beginPath(); c.moveTo(x, -0.63); c.lineTo(x, -0.25); c.stroke(); }
    c.restore();
    // the gutter
    const gx = side === 'L' ? W : 0, dir = side === 'L' ? -1 : 1, gw = W * 0.08;
    const g = c.createLinearGradient(gx, 0, gx + dir * gw, 0);
    g.addColorStop(0, 'rgba(40,25,10,.42)'); g.addColorStop(1, 'rgba(40,25,10,0)');
    c.fillStyle = g; c.fillRect(Math.min(gx, gx + dir * gw), 0, gw, H);
  },
});

function flower(c: Ctx, x: number, y: number, s: number, rot: number) {
  c.save(); c.translate(x, y); c.rotate(rot);
  for (let i = 0; i < 5; i++) {
    c.rotate((Math.PI * 2) / 5);
    c.fillStyle = '#fbf7ec'; c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.6, s * 0.28, 0.35, 0, 7); c.fill();
  }
  c.fillStyle = '#f2c84b'; c.beginPath(); c.arc(0, 0, s * 0.32, 0, 7); c.fill();
  c.restore();
}

// ---------- potted plants, in the cafe's mix ----------
type PlantKind = 'croton' | 'spider' | 'palm' | 'money' | 'snake';
function pot(c: Ctx, px: number, x: number, base: number, w: number, h: number, col = C.terracotta) {
  const p = () => { c.moveTo(x - w / 2, base - h); c.lineTo(x + w / 2, base - h); c.lineTo(x + w * 0.38, base); c.lineTo(x - w * 0.38, base); };
  cut(c, px, p, col, 1.2);
  shade(c, p, x - w / 2, base - h, w, h, 'rgba(60,20,8,.7)', 'right', Math.round(w * h * 4000), Math.round(x * 100));
  cut(c, px, () => c.rect(x - w * 0.55, base - h - 0.05, w * 1.1, 0.07), '#c4654a', 0.8);
}
function plant(c: Ctx, px: number, kind: PlantKind, x: number, base: number, s: number, seed: number) {
  const r = rng(seed), top = base - 0.3 * s;
  if (kind === 'croton') {
    for (let i = 0; i < 19; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.4, l = (0.35 + r() * 0.25) * s;
      const col = ['#b8452a', '#d9a53a', '#5f7d3a', '#8a3a28', '#c9762e'][Math.floor(r() * 5)];
      cut(c, px, () => c.ellipse(x + Math.cos(a) * l * 0.5, top + Math.sin(a) * l * 0.5, l * 0.5, 0.07 * s, a, 0, 7), col, 0.7);
    }
  } else if (kind === 'spider') {
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const a = (r() - 0.5) * 2.8, l = (0.3 + r() * 0.3) * s;
      c.strokeStyle = r() < 0.5 ? '#6f8f4a' : '#a9c07a'; c.lineWidth = 0.035 * s;
      c.beginPath(); c.moveTo(x, top + 0.05); c.quadraticCurveTo(x + Math.sin(a) * l * 0.7, top - l * 0.7, x + Math.sin(a) * l * 1.2, top - l * 0.2 + Math.abs(a) * 0.15 * s); c.stroke();
    }
  } else if (kind === 'palm') {
    c.strokeStyle = '#5a6b35'; c.lineWidth = 0.02 * s;
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i - 3.5) * 0.36, l = 0.75 * s;
      const ex = x + Math.cos(a) * l, ey = top + Math.sin(a) * l;
      c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, top + Math.sin(a) * l * 0.8, ex, ey); c.stroke();
      for (let t = 0.2; t < 1; t += 0.09) {
        const qx = x + (ex - x) * t, qy = top + (ey - top) * t + Math.sin(t * Math.PI) * 0.05;
        for (const d of [-1, 1]) cut(c, px, () => c.ellipse(qx + d * 0.05 * s, qy + 0.02, 0.07 * s, 0.018 * s, a + d * 0.9, 0, 7), i % 2 ? C.leaf : '#5b7a40', 0.4);
      }
    }
  } else if (kind === 'money') {
    for (let i = 0; i < 26; i++) {
      const lx = x + (r() - 0.5) * 0.55 * s, ly = top - r() * 0.35 * s + (r() < 0.4 ? 0.35 * s : 0);
      cut(c, px, () => { c.ellipse(lx, ly, 0.06 * s, 0.075 * s, r() * 3, 0, 7); }, r() < 0.5 ? '#6f8f3a' : '#9bb35a', 0.5);
    }
  } else {
    for (let i = 0; i < 10; i++) {
      const lx = x + (i - 4.5) * 0.04 * s, lh = (0.45 + r() * 0.3) * s;
      cut(c, px, () => { c.moveTo(lx - 0.03 * s, top + 0.02); c.quadraticCurveTo(lx - 0.04 * s, top - lh * 0.6, lx + (r() - 0.5) * 0.05, top - lh); c.quadraticCurveTo(lx + 0.04 * s, top - lh * 0.5, lx + 0.03 * s, top + 0.02); }, i % 2 ? '#47663a' : '#7b9a4a', 0.6);
    }
  }
}

// ---------- weather: what years of monsoon do to a white wall ----------
function weather(c: Ctx, w: number, h: number, seed: number, under: [number, number, number][]) {
  const r = rng(seed);
  c.save();
  // streaks running down from ledges (x, y of the ledge, width)
  for (const [x0, y0, ww] of under) {
    for (let i = 0; i < 7; i++) {
      const x = x0 + r() * ww, len = 0.3 + r() * 0.9, g = c.createLinearGradient(0, y0, 0, y0 + len);
      g.addColorStop(0, 'rgba(130,120,100,.1)'); g.addColorStop(1, 'rgba(130,120,100,0)');
      c.fillStyle = g; c.fillRect(x, y0, 0.015 + r() * 0.025, len);
    }
  }
  // grime rising from the ground, darker at the foot
  const gg = c.createLinearGradient(0, h - 0.6, 0, h); gg.addColorStop(0, 'rgba(110,95,70,0)'); gg.addColorStop(1, 'rgba(110,95,70,.28)');
  c.fillStyle = gg; c.fillRect(0, h - 0.6, w, 0.6);
  // hairline cracks and a patch of newer plaster
  c.strokeStyle = 'rgba(120,110,95,.45)'; c.lineWidth = 0.007;
  for (let i = 0; i < 5; i++) {
    let x = r() * w, y = 0.3 + r() * (h - 0.8);
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 0.12; y += 0.05 + r() * 0.06; c.lineTo(x, y); }
    c.stroke();
  }
  c.fillStyle = 'rgba(255,255,252,.5)'; c.beginPath(); rr(c, r() * (w - 0.6), 1 + r() * (h - 2), 0.5, 0.3, 0.08); c.fill();
  c.restore();
}

// ---------- relief: things that stand off the walls on their own cards ----------

function paintRoofEdge(c: Ctx, px: number) {
  // 5.5 x 4.62: the sloped roof edge: a dark wooden fascia and a row of clay tiles above it
  for (let x = 0; x < 5.5; x += 0.22) cut(c, px, () => { c.ellipse(x + 0.11, 0.1, 0.12, 0.09, 0, Math.PI, 0); c.lineTo(x + 0.23, 0.16); c.lineTo(x - 0.01, 0.16); }, '#a8553a', 0.8);
  cut(c, px, () => c.rect(0, 0.14, 5.5, 0.18), WOOD, 1.6);
  grain(c, 0, 0.14, 5.5, 0.18, WOOD_DARK, 141);
  cut(c, px, () => c.rect(0, 0.32, 5.5, 0.04), WOOD_DARK, 1);
}

function paintFittings(c: Ctx, px: number) {
  // 5.2 x 4.4, on the cafe wall's face: drainpipe, meter box and its cables, a camera, the name plate
  const H = 4.4;
  // drainpipe down the right edge, with brackets and a shoe
  cut(c, px, () => c.rect(5.0, 0.35, 0.1, H - 0.5), '#e9e6df', 1.3);
  c.fillStyle = 'rgba(120,115,105,.35)'; c.fillRect(5.07, 0.35, 0.03, H - 0.5);
  for (let y = 0.8; y < H - 0.3; y += 0.9) cut(c, px, () => c.rect(4.98, y, 0.14, 0.05), '#cfcac0', 0.6);
  cut(c, px, () => poly(c, [[5.0, H - 0.15], [5.1, H - 0.15], [5.2, H - 0.04], [5.0, H - 0.04]]), '#e9e6df', 0.8);
  // electric meter box, low on the left, its cables climbing to the roof
  cut(c, px, () => rr(c, 0.18, H - 1.95, 0.46, 0.55, 0.03), '#d8d4cb', 1.4);
  c.fillStyle = '#20242a'; c.fillRect(0.27, H - 1.86, 0.28, 0.16);
  c.fillStyle = '#b8452a'; c.fillRect(0.5, H - 1.6, 0.04, 0.04);
  c.strokeStyle = '#2a2724'; c.lineWidth = 0.018; c.lineCap = 'round';
  for (const [x, sway] of [[0.3, 0.05], [0.4, -0.04], [0.52, 0.08]] as const) {
    c.beginPath(); c.moveTo(x, H - 1.95); c.bezierCurveTo(x + sway, H - 2.6, x - sway, H - 3.6, x + 0.04, 0.32); c.stroke();
  }
  // a small camera, as in the photos
  cut(c, px, () => rr(c, 4.62, 0.5, 0.2, 0.1, 0.03), '#f7f7f5', 1);
  c.fillStyle = '#2a2724'; c.beginPath(); c.arc(4.62, 0.55, 0.03, 0, 7); c.fill();
  // the name, in plain letters on a small wooden plate above the window
  cut(c, px, () => rr(c, 3.72, H - 3.62, 1.36, 0.32, 0.03), WOOD, 1.8);
  grain(c, 3.72, H - 3.62, 1.36, 0.32, WOOD_DARK, 142);
  text(c, 'neighbourhood', 4.4, H - 3.4, 0.15, '#f3e6cc', 'Fraunces', 500, 'center');
}

function paintAC(c: Ctx, px: number) {
  // 1.0 x 4.0: an AC outdoor unit on a bracket, high on the wall (3.2..3.7 above the ground)
  const top = 0.3;
  cut(c, px, () => { c.rect(0.08, top + 0.5, 0.84, 0.04); poly(c, [[0.1, top + 0.54], [0.16, top + 0.54], [0.16, top + 0.85]]); poly(c, [[0.84, top + 0.54], [0.9, top + 0.54], [0.84, top + 0.85]]); }, '#3a3633', 0.8);
  cut(c, px, () => rr(c, 0.1, top, 0.8, 0.5, 0.04), '#e8e6e1', 1.6);
  c.fillStyle = '#c9c6bf'; c.beginPath(); c.arc(0.38, top + 0.25, 0.18, 0, 7); c.fill();
  c.strokeStyle = '#9a968e'; c.lineWidth = 0.008;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(0.38, top + 0.25, 0.03 + i * 0.02, 0, 7); c.stroke(); }
  for (let y = top + 0.08; y < top + 0.44; y += 0.05) { c.fillStyle = '#d2cfc8'; c.fillRect(0.66, y, 0.18, 0.02); }
  c.strokeStyle = '#2a2724'; c.lineWidth = 0.016; c.beginPath(); c.moveTo(0.86, top + 0.4); c.bezierCurveTo(1.0, top + 0.7, 0.9, top + 1.2, 0.95, top + 1.6); c.stroke();
}

function paintSillBox(c: Ctx, px: number) {
  // 1.5 x 1.35: a long planter on the window sill (1.0..1.1 above the ground), marigolds and trailing leaves
  const by = 0.25;
  const r = rng(181);
  for (let i = 0; i < 22; i++) {
    const x = 0.15 + r() * 1.2, y = by - 0.02 - r() * 0.18;
    cut(c, px, () => c.ellipse(x, y, 0.05, 0.035, r() * 3, 0, 7), r() < 0.5 ? C.leaf : '#6f8f45', 0.5);
  }
  for (let i = 0; i < 9; i++) {
    const x = 0.2 + r() * 1.1, y = by - 0.12 - r() * 0.1;
    cut(c, px, () => c.arc(x, y, 0.045, 0, 7), r() < 0.6 ? '#e8962a' : '#f2c14b', 0.6);
    c.fillStyle = 'rgba(160,80,10,.5)'; c.beginPath(); c.arc(x, y, 0.015, 0, 7); c.fill();
  }
  cut(c, px, () => c.rect(0.1, by, 1.3, 0.14), C.terracotta, 1.4);
  shade(c, () => c.rect(0.1, by, 1.3, 0.14), 0.1, by, 1.3, 0.14, 'rgba(60,20,8,.6)', 'down', 300, 182);
  for (let i = 0; i < 6; i++) {
    const x = 0.2 + i * 0.22;
    c.strokeStyle = C.leafDark; c.lineWidth = 0.008; c.beginPath(); c.moveTo(x, by + 0.12); c.quadraticCurveTo(x + 0.05, by + 0.3, x - 0.02, by + 0.35 + (i % 3) * 0.08); c.stroke();
    cut(c, px, () => c.ellipse(x - 0.02, by + 0.38 + (i % 3) * 0.08, 0.03, 0.04, 0, 0, 7), C.leaf, 0.4);
  }
}

function paintCreeper(c: Ctx, px: number, night: boolean) {
  // 5.3 x 3.9, just in front of the courtyard wall: greenery tumbling over the top, and the fairy lights
  const w = 5.3, r = rng(191);
  for (let i = 0; i < 120; i++) {
    const x = r() * w, y = 0.1 + r() * 0.4 + (r() < 0.25 ? r() * 0.9 : 0);
    cut(c, px, () => c.ellipse(x, y, 0.07 + r() * 0.07, 0.045 + r() * 0.04, r() * 3, 0, 7), r() < 0.5 ? C.leaf : '#6f8f45', 0.6);
  }
  // a few long strands hanging down the wall
  c.lineCap = 'round';
  for (const sx of [0.6, 1.9, 3.3, 4.6]) {
    const len = 0.8 + r() * 0.8;
    c.strokeStyle = C.leafDark; c.lineWidth = 0.01;
    c.beginPath(); c.moveTo(sx, 0.4); c.quadraticCurveTo(sx + 0.1, 0.4 + len / 2, sx - 0.05, 0.4 + len); c.stroke();
    for (let t = 0.1; t < 1; t += 0.12) cut(c, px, () => c.ellipse(sx + Math.sin(t * 5) * 0.05, 0.4 + len * t, 0.035, 0.05, r(), 0, 7), C.leaf, 0.4);
  }
  // fairy lights in swags
  c.strokeStyle = 'rgba(40,30,20,.75)'; c.lineWidth = 0.008;
  const bulbs: [number, number][] = [];
  for (let x0 = 0.1; x0 < w - 0.3; x0 += 1.0) {
    c.beginPath(); c.moveTo(x0, 0.35); c.quadraticCurveTo(x0 + 0.5, 0.68, x0 + 1.0, 0.35); c.stroke();
    for (let t = 0.1; t < 1; t += 0.2) bulbs.push([x0 + t, 0.35 + Math.sin(t * Math.PI) * 0.16]);
  }
  for (const [bx, by] of bulbs) {
    if (night) glowPool(c, bx, by + 0.02, 0.11, 0.11, '#ffd27a', 1.6);
    c.fillStyle = night ? '#fff1c4' : '#e8dcc0'; c.beginPath(); c.ellipse(bx, by + 0.025, 0.02, 0.028, 0, 0, 7); c.fill();
  }
}

// ---------- the sheets ----------

function paintSky(c: Ctx, px: number, light: LightName) {
  const w = 11, h = 6, night = light === 'night';
  const [top, bottom] = SKY[light];
  const g = c.createLinearGradient(0, 0, 0, h * 0.85);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(61);
  if (night) {
    c.fillStyle = '#f3e6cc';
    for (let i = 0; i < 70; i++) { c.globalAlpha = 0.35 + r() * 0.65; c.fillRect(r() * w, r() * 2.2, 0.016, 0.016); }
    c.globalAlpha = 1;
    cut(c, px, () => c.arc(8.6, 0.9, 0.26, 0, 7), '#f3e6cc');
    cut(c, px, () => c.arc(8.71, 0.82, 0.23, 0, 7), top, 0);
  } else {
    for (const [cx, cy, s] of [[3.0, 0.75, 1], [8.3, 1.1, 0.8], [6.2, 0.55, 0.6]] as const) {
      cut(c, px, () => { c.ellipse(cx, cy, 0.5 * s, 0.13 * s, 0, 0, 7); c.ellipse(cx - 0.18 * s, cy - 0.1 * s, 0.24 * s, 0.15 * s, 0, 0, 7); c.ellipse(cx + 0.18 * s, cy - 0.08 * s, 0.2 * s, 0.12 * s, 0, 0, 7); }, '#fbf6ec', 1.4);
    }
  }
  // tree canopy above the courtyard wall, and a neighbour's tree on the right
  const leafA = night ? '#1d2a22' : light === 'golden' ? '#6b6a33' : '#4d6b3c';
  const leafB = night ? '#243328' : light === 'golden' ? '#857d3e' : '#5f7f45';
  for (let i = 0; i < 70; i++) {
    const x = r() * 5.6, y = 1.7 + r() * 1.6;
    cut(c, px, () => c.ellipse(x, y, 0.35 + r() * 0.35, 0.22 + r() * 0.2, r() * 3, 0, 7), r() < 0.5 ? leafA : leafB, 0.8);
  }
  for (let i = 0; i < 26; i++) {
    const x = 9.2 + r() * 1.8, y = 1.2 + r() * 1.4;
    cut(c, px, () => c.ellipse(x, y, 0.3 + r() * 0.3, 0.2 + r() * 0.15, r() * 3, 0, 7), r() < 0.5 ? leafA : leafB, 0.8);
  }
}

function paintCourtWall(c: Ctx, px: number) {
  // 5.2 x 3.7; the white boundary wall with a coping on top and greenery spilling over
  const w = 5.2, h = 3.7;
  cut(c, px, () => c.rect(0, 0.18, w, h - 0.18), PLASTER, 1.4);
  dots(c, 0, 0.2, w, h, 'rgba(150,140,120,.55)', 'down', 7000, 71, 0.012);
  c.strokeStyle = 'rgba(170,160,140,.25)'; c.lineWidth = 0.008;
  const r = rng(72);
  for (let i = 0; i < 60; i++) { const x = r() * w, y = 0.3 + r() * (h - 0.4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.2 + r() * 0.3, y + (r() - 0.5) * 0.04); c.stroke(); }
  cut(c, px, () => c.rect(-0.04, 0.12, w + 0.08, 0.12), '#e4ddcf', 1);
  weather(c, w, h, 74, []);
  // moss where the wall meets the ground
  c.save(); const mg = c.createLinearGradient(0, h - 0.35, 0, h); mg.addColorStop(0, 'rgba(90,110,60,0)'); mg.addColorStop(1, 'rgba(90,110,60,.35)');
  c.fillStyle = mg; c.fillRect(0, h - 0.35, w, 0.35); c.restore();
  // a floating shelf with a small pot
  cut(c, px, () => c.rect(4.0, 2.0, 0.75, 0.05), '#d8d2c6', 1.2);
  pot(c, px, 4.35, 2.0, 0.16, 0.14);
  plant(c, px, 'money', 4.35, 1.86, 0.45, 73);
  // a pendant lantern hook at the corner
  cut(c, px, () => c.rect(0.55, 1.45, 0.22, 0.1), '#2b2622', 0.5);
}

function paintTree(c: Ctx, px: number) {
  // frangipani: grey branching limbs, leaf clusters at the tips, white flowers with yellow hearts; 2.6 x 4.8
  const r = rng(81);
  c.lineCap = 'round';
  const tips: [number, number][] = [];
  const limb = (x: number, y: number, a: number, len: number, wdt: number, d: number) => {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    c.strokeStyle = '#8f8a80'; c.lineWidth = wdt;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + (r() - 0.5) * 0.15, (y + ey) / 2, ex, ey); c.stroke();
    if (d === 0) { tips.push([ex, ey]); return; }
    limb(ex, ey, a - 0.45 - r() * 0.2, len * 0.72, wdt * 0.7, d - 1);
    limb(ex, ey, a + 0.45 + r() * 0.2, len * 0.72, wdt * 0.7, d - 1);
  };
  limb(1.3, 4.8, -Math.PI / 2, 1.45, 0.17, 4);
  for (const [x, y] of tips) {
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2, rr2 = 0.2 + r() * 0.08;
      cut(c, px, () => c.ellipse(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.75, 0.26, 0.085, a, 0, 7), k % 3 ? '#3f5f33' : '#557a40', 0.9);
    }
    for (let k = 0; k < 3; k++) flower(c, x + (r() - 0.5) * 0.18, y - 0.05 + (r() - 0.5) * 0.12, 0.07, r() * 6);
  }
  shade(c, () => c.rect(0, 0, 2.6, 4.8), 0, 0, 2.6, 4.8, 'rgba(30,40,20,.35)', 'left', 600, 82);
}

function paintSteps(c: Ctx, px: number) {
  // terracotta jaali amphitheatre, three tiers; 4.6 x 1.75, front faces with a lattice of diamonds
  const tiers = [[0.2, 1.2, 4.4, 0.55], [0.55, 0.62, 3.7, 0.58], [0.9, 0.05, 3.0, 0.57]] as const; // x, y(top), w, h
  for (let i = tiers.length - 1; i >= 0; i--) {
    const [x, y, w, h] = tiers[i];
    // the tread on top, catching light
    cut(c, px, () => c.rect(x - 0.03, y, w + 0.06, 0.07), '#d79a72', 1.1);
    const face = () => c.rect(x, y + 0.07, w, h - 0.07);
    cut(c, px, face, JAALI, 1.4);
    // the lattice: dark diamonds that read as holes into the hollow step
    c.save(); c.beginPath(); face(); c.clip(); c.beginPath();
    c.fillStyle = '#2a120a';
    const s = 0.2;
    for (let yy = y + 0.17; yy < y + h - 0.05; yy += s * 0.85) {
      for (let xx = x + 0.08 + ((Math.round((yy - y) / s) % 2) * s) / 2; xx < x + w; xx += s) {
        poly(c, [[xx, yy - s * 0.3], [xx + s * 0.22, yy], [xx, yy + s * 0.3], [xx - s * 0.22, yy]]); c.fill(); c.beginPath();
      }
    }
    dots(c, x, y, w, h, 'rgba(60,20,8,.5)', 'down', 400, 90 + i);
    c.restore();
  }
  // sage cushions and little round tables on the upper treads
  for (const [cx, cy] of [[1.4, 0.62], [2.8, 0.62], [1.3, 0.05], [3.4, 0.05], [2.2, 1.2]] as const) {
    cut(c, px, () => { rr(c, cx - 0.2, cy - 0.08, 0.4, 0.1, 0.05); }, SAGE, 1.2);
    c.strokeStyle = 'rgba(60,80,60,.5)'; c.lineWidth = 0.006; c.beginPath(); c.moveTo(cx - 0.18, cy - 0.03); c.lineTo(cx + 0.18, cy - 0.03); c.stroke();
  }
  for (const [tx, ty] of [[2.1, 0.62], [2.4, 0.05]] as const) {
    cut(c, px, () => c.rect(tx - 0.012, ty - 0.45, 0.024, 0.45), '#1f1c1a', 0.6);
    cut(c, px, () => c.ellipse(tx, ty - 0.45, 0.2, 0.035, 0, 0, 7), '#24201d', 1.2);
  }
}

function paintFan(c: Ctx, px: number) {
  // pedestal fan; 0.8 x 1.9
  cut(c, px, () => c.ellipse(0.4, 1.86, 0.26, 0.05, 0, 0, 7), '#2a2724', 1);
  cut(c, px, () => c.rect(0.38, 0.6, 0.04, 1.26), '#3a3633', 0.8);
  cut(c, px, () => c.arc(0.4, 0.45, 0.3, 0, 7), 'rgba(60,58,55,.35)', 1);
  c.strokeStyle = '#2a2724'; c.lineWidth = 0.012;
  c.beginPath(); c.arc(0.4, 0.45, 0.3, 0, 7); c.stroke();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; c.beginPath(); c.moveTo(0.4, 0.45); c.lineTo(0.4 + Math.cos(a) * 0.3, 0.45 + Math.sin(a) * 0.3); c.stroke(); }
  cut(c, px, () => c.arc(0.4, 0.45, 0.06, 0, 7), '#2a2724', 0.6);
}

function paintCafeWall(): FaceSpec {
  // 5.2 x 4.4 slab; drawn with y down from the top; heights above the ground are 4.4 - y
  return {
    base: PLASTER, rough: 0.93, grain: 1.2,
    draw(c, W, H) {
      c.save(); c.scale(W / 5.2, H / 4.4);
      dots(c, 0, 0, 5.2, 4.4, 'rgba(150,140,120,.55)', 'down', 9000, 91, 0.013);
      weather(c, 5.2, 4.4, 93, [[3.75, 1.55, 1.3], [1.35, 0.25, 1.8]]);
      // door surround: a deeper reveal, so the frame sits back in the wall
      c.fillStyle = 'rgba(150,135,110,.35)';
      c.fillRect(1.35, 4.4 - 3.62, 1.8, 0.08); c.fillRect(1.35, 4.4 - 3.62, 0.08, 3.06); c.fillRect(3.07, 4.4 - 3.62, 0.08, 3.06);
      c.fillRect(3.75, 4.4 - 2.88, 1.3, 0.07);
      // plinth
      c.fillStyle = '#d8d0c0'; c.fillRect(0, 4.22, 5.2, 0.18);
      c.restore();
    },
  };
}

function paintDoor(c: Ctx, px: number, night: boolean) {
  // 1.8 x 3.6 card; the frame of the French doors and the transom; panes are left open (cut) so the bar shows through
  const x0 = 0.05, w = 1.7, top = 0.05, doorTop = 0.5, bot = 3.04;
  const frame = (x: number, y: number, ww: number, hh: number) => { c.rect(x, y, ww, 0.07); c.rect(x, y + hh - 0.07, ww, 0.07); c.rect(x, y, 0.07, hh); c.rect(x + ww - 0.07, y, 0.07, hh); };
  // transom
  cut(c, px, () => { frame(x0, top, w, doorTop - top); c.rect(x0 + w / 2 - 0.03, top, 0.06, doorTop - top); }, WOOD, 1.2);
  // two leaves, each with three panes and a solid kick panel
  for (const lx of [x0, x0 + w / 2]) {
    const lw = w / 2;
    cut(c, px, () => { frame(lx, doorTop, lw, bot - doorTop); c.rect(lx, doorTop + 0.78, lw, 0.06); c.rect(lx, doorTop + 1.56, lw, 0.06); c.rect(lx, bot - 0.42, lw, 0.42); }, WOOD, 1.3);
    grain(c, lx + 0.07, bot - 0.38, lw - 0.14, 0.34, WOOD_DARK, Math.round(lx * 100));
    // glass: only a couple of pale diagonal streaks, so it reads as glass and stays see-through
    c.save(); c.strokeStyle = night ? 'rgba(255,230,180,.55)' : 'rgba(255,255,255,.7)'; c.lineWidth = 0.02;
    for (const py of [doorTop + 0.1, doorTop + 0.9]) { c.beginPath(); c.moveTo(lx + 0.12, py + 0.4); c.lineTo(lx + 0.3, py + 0.1); c.stroke(); }
    c.restore();
  }
  // handles
  cut(c, px, () => { c.rect(x0 + w / 2 - 0.09, doorTop + 1.2, 0.03, 0.26); c.rect(x0 + w / 2 + 0.06, doorTop + 1.2, 0.03, 0.26); }, '#c9c5bd', 0.6);
}

function paintWindow(c: Ctx, px: number) {
  // 1.3 x 2.95 card; a wooden casement with four panes; heights 1.1..2.8
  const x0 = 0.05, w = 1.2, top = 0.15, bot = 1.85;
  cut(c, px, () => { c.rect(x0, top, w, 0.07); c.rect(x0, bot - 0.07, w, 0.07); c.rect(x0, top, 0.07, bot - top); c.rect(x0 + w - 0.07, top, 0.07, bot - top); c.rect(x0 + w / 2 - 0.03, top, 0.06, bot - top); c.rect(x0, (top + bot) / 2 - 0.03, w, 0.06); }, WOOD, 1.2);
  cut(c, px, () => c.rect(x0 - 0.06, bot, w + 0.12, 0.06), '#e4ddcf', 0.8);
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.018;
  c.beginPath(); c.moveTo(x0 + 0.15, top + 0.5); c.lineTo(x0 + 0.35, top + 0.2); c.stroke();
}

function paintInside(c: Ctx, px: number, night: boolean) {
  // 5.0 x 3.8 card standing behind the front wall: the bar, seen through the door (x 0.95..2.6) and window (3.15..4.3)
  const w = 5, h = 3.8;
  c.fillStyle = night ? '#e8c9a6' : '#e7d6c4'; c.fillRect(0, 0, w, h);
  dots(c, 0, 0, w, h, 'rgba(120,80,50,.6)', 'down', 4000, 101, 0.013);
  if (night) { c.save(); c.globalAlpha = 0.25; c.fillStyle = '#ffcf87'; c.fillRect(0, 0, w, h); c.restore(); }
  // a picture frame and open shelves with glassware
  cut(c, px, () => c.rect(3.2, 0.6, 1.0, 0.75), '#8a5a35', 1);
  c.fillStyle = '#efe6d6'; c.fillRect(3.26, 0.66, 0.88, 0.63);
  for (const sy of [1.55, 2.05]) {
    cut(c, px, () => c.rect(3.1, sy, 1.3, 0.05), WOOD, 1);
    for (let x = 3.18; x < 4.35; x += 0.14) cut(c, px, () => rr(c, x, sy - 0.2, 0.08, 0.2, 0.02), 'rgba(220,235,235,.85)', 0.4);
  }
  // pendant lamps
  for (const lx of [1.25, 2.3, 3.7]) {
    c.strokeStyle = '#2a2420'; c.lineWidth = 0.01; c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, 0.75); c.stroke();
    if (night) glowPool(c, lx, 0.88, 0.35, 0.3, '#ffd27a', 1.4);
    cut(c, px, () => c.ellipse(lx, 0.88, 0.11, 0.14, 0, 0, 7), night ? 'rgba(255,225,160,.95)' : 'rgba(225,215,195,.9)', 0.6);
    c.fillStyle = night ? '#fff3c8' : '#cfc3a8'; c.beginPath(); c.arc(lx, 0.9, 0.035, 0, 7); c.fill();
  }
  // the counter: white fluted front, marble top
  const cy = 2.55;
  cut(c, px, () => c.rect(0.6, cy, 2.4, h - cy), '#f6f3ee', 1.4);
  c.strokeStyle = 'rgba(150,140,125,.45)'; c.lineWidth = 0.012;
  for (let x = 0.66; x < 3.0; x += 0.06) { c.beginPath(); c.moveTo(x, cy + 0.08); c.lineTo(x, h); c.stroke(); }
  cut(c, px, () => c.rect(0.55, cy - 0.05, 2.5, 0.1), '#ece8e2', 1.2);
  c.strokeStyle = 'rgba(140,130,120,.35)'; c.lineWidth = 0.006; c.beginPath(); c.moveTo(0.7, cy); c.bezierCurveTo(1.2, cy + 0.03, 1.6, cy - 0.02, 2.2, cy + 0.02); c.stroke();
  // the pour-over stand: a wooden bar with a black and a green dripper, carafes below
  cut(c, px, () => { c.rect(1.0, cy - 0.5, 0.05, 0.5); c.rect(1.75, cy - 0.5, 0.05, 0.5); c.rect(0.98, cy - 0.52, 0.84, 0.06); }, '#8a5a35', 0.8);
  cut(c, px, () => poly(c, [[1.12, cy - 0.7], [1.36, cy - 0.7], [1.3, cy - 0.52], [1.18, cy - 0.52]]), '#1e1c1b', 0.8);
  cut(c, px, () => poly(c, [[1.44, cy - 0.68], [1.68, cy - 0.68], [1.6, cy - 0.52], [1.52, cy - 0.52]]), '#8fae5a', 0.8);
  for (const kx of [1.18, 1.5]) cut(c, px, () => rr(c, kx, cy - 0.32, 0.18, 0.3, 0.05), 'rgba(225,235,235,.85)', 0.5);
  // a grinder and a gooseneck kettle
  cut(c, px, () => { c.rect(2.15, cy - 0.45, 0.22, 0.45); poly(c, [[2.12, cy - 0.45], [2.4, cy - 0.45], [2.34, cy - 0.72], [2.18, cy - 0.72]]); }, '#1e1c1b', 1);
  c.fillStyle = '#c9a26a'; c.fillRect(2.2, cy - 0.68, 0.12, 0.18);
  cut(c, px, () => { rr(c, 2.55, cy - 0.28, 0.26, 0.28, 0.06); }, '#2a2724', 0.8);
  c.strokeStyle = '#2a2724'; c.lineWidth = 0.022; c.beginPath(); c.moveTo(2.56, cy - 0.15); c.quadraticCurveTo(2.42, cy - 0.2, 2.4, cy - 0.38); c.stroke();
  // a menu board on the back wall
  cut(c, px, () => c.rect(0.15, 0.9, 0.7, 0.9), '#2c3a33', 1);
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(240,235,225,.75)'; c.fillRect(0.24, 1.05 + i * 0.12, 0.3 + (i % 3) * 0.08, 0.025); }
}

function paintLantern(c: Ctx, px: number, on: boolean) {
  // 0.45 x 2.95 card: a black wall lantern at 2.4..2.85 above the ground
  const y = 0.12;
  if (on) glowPool(c, 0.22, y + 0.25, 0.4, 0.4, '#ffd27a', 1.6);
  cut(c, px, () => c.rect(0.05, y + 0.12, 0.06, 0.06), '#1e1c1b', 0.6);
  cut(c, px, () => { poly(c, [[0.1, y + 0.05], [0.36, y + 0.05], [0.33, y + 0.45], [0.13, y + 0.45]]); }, '#1e1c1b', 1.2);
  c.fillStyle = on ? '#ffe6a8' : 'rgba(230,225,210,.85)'; c.fillRect(0.15, y + 0.1, 0.16, 0.3);
  c.fillStyle = '#1e1c1b'; c.fillRect(0.22, y + 0.1, 0.02, 0.3);
  if (on) { c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(0.23, y + 0.26, 0.04, 0, 7); c.fill(); }
}

function paintEntrySteps(c: Ctx, px: number) {
  // 2.4 x 0.62: three stone steps, widest at the bottom
  const steps = [[0.05, 0.42, 2.3, 0.2], [0.15, 0.22, 2.1, 0.2], [0.25, 0.02, 1.9, 0.2]] as const;
  steps.forEach(([x, y, w, h], i) => {
    cut(c, px, () => c.rect(x, y, w, h), i === 2 ? '#c9bfa8' : '#cdc4ae', 1.3);
    c.fillStyle = 'rgba(255,250,240,.45)'; c.fillRect(x, y, w, 0.025);
    dots(c, x, y, w, h, 'rgba(90,80,60,.6)', 'down', 260, 110 + i, 0.012);
  });
}

function paintPlantsLeft(c: Ctx, px: number) {
  // 1.5 x 1.4 cluster by the steps
  pot(c, px, 0.35, 1.38, 0.34, 0.3); plant(c, px, 'croton', 0.35, 1.08, 1.0, 121);
  pot(c, px, 0.95, 1.38, 0.3, 0.26, '#a64e36'); plant(c, px, 'spider', 0.95, 1.12, 1.0, 122);
  pot(c, px, 1.3, 1.38, 0.22, 0.2); plant(c, px, 'snake', 1.3, 1.18, 0.9, 123);
}
function paintPlantsRight(c: Ctx, px: number) {
  // 1.7 x 1.6 under the window
  pot(c, px, 0.4, 1.58, 0.36, 0.32); plant(c, px, 'palm', 0.4, 1.26, 1.2, 131);
  pot(c, px, 1.05, 1.58, 0.3, 0.26, '#a64e36'); plant(c, px, 'croton', 1.05, 1.32, 0.9, 132);
  pot(c, px, 1.45, 1.58, 0.24, 0.22); plant(c, px, 'money', 1.45, 1.36, 0.8, 133);
}
function paintPlantsFront(c: Ctx, px: number) {
  // 1.3 x 1.3 near the reader
  pot(c, px, 0.45, 1.28, 0.4, 0.34); plant(c, px, 'spider', 0.45, 0.94, 1.2, 141);
  pot(c, px, 1.0, 1.28, 0.26, 0.24, '#a64e36'); plant(c, px, 'croton', 1.0, 1.04, 0.8, 142);
}

function paintAFrame(c: Ctx, px: number) {
  // 0.9 x 1.3: wooden A-frame, a dark glass board, white script
  c.strokeStyle = '#7a4a2a'; c.lineWidth = 0.05; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.18, 1.28); c.lineTo(0.32, 0.06); c.moveTo(0.74, 1.28); c.lineTo(0.6, 0.06); c.stroke();
  cut(c, px, () => poly(c, [[0.24, 0.12], [0.68, 0.12], [0.74, 1.0], [0.18, 1.0]]), '#2a2a2a', 1.2);
  c.fillStyle = 'rgba(255,255,255,.08)'; poly(c, [[0.24, 0.12], [0.42, 0.12], [0.26, 1.0], [0.18, 1.0]]); c.fill();
  ['in', 'coffee', 'we', 'trust'].forEach((wd, i) => text(c, wd, 0.3, 0.32 + i * 0.19, 0.17, '#f2efe8', 'Caveat', 600));
}

function paintStory(c: Ctx, px: number) {
  // 0.8 x 1.9: the green "Our Story" board on an easel
  c.strokeStyle = '#7a4a2a'; c.lineWidth = 0.035; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.15, 1.88); c.lineTo(0.3, 0.1); c.moveTo(0.65, 1.88); c.lineTo(0.5, 0.1); c.moveTo(0.4, 0.1); c.lineTo(0.55, 1.88); c.stroke();
  cut(c, px, () => c.rect(0.08, 0.25, 0.64, 0.9), '#2f4f45', 1.2);
  text(c, 'Our Story', 0.14, 0.38, 0.07, '#e9e3d4', 'DM Sans', 500);
  c.fillStyle = 'rgba(233,227,212,.6)';
  for (let i = 0; i < 9; i++) c.fillRect(0.14, 0.47 + i * 0.07, 0.42 + (i % 3) * 0.05, 0.018);
  cut(c, px, () => c.rect(0.1, 1.14, 0.6, 0.04), '#7a4a2a', 0.6);
}

function paintTable(c: Ctx, px: number, screen: 'code' | 'stack' | 'hello', night: boolean) {
  // 1.3 x 1.25: a round black table on a pole, with my laptop (turned three quarters) and a cappuccino
  const top = 0.6;
  cut(c, px, () => c.ellipse(0.55, 1.22, 0.24, 0.04, 0, 0, 7), '#1f1c1a', 0.8);
  cut(c, px, () => c.rect(0.535, top, 0.03, 0.62), '#1f1c1a', 0.6);
  cut(c, px, () => c.ellipse(0.55, top, 0.4, 0.06, 0, 0, 7), '#24201d', 1.3);
  // laptop: base, then the screen tilted toward the reader
  cut(c, px, () => poly(c, [[0.28, top - 0.02], [0.78, top - 0.02], [0.82, top + 0.01], [0.24, top + 0.01]]), '#b9bcc2', 0.8);
  cut(c, px, () => poly(c, [[0.3, top - 0.02], [0.78, top - 0.02], [0.74, top - 0.36], [0.34, top - 0.38]]), '#3a3a40', 1);
  const sc = () => poly(c, [[0.33, top - 0.05], [0.75, top - 0.05], [0.72, top - 0.33], [0.36, top - 0.35]]);
  c.save(); c.beginPath(); sc(); c.fillStyle = night ? '#1d1a2b' : '#262433'; c.fill(); c.clip();
  if (screen === 'code') {
    const cols = ['#c792ea', '#efe4cc', '#e09a3a', '#82aaff', '#9fd8a8', '#efe4cc'];
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0.38 + (i % 3 === 2 ? 0.03 : 0), top - 0.31 + i * 0.042, 0.12 + ((i * 37) % 5) * 0.04, 0.016); });
  } else if (screen === 'stack') {
    ['Python', 'FastAPI', 'React'].forEach((t, i) => text(c, t, 0.4, top - 0.25 + i * 0.075, 0.05, '#f3d7a8', 'DM Sans', 500));
  } else {
    text(c, 'Hi!', 0.54, top - 0.15, 0.1, '#efe4cc', 'Caveat', 600, 'center');
  }
  c.restore();
  // cappuccino on a saucer, latte art heart
  cut(c, px, () => c.ellipse(1.0, top - 0.01, 0.1, 0.02, 0, 0, 7), '#6f9e98', 0.6);
  cut(c, px, () => { c.moveTo(0.93, top - 0.11); c.lineTo(1.07, top - 0.11); c.quadraticCurveTo(1.06, top - 0.01, 1.0, top - 0.01); c.quadraticCurveTo(0.94, top - 0.01, 0.93, top - 0.11); }, '#6f9e98', 0.6);
  c.fillStyle = '#c99a62'; c.beginPath(); c.ellipse(1.0, top - 0.11, 0.07, 0.016, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.01; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.99, top - 0.16); c.bezierCurveTo(0.96, top - 0.24, 1.03, top - 0.27, 1.0, top - 0.34); c.stroke();
}

function paintMe(c: Ctx, px: number, t: number) {
  // 1.1 x 1.75, seated on the lowest jaali tread (0.55 up), in profile, facing right toward the table
  const seat = 1.75 - 0.55, sh = t ? 0.012 : -0.012;
  // legs: thigh forward on the tread, shin down, shoe on the ground
  cut(c, px, () => { c.moveTo(0.28, seat - 0.14); c.lineTo(0.66, seat - 0.12); c.lineTo(0.7, seat + 0.02); c.lineTo(0.3, seat + 0.02); }, '#3b4250', 1);
  cut(c, px, () => { c.moveTo(0.58, seat - 0.08); c.lineTo(0.7, seat - 0.06); c.lineTo(0.66, 1.66); c.lineTo(0.56, 1.66); }, '#3b4250', 1);
  cut(c, px, () => { rr(c, 0.52, 1.64, 0.24, 0.09, 0.04); }, '#efe9dd', 0.8);
  c.fillStyle = '#8a8478'; c.fillRect(0.52, 1.71, 0.24, 0.02);
  // torso in an indigo hoodie, leaning a touch toward the laptop
  const torso = () => { c.moveTo(0.18, seat - 0.12); c.quadraticCurveTo(0.14, seat - 0.45, 0.26, seat - 0.66); c.lineTo(0.44, seat - 0.66); c.quadraticCurveTo(0.52, seat - 0.4, 0.5, seat - 0.12); };
  cut(c, px, torso, C.indigo, 1.2);
  shade(c, torso, 0.1, seat - 0.7, 0.45, 0.6, 'rgba(15,20,45,.8)', 'left', 700, 151);
  // hood lying on the back
  cut(c, px, () => c.ellipse(0.22, seat - 0.6, 0.07, 0.1, 0.4, 0, 7), '#2b3760', 0.6);
  // arm reaching to the keyboard
  cut(c, px, () => { c.moveTo(0.34, seat - 0.6); c.quadraticCurveTo(0.42, seat - 0.38, 0.6, seat - 0.34 + sh); c.lineTo(0.98, seat - 0.4 + sh); c.lineTo(0.98, seat - 0.34 + sh); c.lineTo(0.6, seat - 0.27 + sh); c.quadraticCurveTo(0.36, seat - 0.3, 0.27, seat - 0.55); }, '#2b3760', 1);
  cut(c, px, () => c.ellipse(1.0, seat - 0.37 + sh, 0.035, 0.025, 0, 0, 7), '#a7704a', 0.4);
  // head in profile: hair, ear, the line of the nose; no face drawn in
  cut(c, px, () => c.rect(0.3, seat - 0.74, 0.07, 0.09), '#a7704a', 0.5);
  cut(c, px, () => { c.ellipse(0.35, seat - 0.85, 0.11, 0.13, 0, 0, 7); }, '#a7704a', 1);
  cut(c, px, () => poly(c, [[0.45, seat - 0.86], [0.49, seat - 0.8], [0.45, seat - 0.78]]), '#a7704a', 0.3);
  cut(c, px, () => { c.moveTo(0.23, seat - 0.8); c.quadraticCurveTo(0.2, seat - 1.0, 0.35, seat - 0.99); c.quadraticCurveTo(0.47, seat - 0.98, 0.46, seat - 0.9); c.lineTo(0.34, seat - 0.9); c.lineTo(0.3, seat - 0.8); }, '#1d1612', 1);
  cut(c, px, () => c.ellipse(0.32, seat - 0.84, 0.025, 0.035, 0, 0, 7), '#94603e', 0.2);
}

function paintScooter(c: Ctx, px: number) {
  // 1.9 x 1.2: a parked scooter in profile, the kind every Indore street has
  const wheel = (x: number) => {
    cut(c, px, () => c.arc(x, 0.98, 0.2, 0, 7), '#1c1a19', 1.2);
    c.fillStyle = '#9a9a9a'; c.beginPath(); c.arc(x, 0.98, 0.09, 0, 7); c.fill();
  };
  wheel(0.4); wheel(1.5);
  const body = () => { c.moveTo(0.15, 0.9); c.quadraticCurveTo(0.1, 0.55, 0.45, 0.5); c.lineTo(0.95, 0.5); c.lineTo(1.05, 0.78); c.lineTo(1.2, 0.82); c.quadraticCurveTo(1.32, 0.38, 1.5, 0.3); c.lineTo(1.62, 0.32); c.quadraticCurveTo(1.78, 0.62, 1.74, 0.86); c.lineTo(1.25, 0.9); c.lineTo(0.62, 0.9); };
  cut(c, px, body, '#5f8f8a', 1.4);
  shade(c, body, 0.1, 0.3, 1.7, 0.6, 'rgba(20,40,38,.7)', 'down', 900, 161);
  cut(c, px, () => rr(c, 0.32, 0.4, 0.6, 0.1, 0.05), '#26221f', 1);
  c.strokeStyle = '#2a2724'; c.lineWidth = 0.035; c.lineCap = 'round';
  c.beginPath(); c.moveTo(1.55, 0.32); c.lineTo(1.45, 0.08); c.lineTo(1.32, 0.06); c.stroke();
  c.beginPath(); c.moveTo(1.47, 0.12); c.lineTo(1.58, -0.0); c.stroke();
  cut(c, px, () => c.ellipse(1.68, 0.4, 0.05, 0.07, 0, 0, 7), '#f6f0d8', 0.5);
  cut(c, px, () => c.rect(0.0, 0.62, 0.14, 0.06), '#b8452a', 0.4);
}

function paintPotsLeftFront(c: Ctx, px: number) {
  // 1.4 x 1.2 at the courtyard's front edge
  pot(c, px, 0.35, 1.18, 0.38, 0.32); plant(c, px, 'palm', 0.35, 0.86, 0.9, 171);
  pot(c, px, 0.95, 1.18, 0.28, 0.24, '#a64e36'); plant(c, px, 'snake', 0.95, 0.94, 0.85, 172);
}

// ---------- small life ----------

function paintCloud(c: Ctx, px: number, light: LightName) {
  // 1.4 x 0.55
  const col = light === 'night' ? '#3a3d66' : light === 'golden' ? '#f6d7b0' : '#fbf6ec';
  cut(c, px, () => { c.ellipse(0.7, 0.38, 0.6, 0.14, 0, 0, 7); c.ellipse(0.48, 0.28, 0.28, 0.17, 0, 0, 7); c.ellipse(0.86, 0.26, 0.24, 0.15, 0, 0, 7); }, col, 1.6);
}

function paintWalker(c: Ctx, px: number, f: number) {
  // 0.8 x 2.1, someone walking past with a takeaway cup, facing left; f is the step, 0..3
  const sw = [0.14, 0.05, -0.14, -0.05][f], lift = [0, 0.03, 0, 0.03][f];
  const hip = 1.05 - lift;
  // legs
  c.strokeStyle = '#3d3a36'; c.lineWidth = 0.09; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.4, hip); c.lineTo(0.4 - sw, 2.0); c.stroke();
  c.strokeStyle = '#4a4742'; c.beginPath(); c.moveTo(0.4, hip); c.lineTo(0.4 + sw, 2.0); c.stroke();
  cut(c, px, () => { rr(c, 0.4 - sw - 0.1, 1.97, 0.15, 0.06, 0.03); rr(c, 0.4 + sw - 0.1, 1.97, 0.15, 0.06, 0.03); }, '#2a2724', 0.6);
  // a long kurta in mustard, the hem moving with the step
  cut(c, px, () => { c.moveTo(0.26, hip - 0.62); c.lineTo(0.54, hip - 0.62); c.lineTo(0.6 + sw * 0.2, hip + 0.38); c.lineTo(0.2 + sw * 0.2, hip + 0.38); }, '#d29a35', 1.2);
  shade(c, () => { c.moveTo(0.26, hip - 0.62); c.lineTo(0.54, hip - 0.62); c.lineTo(0.6, hip + 0.38); c.lineTo(0.2, hip + 0.38); }, 0.2, hip - 0.62, 0.4, 1.0, 'rgba(110,60,10,.6)', 'right', 400, 201);
  // arm with the cup, held forward
  c.strokeStyle = '#b07a52'; c.lineWidth = 0.06;
  c.beginPath(); c.moveTo(0.36, hip - 0.52); c.lineTo(0.26, hip - 0.22); c.lineTo(0.16, hip - 0.3); c.stroke();
  cut(c, px, () => poly(c, [[0.08, hip - 0.42], [0.2, hip - 0.42], [0.18, hip - 0.26], [0.1, hip - 0.26]]), '#efe9dd', 0.6);
  c.fillStyle = '#5f8f8a'; c.fillRect(0.09, hip - 0.37, 0.1, 0.04);
  // head: hair in a bun, no face
  cut(c, px, () => c.rect(0.36, hip - 0.72, 0.08, 0.1), '#b07a52', 0.4);
  cut(c, px, () => c.ellipse(0.38, hip - 0.82, 0.1, 0.12, 0, 0, 7), '#b07a52', 0.9);
  cut(c, px, () => { c.ellipse(0.43, hip - 0.86, 0.09, 0.1, 0, 0, 7); c.ellipse(0.52, hip - 0.86, 0.06, 0.06, 0, 0, 7); }, '#1d1612', 0.8);
}

function paintCat(c: Ctx, px: number, flick: number) {
  // 0.7 x 0.6, a ginger cat sitting by the steps, tail curling
  cut(c, px, () => { c.ellipse(0.36, 0.42, 0.15, 0.17, 0, 0, 7); }, '#d8873a', 1);
  cut(c, px, () => c.ellipse(0.42, 0.2, 0.09, 0.08, 0, 0, 7), '#d8873a', 0.8);
  cut(c, px, () => { poly(c, [[0.36, 0.17], [0.38, 0.06], [0.43, 0.14]]); poly(c, [[0.44, 0.13], [0.5, 0.06], [0.5, 0.16]]); }, '#d8873a', 0.4);
  c.strokeStyle = 'rgba(140,70,20,.7)'; c.lineWidth = 0.014;
  for (const y of [0.33, 0.39, 0.45]) { c.beginPath(); c.moveTo(0.24, y); c.quadraticCurveTo(0.3, y - 0.03, 0.36, y); c.stroke(); }
  c.strokeStyle = '#d8873a'; c.lineWidth = 0.04; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.22, 0.55); c.quadraticCurveTo(0.05, 0.55, 0.08 + flick * 0.05, 0.36 - flick * 0.05); c.stroke();
  c.fillStyle = '#efe6d6'; c.beginPath(); c.ellipse(0.45, 0.47, 0.05, 0.09, 0, 0, 7); c.fill();
}

function paintPigeon(c: Ctx, px: number) {
  // 0.4 x 0.3 at the very top of a tall card; grey, a green-violet neck
  cut(c, px, () => c.ellipse(0.2, 0.2, 0.14, 0.07, 0, 0, 7), '#8d939c', 0.8);
  cut(c, px, () => c.ellipse(0.31, 0.13, 0.05, 0.05, 0, 0, 7), '#7c838d', 0.5);
  c.fillStyle = '#5f7a6e'; c.fillRect(0.27, 0.15, 0.05, 0.04);
  c.fillStyle = '#2a2724'; c.beginPath(); c.moveTo(0.36, 0.13); c.lineTo(0.4, 0.14); c.lineTo(0.36, 0.15); c.fill();
  c.strokeStyle = '#c4654a'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.2, 0.26); c.lineTo(0.2, 0.3); c.moveTo(0.24, 0.26); c.lineTo(0.24, 0.3); c.stroke();
  cut(c, px, () => poly(c, [[0.06, 0.2], [0.0, 0.24], [0.1, 0.23]]), '#6f757e', 0.3);
}

// ---------- assemble ----------

export interface CafeScene {
  scene: SpreadScene;
  setLight(name: LightName): void;
  tick(dt: number, typing: boolean): boolean;
}

export function buildCafe(book: Book, spread: number, light: LightName, onFocus?: (at: THREE.Vector3) => void): CafeScene {
  const s = new SpreadScene(book, spread);
  let cur = light, screen: 'code' | 'stack' | 'hello' = 'code', lampsOn = light === 'night', typing = 0, tAcc = 0;
  const night = () => cur === 'night';

  const sky = makeSheet({ w: 11, h: 6, draw: (c, px) => paintSky(c, px, cur), back: '#c9b48f', res: 90 });
  s.add({ obj: sky.group, x: 0, z: -2.7, depth: 1, side: 'M', wiggle: false });

  const court = makeSheet({ w: 5.2, h: 3.7, draw: (c, px) => paintCourtWall(c, px), back: '#d9d2c4', res: 130 });
  s.add({ obj: court.group, x: -2.95, z: -1.85, depth: 0.95, side: 'L', wiggle: false });

  const creeper = makeSheet({ w: 5.3, h: 3.9, draw: (c, px) => paintCreeper(c, px, night()), back: '#3f5f33', res: 130, glow: true });
  s.add({ obj: creeper.group, x: -2.95, z: -1.72, depth: 0.93, side: 'L', wiggle: false });

  const tree = makeSheet({ w: 2.6, h: 4.8, draw: (c, px) => paintTree(c, px), back: '#3f5f33', res: 120 });
  s.add({ obj: tree.group, x: -4.25, z: -1.45, depth: 0.88, side: 'L' });

  const steps = makeSheet({ w: 4.6, h: 1.75, draw: (c, px) => paintSteps(c, px), back: '#8a4a30', res: 150 });
  s.add({ obj: steps.group, x: -2.6, z: -0.55, depth: 0.6, side: 'L', wiggle: false });

  const fan = makeSheet({ w: 0.8, h: 1.9, draw: (c, px) => paintFan(c, px), back: '#2a2724' });
  s.add({ obj: fan.group, x: -0.7, z: -1.0, depth: 0.7, side: 'L' });

  const inside = makeSheet({ w: 5.0, h: 3.8, draw: (c, px) => paintInside(c, px, night()), back: '#cdb89a', res: 140, glow: true });
  s.add({ obj: inside.group, x: 2.9, z: -2.05, depth: 0.92, side: 'R', wiggle: false });

  const wall = makePiece({
    w: 5.2, h: 4.4, thick: 0.07, radius: 0.01,
    holes: [
      [[-1.15, -1.64], [0.55, -1.64], [0.55, 0.85], [-1.15, 0.85]],       // French doors
      [[-1.1, 0.95], [0.5, 0.95], [0.5, 1.35], [-1.1, 1.35]],             // transom
      [[1.05, -1.1], [2.2, -1.1], [2.2, 0.6], [1.05, 0.6]],                // window
    ],
    front: paintCafeWall(), back: { base: '#d9d2c4' }, edge: 0xe8e2d6, res: 120, seed: 92,
  });
  wall.position.y = 2.2;
  const wallG = new THREE.Group(); wallG.add(wall);
  s.add({ obj: wallG, x: 2.9, z: -1.4, depth: 0.85, side: 'R', wiggle: false });

  const door = makeSheet({ w: 1.8, h: 3.6, draw: (c, px) => paintDoor(c, px, night()), back: WOOD, res: 170 });
  s.add({ obj: door.group, x: 2.6, z: -1.43, depth: 0.84, side: 'R', wiggle: false });

  const win = makeSheet({ w: 1.3, h: 2.95, draw: (c, px) => paintWindow(c, px), back: WOOD, res: 170 });
  s.add({ obj: win.group, x: 4.52, z: -1.43, depth: 0.84, side: 'R', wiggle: false });

  const roof = makeSheet({ w: 5.5, h: 4.62, draw: paintRoofEdge, back: WOOD, res: 120 });
  s.add({ obj: roof.group, x: 2.9, z: -1.26, depth: 0.83, side: 'R', wiggle: false });
  const fittings = makeSheet({ w: 5.2, h: 4.4, draw: paintFittings, back: '#d9d2c4', res: 140 });
  s.add({ obj: fittings.group, x: 2.9, z: -1.34, depth: 0.84, side: 'R', wiggle: false });
  const ac = makeSheet({ w: 1.0, h: 4.0, draw: paintAC, back: '#cfcac0', res: 150 });
  s.add({ obj: ac.group, x: 0.95, z: -1.18, depth: 0.82, side: 'R' });
  const sill = makeSheet({ w: 1.5, h: 1.35, draw: paintSillBox, back: '#4f6b3a', res: 180 });
  s.add({ obj: sill.group, x: 4.52, z: -1.27, depth: 0.8, side: 'R' });

  const lanterns = [1.52, 3.68].map((x) => {
    const l = makeSheet({ w: 0.45, h: 2.95, draw: (c, px) => paintLantern(c, px, lampsOn), back: '#1e1c1b', glow: true });
    const layer = s.add({ obj: l.group, x, z: -1.3, depth: 0.8, side: 'R' });
    const pl = new THREE.PointLight(0xffc27a, 0, 4, 2);
    pl.position.set(0.22, 2.55, 0.25); l.group.add(pl);
    return { l, layer, pl };
  });

  const entry = makeSheet({ w: 2.4, h: 0.62, draw: (c, px) => paintEntrySteps(c, px), back: '#b9af98', res: 170 });
  s.add({ obj: entry.group, x: 2.6, z: -0.88, depth: 0.5, side: 'R', wiggle: false });

  const pl1 = makeSheet({ w: 1.5, h: 1.4, draw: paintPlantsLeft, back: '#4f6b3a' });
  s.add({ obj: pl1.group, x: 0.95, z: -0.65, depth: 0.45, side: 'R' });
  const pl2 = makeSheet({ w: 1.7, h: 1.6, draw: paintPlantsRight, back: '#4f6b3a' });
  s.add({ obj: pl2.group, x: 4.4, z: -0.8, depth: 0.45, side: 'R' });
  const pl3 = makeSheet({ w: 1.3, h: 1.3, draw: paintPlantsFront, back: '#4f6b3a' });
  s.add({ obj: pl3.group, x: 4.95, z: 1.2, depth: 0.05, side: 'R' });

  const scooter = makeSheet({ w: 1.9, h: 1.2, draw: paintScooter, back: '#4a6f6b', res: 200 });
  s.add({ obj: scooter.group, x: 2.9, z: 1.65, depth: 0.02, side: 'R' });
  const potsL = makeSheet({ w: 1.4, h: 1.2, draw: paintPotsLeftFront, back: '#4f6b3a' });
  s.add({ obj: potsL.group, x: -4.6, z: 1.3, depth: 0.03, side: 'L' });

  const aframe = makeSheet({ w: 0.9, h: 1.3, draw: paintAFrame, back: '#7a4a2a', res: 220 });
  s.add({ obj: aframe.group, x: 1.55, z: 0.05, depth: 0.2, side: 'R' });
  const story = makeSheet({ w: 0.8, h: 1.9, draw: paintStory, back: '#7a4a2a', res: 200 });
  s.add({ obj: story.group, x: 3.95, z: 0.15, depth: 0.2, side: 'R' });

  const me = makeSheet({ w: 1.1, h: 1.75, draw: (c, px) => paintMe(c, px, typing), back: '#2b3760', res: 260 });
  const meL = s.add({ obj: me.group, x: -2.35, z: -0.3, depth: 0.35, side: 'L' });
  const table = makeSheet({ w: 1.3, h: 1.25, draw: (c, px) => paintTable(c, px, screen, night()), back: '#24201d', res: 300, glow: true });
  const tableL = s.add({ obj: table.group, x: -1.55, z: -0.05, depth: 0.3, side: 'L' });

  // ---------- life ----------
  const clouds = [[-3.5, 4.6, 0.05], [2.5, 5.0, 0.035]].map(([x, y, v]) => {
    const cl = makeSheet({ w: 1.4, h: 0.55, draw: (c, px) => paintCloud(c, px, cur), back: '#e9e2d2', res: 120 });
    const L = s.add({ obj: cl.group, x: 0, z: -2.55, depth: 0.99, side: 'M', wiggle: false });
    cl.group.position.set(x, y, 0);
    return { cl, L, v };
  });
  const walkerFrames = 4;
  let wf = 0, wAcc = 0, wT = 0;
  const walker = makeSheet({ w: 0.8, h: 2.1, draw: (c, px) => paintWalker(c, px, wf), back: '#b07a52', res: 200 });
  s.add({ obj: walker.group, x: 0, z: 1.1, depth: 0.08, side: 'M', wiggle: false });
  let flick = 0, catT = 0;
  const cat = makeSheet({ w: 0.7, h: 0.6, draw: (c, px) => paintCat(c, px, flick), back: '#c4702e', res: 260 });
  s.add({ obj: cat.group, x: 4.05, z: -0.78, depth: 0.4, side: 'R' });
  const pigeon = makeSheet({ w: 0.4, h: 3.88, draw: (c, px) => paintPigeon(c, px), back: '#7c838d', res: 260 });
  s.add({ obj: pigeon.group, x: -1.5, z: -1.69, depth: 0.9, side: 'L' });
  let pigT = 3, pigHop = 0, pigDir = 1;
  const sway = [tree, pl3, potsL, pl1, pl2];

  // a warm light inside the cafe, stronger after dark
  const insideLight = new THREE.PointLight(0xffc98a, 0, 8, 2);
  insideLight.position.set(0, 2.6, 0.6); inside.group.add(insideLight);

  const glow = () => {
    inside.setGlow(night() ? 0.5 : 0.08);
    creeper.setGlow(night() ? 0.22 : 0);
    table.setGlow(night() ? 0.5 : 0.15);
    for (const L of lanterns) L.l.setGlow(lampsOn ? (night() ? 0.6 : 0.25) : 0);
  };
  const toggleLamps = () => { lampsOn = !lampsOn; for (const L of lanterns) L.l.repaint(); glow(); };
  for (const L of lanterns) L.layer.onClick = toggleLamps;
  // clicking me or my table brings the camera in close; the table also flips the laptop's screen
  const focusAt = new THREE.Vector3();
  const focus = () => { me.group.getWorldPosition(focusAt); focusAt.y += 0.9; focusAt.x += 0.45; onFocus?.(focusAt); };
  tableL.onClick = () => { screen = screen === 'code' ? 'stack' : screen === 'stack' ? 'hello' : 'code'; table.repaint(); focus(); };
  meL.onClick = focus;
  glow();

  return {
    scene: s,
    setLight(name) {
      const wasNight = night();
      cur = name;
      if (night() !== wasNight) { lampsOn = night(); for (const L of lanterns) L.l.repaint(); }
      sky.repaint(); creeper.repaint(); inside.repaint(); for (const k of clouds) k.cl.repaint(); door.repaint(); table.repaint();
      glow();
    },
    tick(dt, isTyping) {
      const n = night();
      const live = s.open > 0.97;
      let moving = false;
      if (live) {
        moving = true;
        const t = performance.now() / 1000;
        // clouds drift right and wrap around
        for (const k of clouds) { k.cl.group.position.x += k.v * dt; if (k.cl.group.position.x > 5.6) k.cl.group.position.x = -5.6; }
        // someone walks past every half minute or so, right to left
        wT += dt;
        const cycle = 26, walkFor = 15;
        const p = (wT % cycle) / walkFor;
        walker.group.visible = p <= 1;
        if (p <= 1) {
          walker.group.position.x = 5.6 - p * 11.2;
          wAcc += dt;
          if (wAcc > 0.16) { wAcc = 0; wf = (wf + 1) % walkerFrames; walker.repaint(); }
        }
        // the cat's tail, now and then
        catT += dt;
        if (catT > 3.5) { catT = 0; flick = 1; cat.repaint(); }
        else if (flick && catT > 0.5) { flick = 0; cat.repaint(); }
        // the pigeon hops along the wall top
        pigT -= dt;
        if (pigT < 0) { pigT = 4 + Math.random() * 5; pigHop = 1; }
        if (pigHop > 0) {
          pigHop = Math.max(0, pigHop - dt * 2.2);
          pigeon.group.position.y = Math.sin(pigHop * Math.PI) * 0.12;
          pigeon.group.position.x += dt * 0.35 * pigDir;
          if (Math.abs(pigeon.group.position.x) > 0.7) { pigDir *= -1; pigeon.group.scale.x = pigDir; }
        }
        // leaves move a little in the breeze
        sway.forEach((sh, i) => { sh.group.rotation.z = Math.sin(t * (0.6 + i * 0.13) + i) * (i === 0 ? 0.008 : 0.012); });
      }
      for (const L of lanterns) L.pl.intensity = lampsOn ? (n ? 2.2 : 0.6) * L.layer.s : 0;
      insideLight.intensity = (n ? 4 : 1.2) * s.open;
      if (isTyping) {
        tAcc += dt;
        if (tAcc > 0.18) { tAcc = 0; typing = typing ? 0 : 1; me.repaint(); moving = true; }
      }
      return moving;
    },
  };
}
