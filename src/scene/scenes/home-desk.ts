import { coffeeCup, deskLamp, KIT_LIT, KIT_MIDDAY, laptopLid, pottedPlant } from "../kit";
import type { Prim } from "../paint";
import { seated } from "../person";
import type { Scene } from "../render";

// Home desk, Indore. Seen from across the desk: Lakshya behind the laptop,
// whose lid carries the tech stack as stickers.

const win: Prim[] = [
  { t: "rect", x: 250, y: 34, w: 120, h: 104, fill: "frame", r: 2 },
  { t: "rect", x: 258, y: 42, w: 104, h: 88, fill: "sky", paper: false, shade: { dir: "down", depth: 0.5, color: "skyLow" } },
  { t: "blob", clumps: [[288, 74, 8], [299, 70, 11], [311, 75, 7]], fill: "cloud", paper: false },
  { t: "ellipse", x: 340, y: 60, rx: 8, ry: 8, fill: "sun", paper: false },
  { t: "rect", x: 308, y: 42, w: 4, h: 88, fill: "frame", paper: false },
  { t: "rect", x: 258, y: 84, w: 104, h: 4, fill: "frame", paper: false },
  { t: "rect", x: 244, y: 136, w: 132, h: 7, fill: "sill", r: 1 },
];

const back: Prim[] = [
  { t: "rect", x: 0, y: 0, w: 400, h: 222, fill: "wall", paper: false, shade: { dir: "down", depth: 0.3 } },
  { t: "rect", x: 0, y: 216, w: 400, h: 84, fill: "floor", paper: false, shade: { dir: "down", depth: 0.4 } },
  ...win,
  { t: "rect", x: 34, y: 70, w: 112, h: 6, fill: "shelf" },
  { t: "rect", x: 46, y: 44, w: 10, h: 26, fill: "book1" },
  { t: "rect", x: 57, y: 48, w: 9, h: 22, fill: "book2" },
  { t: "rect", x: 67, y: 42, w: 12, h: 28, fill: "book3" },
  { t: "poly", pts: [82, 70, 90, 48, 98, 50, 90, 70], fill: "book1" },
  { t: "rect", x: 112, y: 40, w: 30, h: 26, r: 1, fill: "note", shade: { dir: "down", depth: 0.2 } },
  { t: "text", text: "ship it", x: 127, y: 58, size: 11, font: "hand", fill: "ink", align: "center" },
];

const mid = (t: number): Prim[] => [
  // Chair back peeking out behind him
  { t: "rect", x: 174, y: 104, w: 52, h: 80, r: 10, fill: "chair", shade: { dir: "down", depth: 0.4 } },
  seated(200, 178, t * 1.6, {}, 1.05, "front"),
];

const front = (t: number): Prim[] => [
  // Desk
  { t: "rect", x: 50, y: 198, w: 300, h: 12, r: 2, fill: "desk", shade: { dir: "down", depth: 0.5 } },
  { t: "rect", x: 66, y: 210, w: 10, h: 90, fill: "deskEdge" },
  { t: "rect", x: 324, y: 210, w: 10, h: 90, fill: "deskEdge" },
  { t: "rect", x: 76, y: 222, w: 248, h: 6, fill: "deskEdge", alpha: 0.7 },
  deskLamp(110, 198, 1, true),
  laptopLid(200, 198, 0.82),
  coffeeCup(282, 198, 0.9, t * 0.5),
  pottedPlant(322, 198, 1),
];

export const homeDesk: Scene = {
  id: "home-desk",
  palette: {
    midday: {
      ...KIT_MIDDAY,
      paper: "#efe4cc",
      wall: "#eadcc0",
      floor: "#c9a27a",
      frame: "#8a4b2a",
      sill: "#9a5a35",
      shelf: "#7a4526",
      note: "#f6e7a8",
      sky: "#b9d6e6",
      skyLow: "#e6eef0",
      cloud: "#fbf6ec",
      sun: "#f6d27a",
      desk: "#a8673c",
      deskEdge: "#7a4526",
      book1: "#d9893f",
      book2: "#5b3420",
      book3: "#8aa37a",
      chair: "#5b3420",
      // invisible by day: the lamp's glow takes the wall colour
      lampGlow: "#eadcc0",
    },
    lit: [...KIT_LIT],
    tune: {
      // No lamp glow in daylight
      morning: { sky: "#cfe0ea", skyLow: "#f4e6d4", sun: "#f8e2a8", lampGlow: "rgba(0,0,0,0)" },
      midday: { lampGlow: "rgba(0,0,0,0)" },
      golden: { sky: "#f0b277", skyLow: "#f7d6a0", sun: "#ffcf86", lampGlow: "#f0c98c" },
      night: { sky: "#1b2240", skyLow: "#2a3152", cloud: "#3a4060", sun: "#e8e4d8", lampGlow: "#ffb347", steam: "#c9c2b6", wall: "#3a3540", floor: "#2c2622", note: "#6b6448" },
    },
  },
  layers: { back, mid, front },
};
