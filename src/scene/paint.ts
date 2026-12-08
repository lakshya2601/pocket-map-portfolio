/**
 * The cut-paper painter. Scenes are lists of primitives in a 400 × 300 grid;
 * colours are palette keys, never hex values, so one drawing serves four lights.
 *
 * The style, in four moves:
 *  1. Cut paper: every filled shape is a paper piece with a tiny shadow under it.
 *  2. Stipple: shading is dots whose density follows a direction, not a gradient.
 *  3. Banded glow: light is a few flat stacked bands, not a smooth blur.
 *  4. Never quite equal: everything irregular comes from one seeded RNG.
 */
import type { Palette } from "./palette";
import { mix } from "./palette";
import { range, type Rng } from "./rng";

export type ShadeDir = "down" | "up" | "left" | "right" | "center" | "edge";

export interface Shade {
  dir: ShadeDir;
  /** 0–1: how many dots */
  depth: number;
  /** palette key for the dots; defaults to a darker version of the fill */
  color?: string;
}

interface Base {
  /** palette key */
  fill: string;
  shade?: Shade;
  alpha?: number;
  /** false = no cut-paper shadow (for flat marks painted onto paper) */
  paper?: boolean;
}

export type Prim =
  | (Base & { t: "rect"; x: number; y: number; w: number; h: number; r?: number })
  | (Base & { t: "poly"; pts: number[] })
  | (Base & { t: "ellipse"; x: number; y: number; rx: number; ry: number })
  | (Base & { t: "blob"; clumps: [number, number, number][] })
  | { t: "line"; pts: number[]; stroke: string; w: number; alpha?: number; dash?: number[] }
  | { t: "text"; text: string; x: number; y: number; size: number; fill: string; font?: "sans" | "hand"; weight?: number; align?: CanvasTextAlign; alpha?: number }
  | { t: "glow"; x: number; y: number; rx: number; ry: number; fill: string; bands?: number; alpha?: number }
  | { t: "group"; items: Prim[]; x?: number; y?: number; s?: number; flip?: boolean };

const FONTS = { sans: "'Plus Jakarta Sans Variable', system-ui, sans-serif", hand: "Caveat, cursive" };
const SHADOW = "rgba(40,24,14,0.24)";
const INK = "#2a1a10";

function shapePath(p: Prim): Path2D | null {
  const path = new Path2D();
  switch (p.t) {
    case "rect":
      if (p.r) path.roundRect(p.x, p.y, p.w, p.h, p.r);
      else path.rect(p.x, p.y, p.w, p.h);
      return path;
    case "poly":
      for (let i = 0; i < p.pts.length; i += 2) {
        if (i === 0) path.moveTo(p.pts[i], p.pts[i + 1]);
        else path.lineTo(p.pts[i], p.pts[i + 1]);
      }
      path.closePath();
      return path;
    case "ellipse":
      path.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      return path;
    case "blob":
      for (const [x, y, r] of p.clumps) {
        path.moveTo(x + r, y);
        path.arc(x, y, r, 0, Math.PI * 2);
      }
      return path;
    default:
      return null;
  }
}

function bounds(p: Prim): [number, number, number, number] {
  switch (p.t) {
    case "rect":
      return [p.x, p.y, p.w, p.h];
    case "ellipse":
      return [p.x - p.rx, p.y - p.ry, p.rx * 2, p.ry * 2];
    case "poly": {
      const xs = p.pts.filter((_, i) => i % 2 === 0);
      const ys = p.pts.filter((_, i) => i % 2 === 1);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    }
    case "blob": {
      const x0 = Math.min(...p.clumps.map(([x, , r]) => x - r));
      const y0 = Math.min(...p.clumps.map(([, y, r]) => y - r));
      const x1 = Math.max(...p.clumps.map(([x, , r]) => x + r));
      const y1 = Math.max(...p.clumps.map(([, y, r]) => y + r));
      return [x0, y0, x1 - x0, y1 - y0];
    }
    default:
      return [0, 0, 0, 0];
  }
}

/** How strongly a point (u, v in 0–1 across the shape's box) is shaded. */
function weight(dir: ShadeDir, u: number, v: number): number {
  switch (dir) {
    case "down":
      return v;
    case "up":
      return 1 - v;
    case "right":
      return u;
    case "left":
      return 1 - u;
    case "center":
      return 1 - Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2);
    case "edge":
      return Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2);
  }
}

