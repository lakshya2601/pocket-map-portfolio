import * as THREE from 'three';
import { Book } from '../engine/book';
import { makePiece, makeSheet, FaceSpec, Sheet } from '../engine/paper';
import { SpreadScene } from '../engine/popup';
import { LightName } from '../engine/light';
import { rng } from '../engine/motion';
import { C, Ctx, cut, rr, poly, dots, shade, grain, glowPool, text } from './kit';

// Home desk, Indore. The whole spread is the room: kota stone floor printed across both pages,
// then standing cards from the back: sky and the city, the wall with its window, the shelf,
// the desk and what's on it, me at the desk, and a plant and a cane stool up front.

const SKY: Record<LightName, [string, string]> = {
  morning: ['#a9cbe0', '#f4dcc0'], day: ['#7fb2dc', '#cfe4ef'], golden: ['#e9905a', '#f7cf8e'], night: ['#151a3a', '#2c2f5c'],
};

// ---------- the floor, printed on the two pages ----------
/** world → page canvas for the floor: x across the spread (spine at 0), z toward the reader */
export const floorFace = (side: 'L' | 'R', w: number, h: number): FaceSpec => ({
  base: '#b9b49c', rough: 0.85, grain: 0.7,
  draw(c, W, H) {
    c.save();
    c.scale(W / w, H / h);
    c.translate(side === 'L' ? w : 0, h / 2);
    const r = rng(side === 'L' ? 3 : 4);
    // kota stone: big grey-green tiles, never quite one shade
    const t = 0.95;
    for (let x = -w - t; x < w + t; x += t) {
      for (let z = -h / 2 - t; z < h / 2 + t; z += t) {
        const k = r();
        c.fillStyle = `rgb(${168 + k * 18},${170 + k * 14},${148 + k * 12})`;
        c.fillRect(x + 0.008, z + 0.008, t - 0.016, t - 0.016);
        dots(c, x, z, t, t, 'rgba(70,80,60,.5)', 'flat', 120, Math.floor(k * 1e6), 0.01);
      }
    }
    // a dhurrie under the chair: cotton stripes in indigo, chai and cream, a fringe at each end
    const rx0 = -2.7, rx1 = 2.7, rz0 = -0.55, rz1 = 2.9;
    c.save(); c.shadowColor = 'rgba(30,20,10,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    c.fillStyle = C.cream; c.fillRect(rx0, rz0, rx1 - rx0, rz1 - rz0); c.restore();
    const bands = [C.indigo, C.cream, C.chai, C.cream, C.indigo, C.cream, C.terracotta, C.cream, C.indigo];
    const bw = (rz1 - rz0) / bands.length;
    bands.forEach((col, i) => {
      c.fillStyle = col; c.fillRect(rx0 + 0.12, rz0 + i * bw + 0.02, rx1 - rx0 - 0.24, bw - 0.04);
      if (col === C.chai || col === C.terracotta) {
        c.fillStyle = C.cream;
        for (let x = rx0 + 0.3; x < rx1 - 0.2; x += 0.28) { poly(c, [[x, rz0 + i * bw + bw / 2], [x + 0.07, rz0 + i * bw + 0.06], [x + 0.14, rz0 + i * bw + bw / 2], [x + 0.07, rz0 + (i + 1) * bw - 0.06]]); c.fill(); c.beginPath(); }
      }
    });
    dots(c, rx0, rz0, rx1 - rx0, rz1 - rz0, 'rgba(40,25,10,.5)', 'flat', 2600, 9, 0.012);
    c.strokeStyle = C.cream; c.lineWidth = 0.012;
    for (let x = rx0 + 0.04; x < rx1; x += 0.05) { for (const [a, b] of [[rz0, rz0 - 0.1], [rz1, rz1 + 0.1]]) { c.beginPath(); c.moveTo(x, a); c.lineTo(x + 0.01, b); c.stroke(); } }
    c.restore();
    // the gutter
    const gx = side === 'L' ? W : 0, dir = side === 'L' ? -1 : 1, gw = W * 0.09;
    const g = c.createLinearGradient(gx, 0, gx + dir * gw, 0);
    g.addColorStop(0, 'rgba(40,25,10,.45)'); g.addColorStop(1, 'rgba(40,25,10,0)');
    c.fillStyle = g; c.fillRect(Math.min(gx, gx + dir * gw), 0, gw, H);
  },
});

// ---------- the standing cards ----------

