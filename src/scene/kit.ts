/**
 * The prop kit: small reusable drawings every scene builds from.
 * Each prop returns one group whose origin is where it touches the ground
 * (bottom centre), sized for a 400 × 300 scene at s = 1.
 * Colours are palette keys; KIT_MIDDAY supplies defaults a scene can override.
 */
import type { Prim } from "./paint";
import { range, type Rng } from "./rng";

export const KIT_MIDDAY: Record<string, string> = {
  ink: "#5b3420",
  metal: "#6b5848",
  tyre: "#2a201a",
  chrome: "#cfc8bc",
  seat: "#3b2a20",
  bike: "#3d4a5c",
  scooter: "#7fb3a8",
  autoTop: "#2b3a2f",
  autoBody: "#f2c230",
  autoLow: "#2f6b4a",
  glass: "#cfe0e4",
  cupWhite: "#f6eedc",
  coffee: "#5b3420",
  chai: "#c98a4b",
  steam: "#ffffff",
  trunk: "#6b4a32",
  leaf: "#6f8f5a",
  leafDark: "#4f6b40",
  pine: "#3f5a44",
  pineDark: "#2e4434",
  flagBlue: "#3d6fb0",
  flagWhite: "#f4efe4",
  flagRed: "#c4452e",
  flagGreen: "#3f8a5a",
  flagYellow: "#f2c230",
  rope: "#6b5848",
  tent: "#d9893f",
  tentDark: "#a8602e",
  post: "#3b2a20",
  lampLight: "#fff1c9",
  lampGlow: "#f6eedc",
  laptop: "#4a3a30",
  laptopBase: "#6b5848",
  screen: "#2c2a33",
  code1: "#d9893f",
  code2: "#9cc3a0",
  sticker1: "#d9893f",
  sticker2: "#9cc3a0",
  sticker3: "#f6eedc",
  deskLamp: "#3b2a20",
  deskShade: "#d9893f",
  pot: "#b0603a",
  // Lakshya
  skin: "#b07a55",
  hair: "#1f1712",
  shirt: "#d9893f",
  shirtDark: "#b06a2c",
  pants: "#3b4252",
  pantsDark: "#2b3140",
  shoe: "#2a201a",
  shadow: "#2a1a10",
};

/** Keys that are light sources in kit props. */
export const KIT_LIT = ["lampLight", "lampGlow", "code1", "code2"] as const;

const g = (x: number, y: number, s: number, items: Prim[], flip = false): Prim => ({ t: "group", x, y, s, flip, items });

export function coffeeCup(x: number, y: number, s = 1, steam = 0): Prim {
  const w = 0.8 * Math.sin(steam * Math.PI * 2);
  return g(x, y, s, [
    { t: "ellipse", x: 0, y: -1, rx: 13, ry: 3, fill: "cupWhite", shade: { dir: "down", depth: 0.4 } },
    { t: "rect", x: -9, y: -20, w: 18, h: 19, r: 3, fill: "cupWhite", shade: { dir: "right", depth: 0.45 } },
    { t: "line", pts: [9, -16, 15, -15, 15, -8, 9, -6], stroke: "cupWhite", w: 2.5 },
    { t: "ellipse", x: 0, y: -19, rx: 7.5, ry: 2, fill: "coffee", paper: false },
    { t: "line", pts: [-3, -25, -1 + w, -30, -4, -36 + w], stroke: "steam", w: 1.3, alpha: 0.75 },
    { t: "line", pts: [3, -25, 5 - w, -31, 2, -37 - w], stroke: "steam", w: 1.3, alpha: 0.75 },
  ]);
}

export function chaiGlass(x: number, y: number, s = 1): Prim {
  return g(x, y, s, [
    { t: "poly", pts: [-6, -16, 6, -16, 4.5, 0, -4.5, 0], fill: "glass", alpha: 0.85 },
    { t: "poly", pts: [-5.4, -11, 5.4, -11, 4.5, 0, -4.5, 0], fill: "chai", paper: false, shade: { dir: "down", depth: 0.4 } },
    { t: "line", pts: [-3, -14, -2.4, -2], stroke: "steam", w: 0.9, alpha: 0.6 },
  ]);
}

export function laptop(x: number, y: number, s = 1, blink = 0): Prim {
  return g(x, y, s, [
    { t: "poly", pts: [-52, 0, 52, 0, 44, -6, -44, -6], fill: "laptopBase" },
    { t: "rect", x: -40, y: -68, w: 80, h: 62, r: 3, fill: "laptop", shade: { dir: "edge", depth: 0.25 } },
    { t: "rect", x: -35, y: -63, w: 70, h: 52, r: 1, fill: "screen", paper: false },
    { t: "rect", x: -29, y: -56, w: 34, h: 3, fill: "code1", paper: false },
    { t: "rect", x: -23, y: -49, w: 42, h: 3, fill: "code2", paper: false },
    { t: "rect", x: -23, y: -42, w: 26, h: 3, fill: "code1", paper: false },
    { t: "rect", x: -29, y: -35, w: 30, h: 3, fill: "code2", paper: false },
    { t: "rect", x: 3, y: -35, w: 2.5, h: 4, fill: "code1", paper: false, alpha: blink > 0.5 ? 1 : 0 },
  ]);
}