function stipple(ctx: CanvasRenderingContext2D, path: Path2D, box: [number, number, number, number], shade: Shade, color: string, r: Rng) {
  const [x, y, w, h] = box;
  const count = Math.round(w * h * 0.55 * shade.depth);
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const u = r();
    const v = r();
    if (r() > Math.pow(weight(shade.dir, u, v), 1.6)) continue;
    const d = range(r, 0.3, 0.62);
    ctx.fillRect(x + u * w, y + v * h, d, d);
  }
  ctx.restore();
}

export interface PaintOptions {
  palette: Palette;
  rng: Rng;
}

function color(pal: Palette, key: string): string {
  return pal[key] ?? key;
}

export function paint(ctx: CanvasRenderingContext2D, prims: readonly Prim[], o: PaintOptions) {
  for (const p of prims) paintOne(ctx, p, o);
}

function paintOne(ctx: CanvasRenderingContext2D, p: Prim, o: PaintOptions) {
  const { palette: pal, rng: r } = o;
  ctx.save();
  switch (p.t) {
    case "group": {
      ctx.translate(p.x ?? 0, p.y ?? 0);
      if (p.flip) ctx.scale(-1, 1);
      if (p.s) ctx.scale(p.s, p.s);
      paint(ctx, p.items, o);
      break;
    }
    case "line": {
      ctx.globalAlpha = p.alpha ?? 1;
      ctx.strokeStyle = color(pal, p.stroke);
      ctx.lineWidth = p.w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (p.dash) ctx.setLineDash(p.dash);
      ctx.beginPath();
      for (let i = 0; i < p.pts.length; i += 2) {
        if (i === 0) ctx.moveTo(p.pts[i], p.pts[i + 1]);
        else ctx.lineTo(p.pts[i], p.pts[i + 1]);
      }
      ctx.stroke();
      break;
    }
    case "text": {
      ctx.globalAlpha = p.alpha ?? 1;
      ctx.fillStyle = color(pal, p.fill);
      ctx.textAlign = p.align ?? "left";
      ctx.font = `${p.weight ?? (p.font === "hand" ? 700 : 600)} ${p.size}px ${FONTS[p.font ?? "sans"]}`;
      ctx.fillText(p.text, p.x, p.y);
      break;
    }
    case "glow": {
      // Banded, posterised light: a few flat ellipses, each a step fainter.
      const bands = p.bands ?? 4;
      ctx.fillStyle = color(pal, p.fill);
      for (let i = bands; i >= 1; i--) {
        ctx.globalAlpha = (p.alpha ?? 0.5) / bands;
        const k = i / bands;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx * k, p.ry * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default: {
      const path = shapePath(p)!;
      ctx.globalAlpha = p.alpha ?? 1;
      if (p.paper !== false) {
        ctx.save();
        ctx.translate(0.7, 1.0);
        ctx.fillStyle = SHADOW;
        ctx.fill(path);
        ctx.restore();
      }
      const fill = color(pal, p.fill);
      ctx.fillStyle = fill;
      ctx.fill(path);
      if (p.shade) {
        const dot = p.shade.color ? color(pal, p.shade.color) : mix(fill.startsWith("#") ? fill : "#888888", INK, 0.38);
        stipple(ctx, path, bounds(p), p.shade, dot, r);
      }
    }
  }
  ctx.restore();
}

/** Fine paper grain over a finished layer. */
export function grain(ctx: CanvasRenderingContext2D, w: number, h: number, r: Rng, amount = 0.06) {
  ctx.save();
  for (let i = 0; i < (w * h) / 9; i++) {
    const a = r() * amount;
    ctx.fillStyle = r() > 0.5 ? `rgba(60,35,20,${a})` : `rgba(255,250,240,${a})`;
    ctx.fillRect(r() * w, r() * h, 0.5, 0.5);
  }
  ctx.restore();
}

/** A torn-paper outline just inside the given box, for vignettes and stamps. */
export function tornPath(w: number, h: number, inset: number, r: Rng): Path2D {
  const path = new Path2D();
  const step = 5;
  const j = () => range(r, -1.6, 1.6);
  const pts: [number, number][] = [];
  for (let x = inset; x <= w - inset; x += step) pts.push([x, inset + j()]);
  for (let y = inset; y <= h - inset; y += step) pts.push([w - inset + j(), y]);
  for (let x = w - inset; x >= inset; x -= step) pts.push([x, h - inset + j()]);
  for (let y = h - inset; y >= inset; y -= step) pts.push([inset + j(), y]);
  pts.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
  path.closePath();
  return path;
}
