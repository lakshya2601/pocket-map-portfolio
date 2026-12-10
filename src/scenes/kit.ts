import { rng } from '../engine/motion';

// The painting kit every scene shares. Shapes are cut paper: flat colour, a small shadow under each
// piece so the picture reads as layers, shading done with dots. Units are world units (sheets are pre-scaled).

export const C = {
  coffee: '#3b2418', ink: '#2a1a10', kraft: '#b88a58', cream: '#efe4cc', paper: '#f4ecdb',
  chai: '#c8742f', saffron: '#e09a3a', teal: '#5f8f8a', tealDark: '#3e6763', indigo: '#33416b',
  olive: '#6f7f4c', leaf: '#4f6b3a', leafDark: '#3a5229', terracotta: '#b5553a', sheesham: '#6b3f24',
  sheeshamDark: '#4f2c18', brass: '#c79a3f', wall: '#e6cfa6', steel: '#8a8f96',
};

export type Ctx = CanvasRenderingContext2D;

/** a piece of cut paper: fill the path, with a small soft shadow under it */
export function cut(c: Ctx, px: number, path: () => void, fill: string | CanvasGradient, lift = 1) {
  c.save();
  c.shadowColor = 'rgba(35,20,8,.32)';
  c.shadowBlur = px * 0.035 * lift;
  c.shadowOffsetY = px * 0.014 * lift;
  c.shadowOffsetX = px * 0.004 * lift;
  c.beginPath(); path(); c.fillStyle = fill; c.fill();
  c.restore();
}

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

export function poly(c: Ctx, pts: [number, number][]) {
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** shading made of dots; density follows a direction across the box */
export function dots(c: Ctx, x: number, y: number, w: number, h: number, col: string, dir: 'down' | 'up' | 'left' | 'right' | 'flat', n: number, seed: number, size = 0.012) {
  const r = rng(seed);
  c.save(); c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const u = r(), v = r();
    const d = dir === 'down' ? v : dir === 'up' ? 1 - v : dir === 'left' ? 1 - u : dir === 'right' ? u : 0.55;
    if (r() < d * d) { c.globalAlpha = 0.25 + r() * 0.45; c.fillRect(x + u * w, y + v * h, size * (1 + r()), size * (1 + r())); }
  }
  c.restore();
}

/** shading confined to whatever was just drawn (draw the shape first) */
export function shade(c: Ctx, path: () => void, x: number, y: number, w: number, h: number, col: string, dir: 'down' | 'up' | 'left' | 'right' | 'flat', n: number, seed: number) {
  c.save(); c.beginPath(); path(); c.clip(); dots(c, x, y, w, h, col, dir, n, seed); c.restore();
}

/** wood grain lines inside a box */
export function grain(c: Ctx, x: number, y: number, w: number, h: number, col: string, seed: number, vertical = false) {
  const r = rng(seed);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.strokeStyle = col; c.lineCap = 'round';
  const n = Math.max(3, Math.round((vertical ? w : h) / 0.05));
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.18 + r() * 0.25; c.lineWidth = 0.006 + r() * 0.01;
    c.beginPath();
    if (vertical) { const gx = x + r() * w; c.moveTo(gx, y); c.bezierCurveTo(gx + (r() - 0.5) * 0.06, y + h * 0.3, gx + (r() - 0.5) * 0.06, y + h * 0.7, gx, y + h); }
    else { const gy = y + r() * h; c.moveTo(x, gy); c.bezierCurveTo(x + w * 0.3, gy + (r() - 0.5) * 0.04, x + w * 0.7, gy + (r() - 0.5) * 0.04, x + w, gy); }
    c.stroke();
  }
  c.restore();
}

/** a pool of light: a few flat stacked bands, like a posterised glow */
export function glowPool(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, strength = 1) {
  c.save();
  [1, 0.7, 0.45].forEach((k, i) => {
    c.globalAlpha = (0.1 + i * 0.07) * strength; c.fillStyle = col;
    c.beginPath(); c.ellipse(x, y, rx * k, ry * k, 0, 0, Math.PI * 2); c.fill();
  });
  c.restore();
}

export function text(c: Ctx, s: string, x: number, y: number, size: number, col: string, font = 'DM Sans', weight = 500, align: CanvasTextAlign = 'left') {
  // draw at real pixel size: tiny fonts scaled up by the canvas transform render badly
  const m = c.getTransform();
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic';
  c.font = `${weight} ${size * m.a}px "${font}", sans-serif`;
  c.fillText(s, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
  c.restore();
}