function paintSky(c: Ctx, px: number, light: LightName) {
  const w = 3.8, h = 4.7, night = light === 'night';
  const [top, bottom] = SKY[light];
  const g = c.createLinearGradient(0, 0.6, 0, 3.2);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(21);
  if (night) {
    c.fillStyle = '#f3e6cc';
    for (let i = 0; i < 40; i++) { c.globalAlpha = 0.4 + r() * 0.6; c.fillRect(r() * w, 0.6 + r() * 1.3, 0.012, 0.012); }
    c.globalAlpha = 1;
    cut(c, px, () => c.arc(2.9, 1.05, 0.2, 0, Math.PI * 2), '#f3e6cc');
    cut(c, px, () => c.arc(2.98, 0.99, 0.18, 0, Math.PI * 2), top, 0);
  } else {
    const sx = light === 'golden' ? 0.9 : light === 'morning' ? 3.0 : 2.6, sy = light === 'day' ? 0.95 : 1.7;
    glowPool(c, sx, sy, 0.6, 0.6, '#fff4d8', 0.8);
    cut(c, px, () => c.arc(sx, sy, 0.17, 0, Math.PI * 2), '#fff6e2');
    for (const [cx, cy, s] of [[1.2, 1.05, 1], [3.1, 1.45, 0.8]] as const) {
      cut(c, px, () => { c.ellipse(cx, cy, 0.34 * s, 0.1 * s, 0, 0, 7); c.ellipse(cx - 0.12 * s, cy - 0.07 * s, 0.16 * s, 0.11 * s, 0, 0, 7); c.ellipse(cx + 0.12 * s, cy - 0.06 * s, 0.13 * s, 0.09 * s, 0, 0, 7); }, '#fbf6ec', 1.4);
    }
    // two kites over the city
    for (const [kx, ky, col, tail] of [[0.85, 1.6, C.terracotta, 0.4], [2.25, 1.25, C.saffron, 0.5]] as const) {
      c.strokeStyle = 'rgba(40,25,15,.45)'; c.lineWidth = 0.006;
      c.beginPath(); c.moveTo(kx, ky + 0.09); c.quadraticCurveTo(kx + 0.25, ky + 0.8, kx + tail, ky + 1.5); c.stroke();
      cut(c, px, () => poly(c, [[kx, ky - 0.1], [kx + 0.08, ky], [kx, ky + 0.1], [kx - 0.08, ky]]), col, 0.8);
    }
  }
  // the city: far rows pale, near rows deeper; Rajwada's tiers in the middle
  const far = night ? '#2f2d52' : light === 'golden' ? '#c99a7a' : '#a9b7bf';
  const near = night ? '#24203f' : light === 'golden' ? '#a8785c' : '#8f9ea6';
  const horizon = 2.95;
  for (let x = 0.05; x < w; x += 0.18 + r() * 0.12) {
    const bh = 0.2 + r() * 0.35;
    cut(c, px, () => c.rect(x, horizon - bh, 0.16 + r() * 0.1, bh + 0.5), far, 0.6);
  }
  // Rajwada: seven tiers, arched gate
  const rx = 1.45, rw = 0.95, base = 3.25;
  const tiers = 6, th = 0.115;
  for (let i = 0; i < tiers; i++) {
    const inset = i * 0.035;
    cut(c, px, () => c.rect(rx + inset, base - (i + 1) * th, rw - inset * 2, th + 0.01), night ? '#3a3157' : '#c9b29a', 0.7);
    c.fillStyle = night ? '#f2c36b' : 'rgba(60,40,25,.55)';
    for (let wx = rx + inset + 0.05; wx < rx + rw - inset - 0.05; wx += 0.075) {
      if (!night || r() < 0.55) c.fillRect(wx, base - (i + 1) * th + 0.035, 0.03, 0.05);
    }
  }
  cut(c, px, () => { c.moveTo(rx + rw / 2 - 0.12, base); c.lineTo(rx + rw / 2 - 0.12, base - 0.18); c.arc(rx + rw / 2, base - 0.18, 0.12, Math.PI, 0); c.lineTo(rx + rw / 2 + 0.12, base); }, night ? '#1a1530' : '#5a4232', 0.3);
  for (let x = 0; x < w; x += 0.22 + r() * 0.1) {
    if (x > rx - 0.15 && x < rx + rw) continue;
    const bh = 0.18 + r() * 0.3;
    cut(c, px, () => c.rect(x, base - bh, 0.2 + r() * 0.08, bh + 1.6), near, 0.8);
    if (night) { c.fillStyle = '#f2c36b'; for (let k = 0; k < 3; k++) if (r() < 0.6) c.fillRect(x + 0.03 + r() * 0.12, base - bh + 0.05 + r() * (bh - 0.08), 0.025, 0.035); }
  }
  // a water tank on stilts, every Indian skyline has one
  cut(c, px, () => { c.rect(3.2, base - 0.62, 0.32, 0.18); c.rect(3.24, base - 0.44, 0.03, 0.44); c.rect(3.45, base - 0.44, 0.03, 0.44); }, near, 0.6);
}