/** The lid seen from behind, covered in stickers: the tech stack. */
export function laptopLid(x: number, y: number, s = 1): Prim {
  return g(x, y, s, [
    { t: "rect", x: -40, y: -62, w: 80, h: 56, r: 4, fill: "laptop", shade: { dir: "down", depth: 0.3 } },
    { t: "rect", x: -30, y: -52, w: 22, h: 12, r: 3, fill: "sticker1" },
    { t: "ellipse", x: 14, y: -44, rx: 9, ry: 9, fill: "sticker2" },
    { t: "rect", x: -12, y: -30, w: 26, h: 10, r: 5, fill: "sticker3" },
    { t: "poly", pts: [24, -26, 32, -20, 24, -14, 16, -20], fill: "sticker1" },
  ]);
}

export function deskLamp(x: number, y: number, s = 1, on = true): Prim {
  return g(x, y, s, [
    ...(on ? ([{ t: "glow", x: 22, y: -30, rx: 60, ry: 44, fill: "lampGlow", bands: 4, alpha: 0.55 }, { t: "glow", x: 14, y: 0, rx: 56, ry: 7, fill: "lampGlow", bands: 3, alpha: 0.6 }] as Prim[]) : []),
    { t: "rect", x: -15, y: -6, w: 30, h: 6, r: 2, fill: "deskLamp" },
    { t: "line", pts: [0, -6, -8, -50, 18, -66], stroke: "deskLamp", w: 3 },
    { t: "poly", pts: [10, -74, 36, -64, 26, -50, 4, -60], fill: "deskShade", shade: { dir: "left", depth: 0.5 } },
    { t: "ellipse", x: 22, y: -53, rx: 5, ry: 3, fill: "lampLight", paper: false },
  ]);
}

export function pottedPlant(x: number, y: number, s = 1): Prim {
  return g(x, y, s, [
    { t: "rect", x: -8, y: -18, w: 16, h: 18, r: 2, fill: "pot", shade: { dir: "right", depth: 0.4 } },
    { t: "blob", clumps: [[-6, -26, 7], [2, -32, 8], [8, -24, 6], [-1, -22, 6]], fill: "leaf", shade: { dir: "down", depth: 0.5, color: "leafDark" } },
  ]);
}

export function motorcycle(x: number, y: number, s = 1, flip = false): Prim {
  return g(
    x,
    y,
    s,
    [
      { t: "ellipse", x: -30, y: -12, rx: 12, ry: 12, fill: "tyre" },
      { t: "ellipse", x: -30, y: -12, rx: 5, ry: 5, fill: "chrome", paper: false },
      { t: "ellipse", x: 30, y: -12, rx: 12, ry: 12, fill: "tyre" },
      { t: "ellipse", x: 30, y: -12, rx: 5, ry: 5, fill: "chrome", paper: false },
      { t: "line", pts: [-30, -12, -6, -14, 10, -26], stroke: "metal", w: 3 },
      { t: "line", pts: [30, -12, 22, -36], stroke: "chrome", w: 2.5 },
      { t: "line", pts: [-12, -16, -42, -16], stroke: "chrome", w: 3 },
      { t: "poly", pts: [-6, -30, 20, -36, 24, -26, -2, -20], fill: "bike", shade: { dir: "down", depth: 0.45 } },
      { t: "rect", x: -26, y: -32, w: 22, h: 6, r: 3, fill: "seat" },
      { t: "line", pts: [16, -42, 26, -40], stroke: "metal", w: 2.5 },
      { t: "ellipse", x: 26, y: -32, rx: 3.5, ry: 3.5, fill: "lampLight", paper: false },
    ],
    flip,
  );
}

export function scooter(x: number, y: number, s = 1, flip = false): Prim {
  return g(
    x,
    y,
    s,
    [
      { t: "ellipse", x: -24, y: -9, rx: 9, ry: 9, fill: "tyre" },
      { t: "ellipse", x: 24, y: -9, rx: 9, ry: 9, fill: "tyre" },
      { t: "poly", pts: [-34, -14, -10, -14, 4, -12, 16, -40, 22, -40, 30, -12, 12, -10, -36, -6], fill: "scooter", shade: { dir: "down", depth: 0.4 } },
      { t: "rect", x: -30, y: -24, w: 20, h: 6, r: 3, fill: "seat" },
      { t: "line", pts: [16, -40, 12, -50, 22, -50], stroke: "metal", w: 2.5 },
    ],
    flip,
  );
}

