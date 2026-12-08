import * as THREE from "three";
import { INDIA_RINGS } from "@/data/india-outline";
import { INDIA_ASPECT, project } from "@/lib/geo";
import type { Region } from "@/data/places";

// Paper sheet layout, in texture pixels. The outline sits inside a margin.
export const TEX_W = 1800;
export const OUTLINE_W = 1400;
export const PAD = (TEX_W - OUTLINE_W) / 2;
export const TEX_H = Math.round(OUTLINE_W / INDIA_ASPECT + 2 * PAD);

const C = {
  paper: "#e9dcc0",
  land: "#d9c4a0",
  ink: "#5b3420",
  inkSoft: "rgba(91,52,32,0.14)",
  coffee: "#8a4b2a",
  cream: "#f6eedc",
  chai: "#d9893f",
};

/** Deterministic pseudo-random numbers, so the grain looks the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 7) {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 40; i++) {
    const a = r() * amount;
    ctx.fillStyle = r() > 0.5 ? `rgba(60,35,20,${a})` : `rgba(255,250,240,${a})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Map pixel position (inside the full sheet texture) of a [lon, lat]. */
export function sheetPx(p: readonly [number, number]): [number, number] {
  const [x, y] = project(p, OUTLINE_W);
  return [x + PAD, y + PAD];
}