function paintWall(month: string): FaceSpec {
  return {
    base: C.wall, rough: 0.94, grain: 1.2,
    draw(c, W, H) {
      c.save(); c.scale(W / 9.8, H / 5);
      dots(c, 0, 0, 9.8, 5, 'rgba(150,110,60,.6)', 'down', 9000, 31, 0.014);
      // skirting
      c.fillStyle = '#c9ae86'; c.fillRect(0, 4.78, 9.8, 0.22);
      // window frame: teal painted wood around the opening, a sill below
      const fx = 5.8, fy = 1.0, fw = 2.4, fh = 2.3, b = 0.13;
      c.fillStyle = C.teal;
      c.fillRect(fx - b, fy - b, fw + b * 2, b); c.fillRect(fx - b, fy + fh, fw + b * 2, b);
      c.fillRect(fx - b, fy, b, fh); c.fillRect(fx + fw, fy, b, fh);
      c.fillStyle = C.tealDark; c.fillRect(fx - 0.22, fy + fh + b, fw + 0.44, 0.09);
      dots(c, fx - b, fy - b, fw + b * 2, fh + b * 2, 'rgba(30,50,48,.6)', 'down', 900, 3, 0.012);
      // switchboard by the desk
      c.fillStyle = '#f1ece2'; c.beginPath(); rr(c, 3.0, 2.45, 0.62, 0.36, 0.03); c.fill();
      c.strokeStyle = 'rgba(60,40,25,.35)'; c.lineWidth = 0.01; c.stroke();
      c.fillStyle = '#d8d2c4'; for (let i = 0; i < 4; i++) c.fillRect(3.07 + i * 0.13, 2.53, 0.08, 0.16);
      c.fillStyle = C.terracotta; c.fillRect(3.1, 2.57, 0.03, 0.03);
      // a wall calendar showing this month
      c.save(); c.shadowColor = 'rgba(40,20,8,.3)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
      c.fillStyle = '#fbf6ec'; c.fillRect(8.6, 1.35, 0.78, 1.0); c.restore();
      c.fillStyle = C.terracotta; c.fillRect(8.6, 1.35, 0.78, 0.2);
      c.fillStyle = C.coffee; c.beginPath(); c.arc(8.99, 1.3, 0.025, 0, 7); c.fill();
      text(c, month.toUpperCase(), 8.99, 1.5, 0.12, '#fbf6ec', 'DM Sans', 500, 'center');
      c.fillStyle = 'rgba(59,36,24,.55)';
      for (let i = 0; i < 30; i++) c.fillRect(8.66 + (i % 7) * 0.1, 1.64 + Math.floor(i / 7) * 0.13, 0.05, 0.05);
      c.restore();
    },
  };
}