export function autoRickshaw(x: number, y: number, s = 1, flip = false): Prim {
  return g(
    x,
    y,
    s,
    [
      { t: "ellipse", x: -26, y: -9, rx: 9, ry: 9, fill: "tyre" },
      { t: "ellipse", x: 30, y: -9, rx: 8, ry: 8, fill: "tyre" },
      { t: "poly", pts: [-44, -12, 40, -12, 44, -30, 30, -52, -40, -52], fill: "autoBody", shade: { dir: "down", depth: 0.35 } },
      { t: "poly", pts: [-44, -12, 40, -12, 42, -22, -44, -22], fill: "autoLow", paper: false },
      { t: "poly", pts: [-46, -52, 34, -52, 30, -62, -42, -62], fill: "autoTop" },
      { t: "poly", pts: [10, -50, 28, -50, 38, -30, 12, -30], fill: "glass", alpha: 0.7, paper: false },
      { t: "rect", x: -30, y: -48, w: 30, h: 18, r: 2, fill: "autoTop", alpha: 0.85, paper: false },
    ],
    flip,
  );
}

export function neemTree(x: number, y: number, r: Rng, s = 1): Prim {
  const clumps: [number, number, number][] = [];
  for (let i = 0; i < 11; i++) clumps.push([range(r, -30, 30), range(r, -96, -60), range(r, 12, 20)]);
  return g(x, y, s, [
    { t: "poly", pts: [-5, 0, 5, 0, 3, -50, 12, -70, 8, -72, 0, -56, -7, -74, -10, -70, -3, -50], fill: "trunk" },
    { t: "blob", clumps, fill: "leaf", shade: { dir: "down", depth: 0.6, color: "leafDark" } },
  ]);
}

export function pineTree(x: number, y: number, s = 1): Prim {
  return g(x, y, s, [
    { t: "rect", x: -3, y: -12, w: 6, h: 12, fill: "trunk" },
    { t: "poly", pts: [-22, -12, 22, -12, 0, -44], fill: "pine", shade: { dir: "right", depth: 0.5, color: "pineDark" } },
    { t: "poly", pts: [-18, -32, 18, -32, 0, -62], fill: "pine", shade: { dir: "right", depth: 0.5, color: "pineDark" } },
    { t: "poly", pts: [-13, -50, 13, -50, 0, -78], fill: "pine", shade: { dir: "right", depth: 0.5, color: "pineDark" } },
  ]);
}

/** A string of prayer flags sagging between two points. `wave` moves them gently. */
export function prayerFlags(x0: number, y0: number, x1: number, y1: number, wave = 0): Prim {
  const colors = ["flagBlue", "flagWhite", "flagRed", "flagGreen", "flagYellow"];
  const n = Math.max(5, Math.round(Math.abs(x1 - x0) / 9));
  const items: Prim[] = [];
  const pts: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 10);
  }
  items.push({ t: "line", pts, stroke: "rope", w: 0.8 });
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const fx = x0 + (x1 - x0) * t;
    const fy = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 10;
    const sway = Math.sin(wave * Math.PI * 2 + i * 0.9) * 1.6;
    items.push({ t: "poly", pts: [fx - 3, fy, fx + 3, fy, fx + 3 + sway, fy + 8, fx - 3 + sway, fy + 8], fill: colors[i % 5] });
  }
  return { t: "group", items };
}

export function tent(x: number, y: number, s = 1): Prim {
  return g(x, y, s, [
    { t: "poly", pts: [-30, 0, 30, 0, 0, -36], fill: "tent", shade: { dir: "right", depth: 0.45, color: "tentDark" } },
    { t: "poly", pts: [-7, 0, 7, 0, 0, -20], fill: "tentDark", paper: false },
    { t: "line", pts: [0, -36, 0, -40], stroke: "rope", w: 1.2 },
  ]);
}

export function streetLamp(x: number, y: number, s = 1, on = false): Prim {
  return g(x, y, s, [
    ...(on ? ([{ t: "glow", x: 8, y: -66, rx: 34, ry: 30, fill: "lampGlow", bands: 4, alpha: 0.6 }] as Prim[]) : []),
    { t: "rect", x: -2, y: -70, w: 4, h: 70, fill: "post" },
    { t: "line", pts: [0, -70, 10, -72], stroke: "post", w: 3 },
    { t: "poly", pts: [4, -70, 16, -70, 13, -64, 7, -64], fill: "post" },
    { t: "ellipse", x: 10, y: -63, rx: 3, ry: 1.6, fill: "lampLight", paper: false },
  ]);
}
