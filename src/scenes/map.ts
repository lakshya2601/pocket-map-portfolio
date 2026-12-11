import * as THREE from 'three';
import { Book } from '../engine/book';
import { makeSheet, FaceSpec } from '../engine/paper';
import { SpreadScene } from '../engine/popup';
import { LightName } from '../engine/light';
import { rng } from '../engine/motion';
import { C, Ctx, cut, rr, poly, dots, shade, glowPool, text } from './kit';
import GEO from './india.json';

// The Map of India: the index of the book. India's official outline (DataMeet's Survey of India based
// composite), printed across both pages; neighbours and coast from Natural Earth. The places stand up
// out of it as small pop-ups; click one and the book turns to it.

const [GW, , GS] = GEO.bounds as number[];
const K = 0.224, COS = Math.cos((22 * Math.PI) / 180), LNG0 = 84, LAT0 = 21.5;
/** longitude/latitude → spread coordinates (x across, spine at 0; z toward the reader) */
export const at = (lng: number, lat: number): [number, number] => [(lng - LNG0) * K * COS, (LAT0 - lat) * K];
const unpack = (ring: number[]) => { const pts: [number, number][] = []; for (let i = 0; i < ring.length; i += 2) pts.push(at(GW + ring[i] / 1000, GS + ring[i + 1] / 1000)); return pts; };
const INDIA = (GEO.india as number[][]).map(unpack);
const NEIGH = (GEO.neighbours as number[][]).map(unpack);
const STATES = (GEO.states as number[][]).map(unpack);
const MAP_W = 66, MAP_E = 98, MAP_S = 5.5, MAP_N = 37.6;

const RIVERS: [number, number][][] = [
  // Narmada, past Indore to the Gulf of Khambhat; Ganga for bearings
  [[81.7, 22.7], [80.6, 23.0], [79.9, 23.1], [78.6, 22.8], [77.3, 22.5], [76.4, 22.2], [75.6, 22.2], [74.4, 22.0], [73.4, 21.8], [72.7, 21.6]],
  [[78.2, 30.0], [78.6, 29.0], [79.6, 27.6], [80.4, 26.4], [81.9, 25.4], [83.0, 25.3], [84.4, 25.7], [85.6, 25.5], [87.2, 25.2], [88.0, 24.6], [88.3, 23.4], [88.2, 22.3]],
];

export interface Place { id: string; title: string; sub: string; spread: number; lng: number; lat: number; stops: number; }
export const PLACES: Place[] = [
  { id: 'indore', title: 'Indore', sub: 'home · neighbourhood cafe', spread: 1, lng: 75.86, lat: 22.72, stops: 1 },
  { id: 'mandu', title: 'Dhar and Mandu', sub: 'native place · the old hill town', spread: 4, lng: 75.4, lat: 22.35, stops: 2 },
  { id: 'hills', title: 'Himalayas', sub: 'Manali & Shinku La 2021 · Sar Pass 2023 · Kalga 2025', spread: 5, lng: 77.3, lat: 32.0, stops: 3 },
  { id: 'blr', title: 'Bengaluru', sub: 'HSR Layout · Church Street', spread: 6, lng: 77.59, lat: 12.97, stops: 2 },
];
// Indore, Dhar and Mandu are a few km apart: Mandu's pop-up stands a little west, with a leader to its true spot
const MANDU_AT: [number, number] = [-2.55, 0.05];

// ---------- the printed map ----------
const path = (c: Ctx, pts: [number, number][]) => { pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.closePath(); };