function paintGrill(c: Ctx, px: number) {
  // the window's iron grill, with a curl in each bay
  const w = 2.4, top = 0.0, bottom = 2.3;
  c.strokeStyle = '#2d2520'; c.lineWidth = 0.035; c.lineCap = 'round';
  for (let i = 1; i < 6; i++) { const x = (w * i) / 6; c.beginPath(); c.moveTo(x, top); c.lineTo(x, bottom); c.stroke(); }
  for (const y of [0.78, 1.55]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.lineWidth = 0.02;
  for (let i = 0; i < 6; i++) {
    const cx = (w * (i + 0.5)) / 6;
    c.beginPath(); c.arc(cx, 1.93, 0.1, 0.2, Math.PI * 1.7); c.stroke();
  }
  void px;
}

function paintCurtain(c: Ctx, px: number) {
  // block-printed cotton, gathered: folds as darker stripes, a small motif printed on
  const w = 0.8, y0 = 0.0, y1 = 2.7;
  cut(c, px, () => { c.moveTo(0.02, y0); c.lineTo(w - 0.04, y0); c.quadraticCurveTo(w - 0.16, y1 * 0.6, w - 0.1, y1); c.lineTo(0.06, y1); c.quadraticCurveTo(0.12, y1 * 0.5, 0.02, y0); }, C.saffron, 1.2);
  c.save(); c.beginPath(); c.moveTo(0.02, y0); c.lineTo(w - 0.04, y0); c.quadraticCurveTo(w - 0.16, y1 * 0.6, w - 0.1, y1); c.lineTo(0.06, y1); c.quadraticCurveTo(0.12, y1 * 0.5, 0.02, y0); c.clip();
  for (let x = 0.08; x < w; x += 0.14) { c.fillStyle = 'rgba(120,60,20,.25)'; c.fillRect(x, 0, 0.05, y1); }
  c.fillStyle = 'rgba(150,40,30,.6)';
  for (let y = 0.15; y < y1; y += 0.22) for (let x = 0.1 + ((y * 10) % 2) * 0.07; x < w; x += 0.16) { c.beginPath(); c.arc(x, y, 0.025, 0, 7); c.fill(); }
  dots(c, 0, 0, w, y1, 'rgba(90,40,10,.6)', 'right', 700, 5);
  c.restore();
  c.fillStyle = '#8a6a46'; c.fillRect(0, y0 - 0.02, w + 0.1, 0.04);
}

function paintShelf(c: Ctx, px: number) {
  // the plank sits at y 1.1 on this 3.7 tall card
  const py = 1.1;
  const books: [string, number, number][] = [[C.indigo, 0.11, 0.42], [C.terracotta, 0.09, 0.5], [C.cream, 0.1, 0.38], [C.olive, 0.13, 0.46], [C.chai, 0.08, 0.4], [C.coffee, 0.12, 0.48]];
  let x = 0.15;
  books.forEach(([col, bw, bh], i) => {
    cut(c, px, () => c.rect(x, py - bh, bw, bh), col, 0.9);
    c.fillStyle = 'rgba(255,245,225,.55)'; c.fillRect(x + 0.02, py - bh + 0.06, bw - 0.04, 0.012); c.fillRect(x + 0.02, py - 0.08, bw - 0.04, 0.012);
    x += bw + (i === 3 ? 0.04 : 0.008);
  });
  // a leaning book
  cut(c, px, () => poly(c, [[x + 0.02, py], [x + 0.13, py], [x + 0.36, py - 0.36], [x + 0.25, py - 0.4]]), C.tealDark, 0.9);
  // a framed photo of the mountains
  cut(c, px, () => c.rect(1.25, py - 0.58, 0.55, 0.58), '#5a3b25', 1.2);
  c.fillStyle = '#cfe0e6'; c.fillRect(1.3, py - 0.53, 0.45, 0.48);
  c.fillStyle = '#7d8fa0'; poly(c, [[1.3, py - 0.05], [1.45, py - 0.36], [1.55, py - 0.24], [1.64, py - 0.42], [1.75, py - 0.05]]); c.fill(); c.beginPath();
  c.fillStyle = '#f4f2ee'; poly(c, [[1.6, py - 0.34], [1.64, py - 0.42], [1.68, py - 0.34]]); c.fill(); c.beginPath();
  // a brass diya
  cut(c, px, () => { c.ellipse(2.0, py - 0.05, 0.1, 0.05, 0, 0, Math.PI); c.lineTo(1.9, py - 0.05); }, C.brass, 0.8);
  cut(c, px, () => c.ellipse(2.0, py - 0.13, 0.025, 0.05, 0, 0, 7), '#f2b14a', 0.2);
  // the plank and its brackets
  cut(c, px, () => c.rect(0.05, py, 2.3, 0.08), C.sheesham, 1.5);
  grain(c, 0.05, py, 2.3, 0.08, C.sheeshamDark, 4);
  for (const bx of [0.3, 2.0]) cut(c, px, () => poly(c, [[bx, py + 0.08], [bx + 0.06, py + 0.08], [bx + 0.06, py + 0.3]]), '#2d2520', 0.6);
  // a money plant trailing off the end
  cut(c, px, () => { c.moveTo(2.12, py); c.lineTo(2.3, py); c.lineTo(2.27, py - 0.18); c.lineTo(2.15, py - 0.18); }, C.terracotta, 0.9);
  const r = rng(12);
  c.strokeStyle = C.leafDark; c.lineWidth = 0.01;
  for (const [ex, ey] of [[2.45, py + 0.9], [2.2, py + 0.6], [2.35, py + 1.2]] as const) {
    c.beginPath(); c.moveTo(2.21, py - 0.1); c.bezierCurveTo(2.4, py + 0.1, ex - 0.1, ey - 0.3, ex, ey); c.stroke();
    for (let t = 0.15; t < 1; t += 0.16) {
      const lx = 2.21 + (ex - 2.21) * t + (r() - 0.5) * 0.05, ly = py - 0.1 + (ey - py + 0.1) * t;
      cut(c, px, () => c.ellipse(lx, ly, 0.035, 0.05, r() * 3, 0, 7), r() < 0.5 ? C.leaf : C.olive, 0.5);
    }
  }
}

function paintDesk(c: Ctx, px: number) {
  // 7.2 wide, 2.25 tall; the top at y 0
  const w = 7.2;
  cut(c, px, () => { c.rect(0.25, 0.42, 0.13, 1.83); c.rect(3.3, 0.42, 0.13, 1.83); }, C.sheeshamDark, 1.2);
  cut(c, px, () => c.rect(5.0, 0.42, 1.95, 1.83), C.sheesham, 1.4);
  grain(c, 5.0, 0.42, 1.95, 1.83, C.sheeshamDark, 7);
  for (const dy of [0.5, 1.15]) {
    cut(c, px, () => c.rect(5.12, dy, 1.71, 0.56), '#7a4a2c', 0.7);
    cut(c, px, () => c.rect(5.85, dy + 0.24, 0.25, 0.05), C.brass, 0.4);
  }
  dots(c, 5.0, 0.42, 1.95, 1.83, 'rgba(30,15,5,.6)', 'down', 1200, 8);
  cut(c, px, () => c.rect(0.1, 0.14, w - 0.2, 0.3), '#7a4a2c', 1.2);
  grain(c, 0.1, 0.14, w - 0.2, 0.3, C.sheeshamDark, 9);
  cut(c, px, () => c.rect(0, 0, w, 0.15), C.sheesham, 1.6);
  grain(c, 0, 0, w, 0.15, C.sheeshamDark, 10);
  c.fillStyle = 'rgba(255,230,200,.25)'; c.fillRect(0, 0, w, 0.02);
  // the laptop cable, dropping to the floor
  c.strokeStyle = '#2a2420'; c.lineWidth = 0.025;
  c.beginPath(); c.moveTo(4.6, 0.15); c.bezierCurveTo(4.7, 0.9, 4.2, 1.5, 4.4, 2.25); c.stroke();
}

type Screen = 'code' | 'stack' | 'hello';
function paintLaptop(c: Ctx, px: number, screen: Screen, night: boolean) {
  // card is 1.9 x 3.4; the desk top is at y 1.15 from the top
  const dy = 1.15, sx = 0.2, sw = 1.5, sh = 0.95;
  cut(c, px, () => { c.moveTo(sx - 0.05, dy); c.lineTo(sx + sw + 0.05, dy); c.lineTo(sx + sw + 0.12, dy + 0.06); c.lineTo(sx - 0.12, dy + 0.06); }, '#b9bcc2', 1.2);
  cut(c, px, () => rr(c, sx, dy - sh - 0.02, sw, sh, 0.04), '#3a3a40', 1.3);
  const bg = night ? '#1d1a2b' : '#262433';
  c.fillStyle = bg; c.fillRect(sx + 0.05, dy - sh + 0.03, sw - 0.1, sh - 0.12);
  const x0 = sx + 0.1, y0 = dy - sh + 0.12;
  c.save(); c.beginPath(); c.rect(sx + 0.05, dy - sh + 0.03, sw - 0.1, sh - 0.12); c.clip();
  if (screen === 'code') {
    c.fillStyle = '#3a3650'; c.fillRect(sx + 0.05, dy - sh + 0.03, sw - 0.1, 0.07);
    text(c, 'main.py', x0, y0 - 0.025, 0.045, '#cfc6ff', 'DM Sans', 500);
    const lines: [string, string][] = [
      ['from fastapi import FastAPI', '#c792ea'], ['', ''], ['app = FastAPI()', '#efe4cc'], ['', ''],
      ['@app.get("/")', '#e09a3a'], ['def hello():', '#82aaff'], ['    return {"from": "Indore"}', '#9fd8a8'],
    ];
    lines.forEach(([s, col], i) => { if (s) text(c, s, x0, y0 + 0.07 + i * 0.085, 0.052, col, 'DM Sans', 500); });
    c.fillStyle = '#efe4cc'; c.fillRect(x0 + 0.62, y0 + 0.07 + 6 * 0.085 - 0.045, 0.025, 0.055);
  } else if (screen === 'stack') {
    text(c, 'what I build with', x0, y0 + 0.04, 0.06, '#cfc6ff', 'DM Sans', 500);
    const tags = ['Python', 'FastAPI', 'Docker', 'CI/CD', 'React', 'Next.js', 'TypeScript', 'React Native'];
    let tx = x0, ty = y0 + 0.14;
    tags.forEach((t) => {
      c.font = `500 ${0.05 * c.getTransform().a}px "DM Sans"`;
      const tw = c.measureText(t).width / c.getTransform().a + 0.06;
      if (tx + tw > sx + sw - 0.08) { tx = x0; ty += 0.12; }
      c.fillStyle = 'rgba(224,154,58,.25)'; c.beginPath(); rr(c, tx, ty - 0.065, tw, 0.09, 0.03); c.fill();
      text(c, t, tx + 0.03, ty, 0.05, '#f3d7a8', 'DM Sans', 500);
      tx += tw + 0.04;
    });
  } else {
    text(c, "Hi, I'm Lakshya", sx + sw / 2, y0 + 0.28, 0.13, '#efe4cc', 'Caveat', 600, 'center');
    text(c, 'software engineer · Indore', sx + sw / 2, y0 + 0.42, 0.05, '#cfc6ff', 'DM Sans', 500, 'center');
  }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.08)'; poly(c, [[sx + 0.05, dy - sh + 0.03], [sx + 0.5, dy - sh + 0.03], [sx + 0.2, dy - 0.09], [sx + 0.05, dy - 0.09]]); c.fill();
}

