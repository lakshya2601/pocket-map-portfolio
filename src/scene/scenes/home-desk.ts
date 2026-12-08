import type { Prim } from "../paint";
import type { Scene } from "../render";

// First test scene for the painter: the home desk in Indore.
// Phase 3b replaces the hand-placed props here with the shared prop kit
// and adds the walking figure.

const win: Prim[] = [
  { t: "rect", x: 236, y: 40, w: 128, h: 112, fill: "frame", r: 2 },
  { t: "rect", x: 244, y: 48, w: 112, h: 96, fill: "sky", paper: false, shade: { dir: "down", depth: 0.5, color: "skyLow" } },
  { t: "blob", clumps: [[280, 82, 9], [292, 78, 12], [306, 83, 8]], fill: "cloud", paper: false },
  { t: "ellipse", x: 330, y: 66, rx: 9, ry: 9, fill: "sun", paper: false },
  { t: "rect", x: 298, y: 48, w: 4, h: 96, fill: "frame", paper: false },
  { t: "rect", x: 244, y: 94, w: 112, h: 4, fill: "frame", paper: false },
  { t: "rect", x: 230, y: 150, w: 140, h: 8, fill: "sill", r: 1 },
];

const back: Prim[] = [
  { t: "rect", x: 0, y: 0, w: 400, h: 214, fill: "wall", paper: false, shade: { dir: "down", depth: 0.35 } },
  { t: "rect", x: 0, y: 206, w: 400, h: 94, fill: "floor", paper: false, shade: { dir: "down", depth: 0.4 } },
  ...win,
  // A small shelf with books
  { t: "rect", x: 40, y: 78, w: 110, h: 6, fill: "deskEdge" },
  { t: "rect", x: 52, y: 52, w: 10, h: 26, fill: "book1" },
  { t: "rect", x: 63, y: 56, w: 9, h: 22, fill: "book2" },
  { t: "rect", x: 73, y: 50, w: 12, h: 28, fill: "book3" },
  { t: "poly", pts: [88, 78, 96, 56, 104, 58, 96, 78], fill: "book1" },
  { t: "text", text: "ship it", x: 120, y: 72, size: 13, font: "hand", fill: "ink", alpha: 0.75 },
];

const mid: Prim[] = [
  // Desk
  { t: "rect", x: 60, y: 186, w: 290, h: 12, fill: "desk", r: 2, shade: { dir: "down", depth: 0.5 } },
  { t: "rect", x: 74, y: 198, w: 10, h: 82, fill: "deskEdge" },
  { t: "rect", x: 326, y: 198, w: 10, h: 82, fill: "deskEdge" },
  // Lamp and its glow
  { t: "glow", x: 128, y: 150, rx: 62, ry: 46, fill: "lampGlow", bands: 4, alpha: 0.55 },
  { t: "glow", x: 120, y: 186, rx: 58, ry: 7, fill: "lampGlow", bands: 3, alpha: 0.6 },
  { t: "rect", x: 92, y: 180, w: 30, h: 6, fill: "lamp", r: 2 },
  { t: "line", pts: [106, 180, 98, 136, 124, 120], stroke: "lamp", w: 3 },
  { t: "poly", pts: [116, 112, 142, 122, 132, 136, 110, 126], fill: "lampShade", shade: { dir: "left", depth: 0.5 } },
  { t: "ellipse", x: 128, y: 133, rx: 5, ry: 3, fill: "bulb", paper: false },
  // Laptop
  { t: "poly", pts: [176, 186, 278, 186, 270, 180, 184, 180], fill: "laptopBase" },
  { t: "rect", x: 188, y: 120, w: 78, h: 60, fill: "laptop", r: 3 },
  { t: "rect", x: 193, y: 125, w: 68, h: 50, fill: "screen", r: 1, paper: false },
  { t: "rect", x: 199, y: 132, w: 34, h: 3, fill: "code1", paper: false },
  { t: "rect", x: 205, y: 139, w: 42, h: 3, fill: "code2", paper: false },
  { t: "rect", x: 205, y: 146, w: 26, h: 3, fill: "code1", paper: false },
  { t: "rect", x: 199, y: 153, w: 30, h: 3, fill: "code2", paper: false },
  // Mug with steam
  { t: "rect", x: 296, y: 166, w: 18, h: 20, fill: "mug", r: 3, shade: { dir: "right", depth: 0.45 } },
  { t: "line", pts: [314, 171, 320, 173, 320, 180, 314, 182], stroke: "mug", w: 2.5 },
  { t: "ellipse", x: 305, y: 167, rx: 8, ry: 2, fill: "coffee", paper: false },
  { t: "line", pts: [301, 160, 304, 154, 300, 148], stroke: "steam", w: 1.4, alpha: 0.8 },
  { t: "line", pts: [308, 160, 311, 153, 307, 146], stroke: "steam", w: 1.4, alpha: 0.8 },
  // Plant
  { t: "rect", x: 324, y: 168, w: 16, h: 18, fill: "pot", r: 2 },
  { t: "blob", clumps: [[326, 160, 7], [334, 154, 8], [340, 162, 6], [331, 164, 6]], fill: "leaf", shade: { dir: "down", depth: 0.5 } },
];

const front: Prim[] = [
  // Chair back
  { t: "rect", x: 190, y: 214, w: 70, h: 56, fill: "chair", r: 10, shade: { dir: "down", depth: 0.55 } },
  { t: "rect", x: 220, y: 270, w: 10, h: 30, fill: "chairLeg" },
];

export const homeDesk: Scene = {
  id: "home-desk",
  palette: {
    midday: {
      paper: "#efe4cc",
      wall: "#eadcc0",
      floor: "#c9a27a",
      frame: "#8a4b2a",
      sill: "#9a5a35",
      sky: "#b9d6e6",
      skyLow: "#e6eef0",
      cloud: "#fbf6ec",
      sun: "#f6d27a",
      desk: "#a8673c",
      deskEdge: "#7a4526",
      book1: "#d9893f",
      book2: "#5b3420",
      book3: "#8aa37a",
      lamp: "#3b2a20",
      lampShade: "#d9893f",
      bulb: "#fff1c9",
      lampGlow: "#eadcc0",
      laptop: "#4a3a30",
      laptopBase: "#6b5848",
      screen: "#2c2a33",
      code1: "#d9893f",
      code2: "#9cc3a0",
      mug: "#f6eedc",
      coffee: "#5b3420",
      steam: "#ffffff",
      pot: "#b0603a",
      leaf: "#6f8f5a",
      chair: "#5b3420",
      chairLeg: "#3b2a20",
      ink: "#5b3420",
    },
    lit: ["bulb", "code1", "code2", "lampGlow"],
    tune: {
      morning: { sky: "#cfe0ea", skyLow: "#f4e6d4", sun: "#f8e2a8" },
      golden: { sky: "#f0b277", skyLow: "#f7d6a0", sun: "#ffcf86", lampGlow: "#f0c98c" },
      night: { sky: "#1b2240", skyLow: "#2a3152", cloud: "#3a4060", sun: "#e8e4d8", lampGlow: "#ffb347", screen: "#16151c", steam: "#c9c2b6", wall: "#3a3540", floor: "#2c2622" },
    },
  },
  layers: { back, mid, front },
};