export const mapFace = (side: 'L' | 'R', w: number, h: number): FaceSpec => ({
  base: '#efe6d2', rough: 0.9, grain: 0.8,
  draw(c, Wpx, Hpx) {
    c.save(); c.scale(Wpx / w, Hpx / h); c.translate(side === 'L' ? w : 0, h / 2);
    const [x0, zN] = at(MAP_W, MAP_N), [x1, zS] = at(MAP_E, MAP_S);
    // the map sheet: sea, then the neighbours as plain land, then India in kraft, a layer above
    c.save(); c.beginPath(); c.rect(x0, zN, x1 - x0, zS - zN); c.clip();
    c.fillStyle = '#b5cfc9'; c.fillRect(x0, zN, x1 - x0, zS - zN);
    const r = rng(side === 'L' ? 301 : 302);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.008;
    for (let i = 0; i < 160; i++) { const wx = x0 + r() * (x1 - x0), wz = zN + r() * (zS - zN); c.beginPath(); c.arc(wx, wz, 0.035, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    c.fillStyle = '#e6dcc6'; c.beginPath(); NEIGH.forEach((p) => path(c, p)); c.fill('evenodd');
    dots(c, x0, zN, x1 - x0, zS - zN, 'rgba(120,100,70,.25)', 'flat', 1800, 303, 0.01);
    c.save(); c.shadowColor = 'rgba(40,25,10,.45)'; c.shadowBlur = 7; c.shadowOffsetY = 3; c.shadowOffsetX = 1;
    c.fillStyle = '#d9bd8c'; c.beginPath(); INDIA.forEach((p) => path(c, p)); c.fill(); c.restore();
    c.save(); c.beginPath(); INDIA.forEach((p) => path(c, p)); c.clip();
    dots(c, x0, zN, x1 - x0, zS - zN, 'rgba(120,80,40,.5)', 'flat', 9000, 304, 0.01);
    // state lines, faint and dashed
    c.strokeStyle = 'rgba(80,50,25,.3)'; c.lineWidth = 0.008; c.setLineDash([0.04, 0.03]);
    for (const l of STATES) { c.beginPath(); l.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.stroke(); }
    c.setLineDash([]);
    // rivers
    c.strokeStyle = '#7fa7a0'; c.lineCap = c.lineJoin = 'round';
    RIVERS.forEach((rv, i) => { c.lineWidth = i ? 0.022 : 0.028; c.beginPath(); rv.forEach(([g, t], k) => { const [x, z] = at(g, t); k ? c.lineTo(x, z) : c.moveTo(x, z); }); c.stroke(); });
    c.restore();
    c.strokeStyle = 'rgba(80,50,25,.55)'; c.lineWidth = 0.01; c.beginPath(); INDIA.forEach((p) => path(c, p)); c.stroke();
    // graticule every 5 degrees
    c.strokeStyle = 'rgba(60,90,85,.18)'; c.lineWidth = 0.006;
    for (let g = 70; g < MAP_E; g += 5) { const [x] = at(g, 0); c.beginPath(); c.moveTo(x, zN); c.lineTo(x, zS); c.stroke(); }
    for (let t = 10; t < MAP_N; t += 5) { const [, z] = at(0, t); c.beginPath(); c.moveTo(x0, z); c.lineTo(x1, z); c.stroke(); }
    c.restore();
    // the frame, with degree marks
    c.strokeStyle = 'rgba(59,36,24,.7)'; c.lineWidth = 0.018; c.strokeRect(x0, zN, x1 - x0, zS - zN);
    c.lineWidth = 0.008; c.strokeRect(x0 - 0.05, zN - 0.05, x1 - x0 + 0.1, zS - zN + 0.1);
    for (let g = 70; g < MAP_E; g += 5) { const [x] = at(g, 0); text(c, `${g}°E`, x, zN - 0.08, 0.06, 'rgba(59,36,24,.6)', 'DM Sans', 500, 'center'); }
    for (let t = 10; t < MAP_N; t += 5) { const [, z] = at(0, t); text(c, `${t}°N`, x0 - 0.09, z + 0.02, 0.06, 'rgba(59,36,24,.6)', 'DM Sans', 500, 'right'); }
    // seas and the three states that matter here
    for (const [s, g, t] of [['Arabian Sea', 67.5, 15.5], ['Bay of Bengal', 86.5, 15.8], ['Indian Ocean', 80, 6.6]] as const) {
      const [x, z] = at(g, t); text(c, s, x, z, 0.13, 'rgba(50,80,75,.65)', 'Fraunces', 500, 'center');
    }
    const lab = GEO.labels as Record<string, number[]>;
    for (const nm of Object.keys(lab)) {
      const [x, z] = at(lab[nm][0], lab[nm][1] - (nm === 'Madhya Pradesh' ? 0.9 : 0));
      text(c, nm.toUpperCase().split('').join(String.fromCharCode(8202)), x, z, 0.06, 'rgba(80,50,25,.55)', 'DM Sans', 500, 'center');
    }
    // the bike trail from home to the hills and down south
    const [ix, iz] = at(75.86, 22.72);
    c.strokeStyle = '#b23a2e'; c.lineWidth = 0.026; c.setLineDash([0.09, 0.07]); c.lineCap = 'round';
    for (const [g, t, bend] of [[77.3, 32.0, -0.5], [77.59, 12.97, 0.45]] as const) {
      const [ex, ez] = at(g, t); c.beginPath(); c.moveTo(ix, iz); c.quadraticCurveTo((ix + ex) / 2 + bend, (iz + ez) / 2, ex, ez); c.stroke();
    }
    const [mx, mz] = at(75.4, 22.35);
    c.lineWidth = 0.014; c.setLineDash([0.03, 0.03]); c.beginPath(); c.moveTo(mx, mz); c.lineTo(MANDU_AT[0] + 0.3, MANDU_AT[1]); c.stroke();
    c.setLineDash([]);
    for (const p of PLACES) { const [x, z] = at(p.lng, p.lat); c.fillStyle = '#b23a2e'; c.beginPath(); c.arc(x, z, 0.04, 0, 7); c.fill(); c.strokeStyle = '#fbf4e4'; c.lineWidth = 0.012; c.stroke(); }
    // furniture: a cartouche on the left, a compass rose and legend on the right
    if (side === 'L') {
      c.save(); c.shadowColor = 'rgba(40,25,10,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
      c.fillStyle = '#f6efdf'; c.beginPath(); rr(c, -5.35, -3.3, 1.5, 1.35, 0.06); c.fill(); c.restore();
      c.strokeStyle = 'rgba(59,36,24,.6)'; c.lineWidth = 0.01; c.beginPath(); rr(c, -5.28, -3.23, 1.36, 1.21, 0.04); c.stroke();
      text(c, 'Pocket Map', -4.6, -2.92, 0.2, C.coffee, 'Fraunces', 500, 'center');
      text(c, 'of India', -4.6, -2.68, 0.15, C.coffee, 'Fraunces', 500, 'center');
      text(c, 'places that made me', -4.6, -2.38, 0.13, '#a85f22', 'Caveat', 600, 'center');
      text(c, 'Lakshya Porwal · 2026', -4.6, -2.15, 0.085, 'rgba(59,36,24,.65)', 'DM Sans', 500, 'center');
    } else {
      const cx = 3.9, cz = 1.7, R = 0.42;
      c.strokeStyle = 'rgba(59,36,24,.7)'; c.lineWidth = 0.01; c.beginPath(); c.arc(cx, cz, R, 0, 7); c.stroke();
      c.beginPath(); c.arc(cx, cz, R * 0.82, 0, 7); c.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2, L = i % 2 ? R * 0.6 : R * 1.15;
        c.fillStyle = i % 2 ? 'rgba(59,36,24,.45)' : (i === 0 ? '#b23a2e' : C.coffee);
        c.beginPath(); c.moveTo(cx + Math.cos(a) * L, cz + Math.sin(a) * L);
        c.lineTo(cx + Math.cos(a + 0.35) * R * 0.16, cz + Math.sin(a + 0.35) * R * 0.16);
        c.lineTo(cx + Math.cos(a - 0.35) * R * 0.16, cz + Math.sin(a - 0.35) * R * 0.16); c.closePath(); c.fill();
      }
      text(c, 'N', cx, cz - R * 1.25, 0.1, C.coffee, 'Fraunces', 500, 'center');
      // scale bar: 500 km
      const km = (500 / 111) * K;
      c.fillStyle = C.coffee; c.fillRect(3.5, 2.75, km, 0.025); c.fillRect(3.5, 2.72, 0.01, 0.08); c.fillRect(3.5 + km, 2.72, 0.01, 0.08);
      text(c, '500 km', 3.5 + km / 2, 2.66, 0.1, C.coffee, 'DM Sans', 500, 'center');
      // legend
      c.strokeStyle = '#b23a2e'; c.lineWidth = 0.022; c.setLineDash([0.08, 0.06]); c.beginPath(); c.moveTo(3.3, -2.9); c.lineTo(3.75, -2.9); c.stroke(); c.setLineDash([]);
      text(c, 'my bike trail', 3.85, -2.85, 0.11, C.coffee, 'DM Sans', 500);
      c.fillStyle = '#b23a2e'; c.beginPath(); c.arc(3.52, -2.62, 0.08, 0, 7); c.fill();
      text(c, '2', 3.52, -2.59, 0.09, '#fcebeb', 'DM Sans', 500, 'center');
      text(c, 'stops at a place', 3.85, -2.58, 0.11, C.coffee, 'DM Sans', 500);
      text(c, 'Outline: Survey of India based (DataMeet) · coast: Natural Earth', 3.05, 3.55, 0.06, 'rgba(59,36,24,.5)', 'DM Sans', 500);
    }
    c.restore();
    // the gutter
    const gx = side === 'L' ? Wpx : 0, dir = side === 'L' ? -1 : 1, gw = Wpx * 0.07;
    const g = c.createLinearGradient(gx, 0, gx + dir * gw, 0);
    g.addColorStop(0, 'rgba(40,25,10,.4)'); g.addColorStop(1, 'rgba(40,25,10,0)');
    c.fillStyle = g; c.fillRect(Math.min(gx, gx + dir * gw), 0, gw, Hpx);
  },
});

// ---------- pop-up landmarks ----------

function badge(c: Ctx, x: number, y: number, n: number) {
  cut(c, 300, () => c.arc(x, y, 0.07, 0, 7), '#b23a2e', 0.6);
  text(c, String(n), x, y + 0.03, 0.085, '#fcebeb', 'DM Sans', 500, 'center');
}

function paintRajwada(c: Ctx, px: number, night: boolean) {
  // 1.2 x 1.05: Indore's Rajwada, seven tiers over an arched gate, with the cafe's white front tucked in front-left
  const base = 1.02, w = 0.84, x0 = 0.3, th = 0.1;
  for (let i = 0; i < 7; i++) {
    const inset = i * 0.025;
    cut(c, px, () => c.rect(x0 + inset, base - (i + 1) * th, w - inset * 2, th + 0.008), i % 2 ? '#e3cfa8' : '#d8c094', 0.9);
    c.fillStyle = night ? '#f2c36b' : 'rgba(80,45,25,.7)';
    for (let wx = x0 + inset + 0.04; wx < x0 + w - inset - 0.04; wx += 0.055) c.fillRect(wx, base - (i + 1) * th + 0.03, 0.022, 0.04);
    c.fillStyle = '#7a4a2a'; c.fillRect(x0 + inset, base - i * th - 0.012, w - inset * 2, 0.012);
  }
  cut(c, px, () => { c.moveTo(x0 + w / 2 - 0.1, base); c.lineTo(x0 + w / 2 - 0.1, base - 0.16); c.arc(x0 + w / 2, base - 0.16, 0.1, Math.PI, 0); c.lineTo(x0 + w / 2 + 0.1, base); }, '#4a2c18', 0.4);
  cut(c, px, () => { c.moveTo(x0 + w / 2 - 0.04, base - 7 * th); c.lineTo(x0 + w / 2, base - 7 * th - 0.08); c.lineTo(x0 + w / 2 + 0.04, base - 7 * th); }, '#c4654a', 0.4);
  // the cafe, tiny and white, in front
  cut(c, px, () => c.rect(0.02, base - 0.3, 0.32, 0.3), '#f2efe8', 1.2);
  cut(c, px, () => c.rect(0.0, base - 0.33, 0.36, 0.04), '#a8553a', 0.6);
  cut(c, px, () => c.rect(0.12, base - 0.2, 0.1, 0.2), '#5a3220', 0.4);
  if (night) glowPool(c, 0.17, base - 0.12, 0.12, 0.1, '#ffd27a', 1.5);
  badge(c, 1.08, 0.12, 1);
}

function paintJahaz(c: Ctx, px: number) {
  // 1.3 x 0.62: Mandu's Jahaz Mahal, long and low between two tanks, arches below and pavilions above
  const base = 0.6;
  c.fillStyle = '#8fb3ae'; c.fillRect(0.0, base - 0.06, 1.3, 0.06);
  cut(c, px, () => c.rect(0.12, base - 0.3, 1.06, 0.26), '#d9c49c', 1);
  c.fillStyle = 'rgba(70,45,25,.75)';
  for (let x = 0.17; x < 1.14; x += 0.075) { c.beginPath(); c.moveTo(x, base - 0.06); c.lineTo(x, base - 0.17); c.arc(x + 0.025, base - 0.17, 0.025, Math.PI, 0); c.lineTo(x + 0.05, base - 0.06); c.fill(); }
  cut(c, px, () => c.rect(0.08, base - 0.33, 1.14, 0.04), '#c9b28a', 0.6);
  for (const x of [0.25, 0.65, 1.05]) {
    cut(c, px, () => c.rect(x - 0.06, base - 0.44, 0.12, 0.11), '#d9c49c', 0.6);
    cut(c, px, () => { c.arc(x, base - 0.44, 0.07, Math.PI, 0); }, '#cdb58a', 0.6);
  }
  c.fillStyle = 'rgba(90,120,115,.5)'; c.fillRect(0.12, base - 0.05, 1.06, 0.02);
  badge(c, 1.22, 0.08, 2);
}

function paintPeaks(c: Ctx, px: number) {
  // 1.9 x 1.3: three ranges, snow on top; a tent and prayer flags at each of the three trips
  const ranges: [string, [number, number][]][] = [
    ['#a3b1bd', [[0, 1.3], [0.35, 0.45], [0.6, 0.75], [0.95, 0.2], [1.3, 0.6], [1.6, 0.35], [1.9, 1.3]]],
    ['#8a9aa8', [[0, 1.3], [0.2, 0.8], [0.55, 0.55], [0.85, 0.85], [1.15, 0.5], [1.5, 0.8], [1.9, 1.3]]],
    ['#6f7f8c', [[0, 1.3], [0.3, 1.0], [0.7, 0.82], [1.1, 1.05], [1.45, 0.9], [1.9, 1.3]]],
  ];
  ranges.forEach(([col, pts], i) => {
    cut(c, px, () => poly(c, pts), col, 1 + i * 0.3);
    shade(c, () => poly(c, pts), 0, 0, 1.9, 1.3, 'rgba(30,40,55,.5)', 'right', 600, 401 + i);
    if (i < 2) for (let k = 1; k < pts.length - 1; k++) {
      const [x, y] = pts[k]; if (pts[k - 1][1] < y || pts[k + 1][1] < y) continue;
      cut(c, px, () => poly(c, [[x - 0.12, y + 0.13], [x, y], [x + 0.12, y + 0.13], [x + 0.05, y + 0.1], [x, y + 0.15], [x - 0.05, y + 0.1]]), '#f7f5f0', 0.4);
    }
  });
  const flags = ['#e0453a', '#f2c14b', '#3f7fbf', '#f7f5f0', '#5f9a4a'];
  for (const [tx, ty] of [[0.42, 1.15], [0.98, 1.2], [1.55, 1.15]] as const) {
    cut(c, px, () => poly(c, [[tx - 0.08, ty], [tx, ty - 0.1], [tx + 0.08, ty]]), tx < 0.9 ? C.chai : tx < 1.3 ? '#f2c14b' : '#5f8f8a', 0.6);
    c.strokeStyle = 'rgba(40,30,25,.6)'; c.lineWidth = 0.005; c.beginPath(); c.moveTo(tx + 0.1, ty - 0.02); c.quadraticCurveTo(tx + 0.2, ty - 0.12, tx + 0.3, ty - 0.18); c.stroke();
    for (let k = 0; k < 5; k++) { c.fillStyle = flags[k]; const fx = tx + 0.12 + k * 0.04, fy = ty - 0.06 - k * 0.025; c.fillRect(fx, fy, 0.025, 0.03); }
  }
  badge(c, 1.8, 0.12, 3);
}

function paintBengaluru(c: Ctx, px: number, night: boolean) {
  // 1.3 x 1.1: a huge rain tree over a short row of Church Street shopfronts
  const base = 1.08;
  const shops: [string, number][] = [['#c9785a', 0.3], ['#e8dfc9', 0.34], ['#5f8f8a', 0.28], ['#d9b65c', 0.3]];
  let x = 0.06;
  shops.forEach(([col, w], i) => {
    const h = 0.36 + (i % 2) * 0.06;
    cut(c, px, () => c.rect(x, base - h, w, h), col, 1);
    cut(c, px, () => { c.moveTo(x - 0.01, base - h * 0.62); c.lineTo(x + w + 0.01, base - h * 0.62); c.lineTo(x + w - 0.02, base - h * 0.52); c.lineTo(x + 0.02, base - h * 0.52); }, i % 2 ? '#b23a2e' : '#33416b', 0.5);
    c.fillStyle = night ? '#ffd98a' : 'rgba(40,30,25,.55)'; c.fillRect(x + 0.05, base - h * 0.45, w - 0.1, h * 0.3);
    x += w + 0.02;
  });
  const r = rng(501);
  c.strokeStyle = '#5a4a3a'; c.lineWidth = 0.05; c.lineCap = 'round';
  c.beginPath(); c.moveTo(1.05, base); c.lineTo(1.0, base - 0.45); c.lineTo(0.75, base - 0.65); c.moveTo(1.0, base - 0.45); c.lineTo(1.12, base - 0.7); c.stroke();
  for (let i = 0; i < 45; i++) {
    const a = r() * Math.PI, d = r();
    cut(c, px, () => c.ellipse(0.85 + Math.cos(a) * 0.45 * d, 0.42 - Math.sin(a) * 0.3 * d, 0.13, 0.08, r() * 3, 0, 7), r() < 0.5 ? '#4f6b3a' : '#61834a', 0.7);
  }
  badge(c, 1.22, 0.1, 2);
}

function paintCloud(c: Ctx, px: number) {
  cut(c, px, () => { c.ellipse(0.6, 0.32, 0.55, 0.17, 0, 0, 7); c.ellipse(0.4, 0.22, 0.25, 0.17, 0, 0, 7); c.ellipse(0.78, 0.2, 0.22, 0.15, 0, 0, 7); }, '#fbf8f1', 1.2);
}

function paintBike(c: Ctx, px: number) {
  // 0.34 x 0.24: a motorbike with its rider, side on
  c.fillStyle = '#1e1c1b';
  for (const x of [0.07, 0.27]) { c.beginPath(); c.arc(x, 0.19, 0.045, 0, 7); c.fill(); }
  cut(c, px, () => poly(c, [[0.08, 0.17], [0.15, 0.12], [0.25, 0.12], [0.29, 0.16]]), '#b23a2e', 0.4);
  cut(c, px, () => c.rect(0.14, 0.04, 0.06, 0.09), C.indigo, 0.4);
  cut(c, px, () => c.arc(0.17, 0.03, 0.03, 0, 7), '#33302d', 0.3);
}

// ---------- assemble ----------

export interface MapScene {
  scene: SpreadScene;
  setLight(name: LightName): void;
  tick(dt: number): boolean;
}

export function buildMap(book: Book, spread: number, light: LightName): MapScene {
  const s = new SpreadScene(book, spread);
  let cur = light;
  const night = () => cur === 'night';
  const info = (id: string) => { const p = PLACES.find((q) => q.id === id)!; return { title: p.title, sub: p.sub, spread: p.spread }; };

  const [ix, iz] = at(75.86, 22.72);
  const raj = makeSheet({ w: 1.2, h: 1.05, draw: (c, px) => paintRajwada(c, px, night()), back: '#c9b48f', res: 260, glow: true });
  s.add({ obj: raj.group, x: ix + 0.05, z: iz - 0.02, depth: 0.5, side: 'L', info: info('indore') });

  const jahaz = makeSheet({ w: 1.3, h: 0.62, draw: paintJahaz, back: '#c9b48f', res: 260 });
  s.add({ obj: jahaz.group, x: MANDU_AT[0], z: MANDU_AT[1], depth: 0.4, side: 'L', info: info('mandu') });

  const [hx, hz] = at(77.3, 32.0);
  const peaks = makeSheet({ w: 1.9, h: 1.3, draw: paintPeaks, back: '#7d8c99', res: 220 });
  s.add({ obj: peaks.group, x: hx, z: hz + 0.25, depth: 0.9, side: 'L', info: info('hills') });

  const [bx, bz] = at(77.59, 12.97);
  const blr = makeSheet({ w: 1.3, h: 1.1, draw: (c, px) => paintBengaluru(c, px, night()), back: '#5a6b45', res: 240, glow: true });
  s.add({ obj: blr.group, x: bx, z: bz + 0.05, depth: 0.2, side: 'L', info: info('blr') });

  // clouds float flat above the map, their shadows sliding over it
  const clouds = [[-2.8, -1.4, 0.07], [1.4, 0.6, 0.05], [-0.6, 2.4, 0.06]].map(([x, z, v]) => {
    const cl = makeSheet({ w: 1.2, h: 0.5, draw: paintCloud, back: '#f4efe4', res: 100 });
    cl.group.rotation.x = -Math.PI / 2;
    cl.group.position.set(x, 2.3, z);
    cl.group.visible = false;
    s.frames.M.add(cl.group);
    return { g: cl.group, v };
  });

  // a motorbike rides the trail north from Indore and back, now and then
  const bike = makeSheet({ w: 0.34, h: 0.24, draw: paintBike, back: '#33302d', res: 400 });
  bike.group.visible = false;
  s.frames.L.add(bike.group);
  const [ex, ez] = at(77.3, 32.0);
  const curve = new THREE.QuadraticBezierCurve(new THREE.Vector2(ix, iz), new THREE.Vector2((ix + ex) / 2 - 0.5, (iz + ez) / 2), new THREE.Vector2(ex, ez));
  let bt = 0;
  const pos = new THREE.Vector2(), tan = new THREE.Vector2();

  const glow = () => { raj.setGlow(night() ? 0.45 : 0); blr.setGlow(night() ? 0.35 : 0); };
  glow();

  return {
    scene: s,
    setLight(name) { cur = name; raj.repaint(); blr.repaint(); glow(); },
    tick(dt) {
      const live = s.open > 0.97;
      for (const k of clouds) k.g.visible = live;
      bike.group.visible = live;
      if (!live) return false;
      for (const k of clouds) { k.g.position.x += k.v * dt; if (k.g.position.x > 5.6) k.g.position.x = -5.6; }
      bt = (bt + dt / 22) % 2;
      const u = bt < 1 ? bt : 2 - bt;
      curve.getPoint(u, pos); curve.getTangent(u, tan);
      if (bt >= 1) tan.negate();
      bike.group.position.set(pos.x, 0.005, pos.y);
      bike.group.rotation.y = Math.atan2(-tan.y, tan.x);
      return true;
    },
  };
}
export { at as project };