function paintLamp(c: Ctx, px: number, on: boolean) {
  // card 1.3 x 3.4; desk top at y 1.15
  const dy = 1.15;
  if (on) glowPool(c, 0.75, dy + 0.02, 0.6, 0.09, '#ffd27a', 1.3);
  cut(c, px, () => c.ellipse(0.35, dy - 0.03, 0.2, 0.05, 0, 0, 7), '#2d2520', 1);
  c.strokeStyle = '#2d2520'; c.lineWidth = 0.045; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.35, dy - 0.05); c.lineTo(0.22, dy - 0.75); c.lineTo(0.73, dy - 1.12); c.stroke();
  c.fillStyle = C.brass; for (const [x, y] of [[0.22, dy - 0.75]]) { c.beginPath(); c.arc(x, y, 0.035, 0, 7); c.fill(); }
  if (on) { c.save(); c.fillStyle = 'rgba(255,214,130,.26)'; poly(c, [[0.5, dy - 0.74], [0.98, dy - 0.74], [1.3, dy], [0.15, dy]]); c.fill(); c.restore(); }
  // a cone shade hanging from the arm's end, opening downward
  const shadePath = () => poly(c, [[0.66, dy - 1.1], [0.8, dy - 1.1], [1.02, dy - 0.74], [0.46, dy - 0.74]]);
  cut(c, px, shadePath, C.chai, 1.2);
  shade(c, shadePath, 0.44, dy - 1.12, 0.6, 0.4, 'rgba(80,30,5,.75)', 'left', 600, 3);
  cut(c, px, () => c.rect(0.68, dy - 1.16, 0.1, 0.07), '#2d2520', 0.4);
  cut(c, px, () => c.ellipse(0.74, dy - 0.74, 0.12, 0.03, 0, 0, Math.PI), on ? '#fff1c4' : '#e8dcc0', 0.3);
  // pens in a cup
  cut(c, px, () => c.rect(0.95, dy - 0.22, 0.16, 0.22), C.teal, 0.8);
  for (const [x, col] of [[0.98, C.terracotta], [1.03, C.indigo], [1.08, C.coffee]] as const) { c.fillStyle = col; c.fillRect(x, dy - 0.38, 0.018, 0.18); }
}