/** The whole unfolded map sheet. Panels each show a third of it. */
export function makeMapTexture() {
  const { c, ctx } = canvas(TEX_W, TEX_H);
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Faint survey grid
  ctx.strokeStyle = C.inkSoft;
  ctx.lineWidth = 2;
  for (let x = PAD / 2; x < TEX_W; x += 150) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TEX_H);
    ctx.stroke();
  }
  for (let y = PAD / 2; y < TEX_H; y += 150) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(TEX_W, y);
    ctx.stroke();
  }

  // India
  const path = new Path2D();
  for (const ring of INDIA_RINGS) {
    ring.forEach((pt, i) => {
      const [x, y] = sheetPx(pt);
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    path.closePath();
  }
  ctx.fillStyle = C.land;
  ctx.fill(path);
  ctx.lineJoin = "round";
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke(path);

  // Sea labels and a title block, hand-lettered
  ctx.fillStyle = "rgba(91,52,32,0.55)";
  ctx.font = "700 46px Caveat";
  ctx.fillText("Arabian Sea", PAD + 40, TEX_H * 0.62);
  ctx.fillText("Bay of Bengal", TEX_W * 0.62, TEX_H * 0.6);
  ctx.font = "600 26px 'Plus Jakarta Sans Variable'";
  ctx.fillText("INDIA · POCKET EDITION", PAD - 40, TEX_H - 70);

  // Compass rose
  const cx = TEX_W - PAD - 10;
  const cy = PAD + 30;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 46);
  ctx.lineTo(cx + 10, cy);
  ctx.lineTo(cx - 10, cy);
  ctx.closePath();
  ctx.fill();
  ctx.font = "700 30px Caveat";
  ctx.textAlign = "center";
  ctx.fillText("N", cx, cy - 56);
  ctx.textAlign = "left";

  // Fold creases: a soft valley shadow at each third
  for (const fx of [TEX_W / 3, (2 * TEX_W) / 3]) {
    const g = ctx.createLinearGradient(fx - 26, 0, fx + 26, 0);
    g.addColorStop(0, "rgba(60,35,20,0)");
    g.addColorStop(0.5, "rgba(60,35,20,0.16)");
    g.addColorStop(1, "rgba(60,35,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(fx - 26, 0, 52, TEX_H);
  }

  grain(ctx, TEX_W, TEX_H, 0.08);
  return toTexture(c);
}

/** One third of the sheet, for a single panel. */
export function panelTexture(full: THREE.Texture, index: 0 | 1 | 2) {
  const t = full.clone();
  t.repeat.set(1 / 3, 1);
  t.offset.set(index / 3, 0);
  t.needsUpdate = true;
  return t;
}

/** The front cover: the back of the left panel, seen while the map is folded. */
export function makeCoverTexture() {
  const w = TEX_W / 3;
  const { c, ctx } = canvas(w, TEX_H);
  ctx.fillStyle = C.coffee;
  ctx.fillRect(0, 0, w, TEX_H);
  ctx.strokeStyle = "rgba(246,238,220,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, TEX_H - 48);

  ctx.fillStyle = C.cream;
  ctx.textAlign = "center";
  ctx.font = "700 92px Caveat";
  ctx.fillText("Lakshya's", w / 2, 230);
  ctx.font = "600 52px 'Plus Jakarta Sans Variable'";
  ctx.fillText("POCKET MAP", w / 2, 320);
  ctx.font = "500 30px 'Plus Jakarta Sans Variable'";
  ctx.fillStyle = "rgba(246,238,220,0.8)";
  ctx.fillText("O F   I N D I A", w / 2, 372);

  // A coffee cup
  const cx = w / 2;
  const cy = TEX_H / 2 + 40;
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.moveTo(cx - 110, cy - 70);
  ctx.lineTo(cx + 110, cy - 70);
  ctx.lineTo(cx + 90, cy + 90);
  ctx.quadraticCurveTo(cx + 84, cy + 120, cx + 50, cy + 120);
  ctx.lineTo(cx - 50, cy + 120);
  ctx.quadraticCurveTo(cx - 84, cy + 120, cx - 90, cy + 90);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = C.cream;
  ctx.beginPath();
  ctx.arc(cx + 120, cy - 5, 42, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(246,238,220,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 150, 170, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(246,238,220,0.75)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  for (const dx of [-50, 0, 50]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 100);
    ctx.bezierCurveTo(cx + dx + 22, cy - 130, cx + dx - 22, cy - 160, cx + dx, cy - 190);
    ctx.stroke();
  }

  ctx.fillStyle = C.cream;
  ctx.font = "700 64px Caveat";
  ctx.fillText("Indore edition", w / 2, TEX_H - 230);
  ctx.font = "600 24px 'Plus Jakarta Sans Variable'";
  ctx.fillStyle = "rgba(246,238,220,0.75)";
  ctx.fillText("T A P   T O   U N F O L D", w / 2, TEX_H - 140);

  grain(ctx, w, TEX_H, 0.1, 11);
  return toTexture(c);
}

/** Plain kraft, for the back of the right panel. */
export function makeBackTexture() {
  const w = TEX_W / 3;
  const { c, ctx } = canvas(w, TEX_H);
  ctx.fillStyle = "#e2d3b4";
  ctx.fillRect(0, 0, w, TEX_H);
  grain(ctx, w, TEX_H, 0.08, 23);
  return toTexture(c);
}

export const PIN_W = 360;
export const PIN_H = 420;

/** A paper standee for one region: a card with a small drawing and a name. */
export function makePinTexture(region: Region) {
  const { c, ctx } = canvas(PIN_W, PIN_H);
  const r = 34;
  const cardH = PIN_H - 70;
  // Card
  ctx.fillStyle = C.cream;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(8, 8, PIN_W - 16, cardH - 8, r);
  ctx.fill();
  ctx.stroke();
  // Stick down to the map
  ctx.fillStyle = C.ink;
  ctx.fillRect(PIN_W / 2 - 5, cardH, 10, PIN_H - cardH);

  // Little drawing per region
  const cx = PIN_W / 2;
  const cy = 120;
  ctx.fillStyle = C.coffee;
  if (region.id === "home") {
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy);
    ctx.lineTo(cx, cy - 60);
    ctx.lineTo(cx + 70, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 52, cy, 104, 70);
    ctx.fillStyle = C.chai;
    ctx.fillRect(cx - 16, cy + 26, 32, 44);
  } else if (region.id === "himalayas") {
    ctx.beginPath();
    ctx.moveTo(cx - 100, cy + 60);
    ctx.lineTo(cx - 30, cy - 50);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.lineTo(cx + 45, cy - 30);
    ctx.lineTo(cx + 100, cy + 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy - 50);
    ctx.lineTo(cx - 48, cy - 22);
    ctx.lineTo(cx - 12, cy - 22);
    ctx.closePath();
    ctx.fill();
  } else {
    for (const [dx, h] of [
      [-70, 80],
      [-20, 120],
      [30, 95],
      [75, 60],
    ] as const) {
      ctx.fillRect(cx + dx - 22, cy + 60 - h, 44, h);
    }
    ctx.fillStyle = C.chai;
    ctx.fillRect(cx - 28, cy - 30, 16, 16);
  }

  ctx.fillStyle = C.ink;
  ctx.textAlign = "center";
  ctx.font = "700 72px Caveat";
  ctx.fillText(region.name, cx, 262);
  ctx.font = "600 22px 'Plus Jakarta Sans Variable'";
  ctx.fillStyle = "rgba(91,52,32,0.7)";
  ctx.fillText(region.state.toUpperCase(), cx, 304);

  return toTexture(c);
}