function paintMug(c: Ctx, px: number) {
  // card 1.3 x 2.9; desk top at y 0.65
  const dy = 0.65;
  cut(c, px, () => c.rect(0.05, dy - 0.07, 0.62, 0.07), C.indigo, 0.8);
  cut(c, px, () => c.rect(0.08, dy - 0.13, 0.56, 0.06), C.cream, 0.8);
  cut(c, px, () => c.rect(0.05, dy - 0.19, 0.6, 0.06), C.olive, 0.8);
  cut(c, px, () => { c.moveTo(0.78, dy - 0.34); c.lineTo(1.08, dy - 0.34); c.lineTo(1.05, dy); c.lineTo(0.81, dy); }, '#f1e8d6', 1.2);
  c.strokeStyle = '#f1e8d6'; c.lineWidth = 0.04; c.beginPath(); c.arc(1.1, dy - 0.18, 0.08, -1.3, 1.3); c.stroke();
  c.fillStyle = C.chai; c.fillRect(0.8, dy - 0.22, 0.26, 0.05);
  c.strokeStyle = 'rgba(255,250,240,.8)'; c.lineWidth = 0.018; c.lineCap = 'round';
  for (const k of [0, 1]) { c.beginPath(); c.moveTo(0.88 + k * 0.1, dy - 0.38); c.bezierCurveTo(0.84 + k * 0.1, dy - 0.5, 0.96 + k * 0.1, dy - 0.56, 0.9 + k * 0.1, dy - 0.7); c.stroke(); }
}

function paintMe(c: Ctx, px: number, t: number) {
  // card 1.9 x 3.8, seen from behind, sitting at the desk; t flips the hands while typing
  const cx = 0.95, sh = 0.02 * (t ? 1 : -1);
  // chair: five spokes, gas lift, seat, a tall mesh back
  c.strokeStyle = '#2a2724'; c.lineWidth = 0.045; c.lineCap = 'round';
  for (const dx of [-0.5, -0.25, 0, 0.25, 0.5]) { c.beginPath(); c.moveTo(cx, 3.55); c.lineTo(cx + dx, 3.72); c.stroke(); }
  c.fillStyle = '#2a2724'; for (const dx of [-0.5, -0.25, 0, 0.25, 0.5]) { c.beginPath(); c.arc(cx + dx, 3.75, 0.045, 0, 7); c.fill(); }
  cut(c, px, () => c.rect(cx - 0.035, 2.95, 0.07, 0.62), '#4a4744', 0.8);
  cut(c, px, () => rr(c, cx - 0.5, 2.8, 1.0, 0.18, 0.06), '#33302d', 1.2);
  // arms reach to the keyboard on either side of the chair back
  cut(c, px, () => { c.moveTo(cx - 0.42, 1.75); c.quadraticCurveTo(cx - 0.62, 2.1 + sh, cx - 0.48, 2.42 + sh); c.lineTo(cx - 0.36, 2.38 + sh); c.quadraticCurveTo(cx - 0.45, 2.05, cx - 0.3, 1.8); }, C.indigo, 1);
  cut(c, px, () => { c.moveTo(cx + 0.42, 1.75); c.quadraticCurveTo(cx + 0.62, 2.1 - sh, cx + 0.48, 2.42 - sh); c.lineTo(cx + 0.36, 2.38 - sh); c.quadraticCurveTo(cx + 0.45, 2.05, cx + 0.3, 1.8); }, C.indigo, 1);
  // torso in a hoodie
  cut(c, px, () => { c.moveTo(cx - 0.44, 2.75); c.lineTo(cx - 0.46, 1.95); c.quadraticCurveTo(cx - 0.44, 1.62, cx - 0.2, 1.56); c.lineTo(cx + 0.2, 1.56); c.quadraticCurveTo(cx + 0.44, 1.62, cx + 0.46, 1.95); c.lineTo(cx + 0.44, 2.75); }, C.indigo, 1.3);
  shade(c, () => c.rect(cx - 0.46, 1.56, 0.92, 1.2), cx - 0.46, 1.56, 0.92, 1.2, 'rgba(15,20,45,.8)', 'left', 1300, 13);
  // the hood, folded down
  cut(c, px, () => { c.moveTo(cx - 0.2, 1.58); c.quadraticCurveTo(cx, 1.92, cx + 0.2, 1.58); }, '#2b3760', 0.6);
  // mesh chair back in front of the lower torso
  cut(c, px, () => rr(c, cx - 0.42, 2.05, 0.84, 0.78, 0.12), 'rgba(35,33,31,.92)', 1.4);
  c.strokeStyle = 'rgba(120,115,110,.35)'; c.lineWidth = 0.006;
  for (let y = 2.1; y < 2.8; y += 0.04) { c.beginPath(); c.moveTo(cx - 0.38, y); c.lineTo(cx + 0.38, y); c.stroke(); }
  // neck and head: hair from behind, ears, nothing of the face
  cut(c, px, () => c.rect(cx - 0.07, 1.42, 0.14, 0.18), '#a7704a', 0.6);
  cut(c, px, () => { c.ellipse(cx - 0.17, 1.27, 0.04, 0.06, 0, 0, 7); c.ellipse(cx + 0.17, 1.27, 0.04, 0.06, 0, 0, 7); }, '#a7704a', 0.5);
  cut(c, px, () => { c.ellipse(cx, 1.22, 0.18, 0.22, 0, 0, 7); }, '#1d1612', 1.1);
  shade(c, () => c.ellipse(cx, 1.22, 0.18, 0.22, 0, 0, 7), cx - 0.18, 1.0, 0.36, 0.44, 'rgba(120,90,60,.5)', 'up', 260, 15);
}

function paintPlant(c: Ctx, px: number) {
  // a monstera in a terracotta pot; card 1.6 x 2.4
  const r = rng(40);
  const leaves: [number, number, number, number][] = [[0.8, 0.55, 0.32, -0.3], [0.45, 0.85, 0.28, -0.9], [1.15, 0.9, 0.3, 0.8], [0.62, 1.25, 0.24, -1.4], [1.0, 1.3, 0.26, 1.3], [0.82, 0.95, 0.3, 0.1]];
  c.strokeStyle = C.leafDark; c.lineWidth = 0.02;
  for (const [x, y] of leaves) { c.beginPath(); c.moveTo(0.8, 1.75); c.quadraticCurveTo(0.8, (y + 1.75) / 2, x, y); c.stroke(); }
  leaves.forEach(([x, y, s, a], i) => {
    const col = i % 2 ? C.leaf : '#5b7a40';
    cut(c, px, () => c.ellipse(x, y, s * 0.75, s, a, 0, 7), col, 1.1);
    // the splits that make it a monstera
    c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = 'rgba(0,0,0,0)';
    c.fillStyle = 'rgba(0,0,0,1)'; c.globalCompositeOperation = 'destination-out';
    for (let k = -2; k <= 2; k++) { if (k === 0) continue; c.beginPath(); c.moveTo(Math.sign(k) * s * 0.75, k * s * 0.22); c.lineTo(Math.sign(k) * s * 0.25, k * s * 0.14); c.lineTo(Math.sign(k) * s * 0.75, k * s * 0.22 + 0.025); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(30,50,20,.6)'; c.lineWidth = 0.008;
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -s * 0.9); c.lineTo(0, s * 0.9); c.stroke(); c.restore();
    void r;
  });
  cut(c, px, () => { c.moveTo(0.42, 1.72); c.lineTo(1.18, 1.72); c.lineTo(1.08, 2.38); c.lineTo(0.52, 2.38); }, C.terracotta, 1.4);
  cut(c, px, () => c.rect(0.38, 1.66, 0.84, 0.12), '#c4654a', 1);
  shade(c, () => { c.moveTo(0.42, 1.72); c.lineTo(1.18, 1.72); c.lineTo(1.08, 2.38); c.lineTo(0.52, 2.38); }, 0.4, 1.7, 0.8, 0.7, 'rgba(70,20,10,.7)', 'right', 700, 41);
}

function paintStool(c: Ctx, px: number) {
  // a cane mudha with a cutting chai and two books; card 1.2 x 1.7
  const top = 0.75;
  cut(c, px, () => { c.moveTo(0.15, top); c.lineTo(1.05, top); c.quadraticCurveTo(0.8, top + 0.48, 1.05, 1.7); c.lineTo(0.15, 1.7); c.quadraticCurveTo(0.4, top + 0.48, 0.15, top); }, '#c49a5c', 1.3);
  c.save(); c.beginPath(); c.moveTo(0.15, top); c.lineTo(1.05, top); c.quadraticCurveTo(0.8, top + 0.48, 1.05, 1.7); c.lineTo(0.15, 1.7); c.quadraticCurveTo(0.4, top + 0.48, 0.15, top); c.clip();
  c.strokeStyle = 'rgba(90,55,20,.55)'; c.lineWidth = 0.014;
  for (let x = -1; x < 2; x += 0.07) { c.beginPath(); c.moveTo(x, top); c.lineTo(x + 0.95, 1.7); c.stroke(); c.beginPath(); c.moveTo(x + 0.95, top); c.lineTo(x, 1.7); c.stroke(); }
  c.restore();
  cut(c, px, () => c.ellipse(0.6, top, 0.48, 0.06, 0, 0, 7), '#a87c44', 1);
  cut(c, px, () => c.rect(0.28, top - 0.1, 0.42, 0.08), C.terracotta, 0.7);
  cut(c, px, () => c.rect(0.32, top - 0.17, 0.36, 0.07), C.indigo, 0.7);
  // cutting chai: a small ribbed glass, half full
  cut(c, px, () => { c.moveTo(0.78, top - 0.3); c.lineTo(0.95, top - 0.3); c.lineTo(0.93, top - 0.04); c.lineTo(0.8, top - 0.04); }, 'rgba(235,240,240,.75)', 0.6);
  c.fillStyle = '#b8864f'; c.fillRect(0.8, top - 0.2, 0.135, 0.15);
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.006; for (let x = 0.81; x < 0.94; x += 0.025) { c.beginPath(); c.moveTo(x, top - 0.29); c.lineTo(x, top - 0.05); c.stroke(); }
}

// ---------- assemble ----------

export interface HomeScene {
  scene: SpreadScene;
  setLight(name: LightName): void;
  lamp: THREE.PointLight;
  tick(dt: number, typing: boolean): boolean;
}

export function buildHome(book: Book, spread: number, light: LightName): HomeScene {
  const s = new SpreadScene(book, spread);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date());
  let cur = light, screen: Screen = 'code', lampOn = light === 'night', typing = 0, tAcc = 0;

  const sky = makeSheet({ w: 3.8, h: 4.7, draw: (c, px) => paintSky(c, px, cur), back: '#c9b48f', res: 120 });
  s.add({ obj: sky.group, x: 2.1, z: -3.25, depth: 1, side: 'R', wiggle: false });

  const wallW = 9.8, wallH = 5;
  const wall = makePiece({
    w: wallW, h: wallH, thick: 0.06, radius: 0.02,
    holes: [[[0.9, -0.8], [3.3, -0.8], [3.3, 1.5], [0.9, 1.5]]],
    front: paintWall(month), back: { base: '#b38a5a' }, edge: 0xd9c29a, res: 110, seed: 33,
  });
  wall.position.y = wallH / 2;
  const wallG = new THREE.Group(); wallG.add(wall);
  s.add({ obj: wallG, x: 0, z: -2.72, depth: 0.95, side: 'M', wiggle: false });

  const grill = makeSheet({ w: 2.4, h: 4.0, draw: (c, px) => paintGrill(c, px), back: '#2d2520', res: 150 });
  s.add({ obj: grill.group, x: 2.1, z: -2.78, depth: 0.9, side: 'R', wiggle: false });

  const curtain = makeSheet({ w: 0.9, h: 4.25, draw: (c, px) => { c.translate(0.02, 0.1); paintCurtain(c, px); }, back: '#c98a3a' });
  s.add({ obj: curtain.group, x: 0.62, z: -2.55, depth: 0.85, side: 'R' });

  const shelf = makeSheet({ w: 2.6, h: 3.7, draw: (c, px) => paintShelf(c, px), back: '#b99a70' });
  s.add({ obj: shelf.group, x: -2.55, z: -2.55, depth: 0.8, side: 'L' });

  const desk = makeSheet({ w: 7.2, h: 2.25, draw: (c, px) => paintDesk(c, px), back: '#5a3820', res: 140 });
  s.add({ obj: desk.group, x: -0.15, z: -0.95, depth: 0.55, side: 'M', wiggle: false });

  const lamp = makeSheet({ w: 1.3, h: 3.4, draw: (c, px) => paintLamp(c, px, lampOn), back: '#3a2a1f', glow: true });
  const lampL = s.add({ obj: lamp.group, x: -2.55, z: -1.2, depth: 0.6, side: 'L' });

  const laptop = makeSheet({ w: 1.9, h: 3.4, draw: (c, px) => paintLaptop(c, px, screen, cur === 'night'), back: '#8a8d93', glow: true, res: 260 });
  const lapL = s.add({ obj: laptop.group, x: 1.4, z: -1.2, depth: 0.6, side: 'R' });

  const mug = makeSheet({ w: 1.3, h: 2.9, draw: (c, px) => paintMug(c, px), back: '#d8c7a6' });
  s.add({ obj: mug.group, x: 2.9, z: -1.15, depth: 0.6, side: 'R' });

  // drawn at 1.3x so a seated person is the right size next to the desk
  const me = makeSheet({ w: 2.5, h: 5.0, draw: (c, px) => { c.translate(1.25, 5.0); c.scale(1.3, 1.3); c.translate(-0.95, -3.8); paintMe(c, px, typing); }, back: '#2b3760', res: 170 });
  s.add({ obj: me.group, x: 0.15, z: 0.35, depth: 0.3, side: 'M' });

  const plant = makeSheet({ w: 1.6, h: 2.4, draw: (c, px) => paintPlant(c, px), back: '#4f6b3a' });
  s.add({ obj: plant.group, x: -3.55, z: 2.35, depth: 0.02, side: 'L' });

  const stool = makeSheet({ w: 1.2, h: 1.7, draw: (c, px) => paintStool(c, px), back: '#a87c44' });
  s.add({ obj: stool.group, x: 3.75, z: 2.0, depth: 0.05, side: 'R' });

  // a real warm light in the lamp's shade, so the desk is lit at night
  const lampLight = new THREE.PointLight(0xffc27a, 0, 7, 2);
  lampLight.position.set(-0.05, 2.75, 0.25);
  lamp.group.add(lampLight);

  const glowFor = () => {
    const n = cur === 'night';
    laptop.setGlow(n ? 0.85 : 0.3);
    lamp.setGlow(lampOn ? (n ? 0.55 : 0.2) : 0);
  };
  lapL.onClick = () => { screen = screen === 'code' ? 'stack' : screen === 'stack' ? 'hello' : 'code'; laptop.repaint(); };
  lampL.onClick = () => { lampOn = !lampOn; lamp.repaint(); glowFor(); };
  glowFor();

  return {
    scene: s,
    lamp: lampLight,
    setLight(name) {
      const was = cur === 'night';
      cur = name;
      if ((name === 'night') !== was) { lampOn = name === 'night'; lamp.repaint(); }
      sky.repaint(); laptop.repaint(); glowFor();
    },
    tick(dt, isTyping) {
      // the lamp light follows how far the lamp has stood up
      lampLight.intensity = lampOn ? (cur === 'night' ? 5 : 1.6) * lampL.s : 0;
      if (!isTyping) return false;
      tAcc += dt;
      if (tAcc > 0.17) { tAcc = 0; typing = typing ? 0 : 1; me.repaint(); return true; }
      return false;
    },
  };
}
export type { Sheet };
