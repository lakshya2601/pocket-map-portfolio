/**
 * Lakshya: one faceless paper figure reused in every scene.
 * The walk cycle is a function of distance walked (not time), so a planted
 * foot never slides: legs swing against arms, with a slight lean.
 * Origin is the point between the feet on the ground; ~62 units tall at s = 1.
 */
import type { Prim } from "./paint";

export interface Outfit {
  shirt?: string;
  shirtDark?: string;
  pants?: string;
  pantsDark?: string;
  /** a jacket for the mountains */
  jacket?: boolean;
  cap?: boolean;
  backpack?: boolean;
}

const STRIDE = 26; // scene units per full cycle

function leg(phase: number, front: boolean): number[] {
  const p = phase + (front ? 0 : 0.5);
  const a = 0.42 * Math.sin(p * Math.PI * 2);
  // The knee bends as the leg swings forward
  const bend = Math.max(0, Math.sin(p * Math.PI * 2 + Math.PI / 2)) * 0.75;
  const hip: [number, number] = [0, -30];
  const knee: [number, number] = [hip[0] + 15 * Math.sin(a), hip[1] + 15 * Math.cos(a)];
  const shin = a - bend;
  const foot: [number, number] = [knee[0] + 15 * Math.sin(shin), knee[1] + 15 * Math.cos(shin)];
  return [...hip, ...knee, ...foot];
}

function arm(phase: number, front: boolean): number[] {
  const p = phase + (front ? 0.5 : 0);
  const a = -0.5 * Math.sin(p * Math.PI * 2);
  const sh: [number, number] = [1, -50];
  const el: [number, number] = [sh[0] + 10 * Math.sin(a), sh[1] + 10 * Math.cos(a)];
  const b = a + 0.35;
  return [...sh, ...el, el[0] + 9 * Math.sin(b), el[1] + 9 * Math.cos(b)];
}

/** A walking figure. `distance` is how far it has walked, in scene units. */
export function walker(x: number, y: number, distance: number, o: Outfit = {}, s = 1, flip = false): Prim {
  const phase = (distance / STRIDE) % 1;
  const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * 1.2;
  const shirt = o.shirt ?? "shirt";
  const shirtDark = o.shirtDark ?? "shirtDark";
  const pants = o.pants ?? "pants";
  const pantsDark = o.pantsDark ?? "pantsDark";
  const back = leg(phase, false);
  const fore = leg(phase, true);
  const items: Prim[] = [
    { t: "ellipse", x: 0, y: 0, rx: 13, ry: 2.6, fill: "shadow", alpha: 0.22, paper: false },
    { t: "group", y: -bob, items: [
      // far side first, a step darker
      { t: "line", pts: arm(phase, false), stroke: shirtDark, w: 3.6 },
      { t: "line", pts: back, stroke: pantsDark, w: 5 },
      { t: "ellipse", x: back[4] + 2, y: back[5], rx: 4, ry: 2, fill: "shoe", paper: false },
      { t: "line", pts: fore, stroke: pants, w: 5 },
      { t: "ellipse", x: fore[4] + 2, y: fore[5], rx: 4, ry: 2, fill: "shoe", paper: false },
      ...(o.backpack ? ([{ t: "rect", x: -12, y: -52, w: 9, h: 18, r: 3, fill: "tentDark" }] as Prim[]) : []),
      { t: "poly", pts: [-6, -54, 7, -54, 8, -29, -6, -29], fill: o.jacket ? "bike" : shirt, shade: { dir: "left", depth: 0.4 } },
      { t: "ellipse", x: 2, y: -61, rx: 6.2, ry: 7, fill: "skin" },
      { t: "blob", clumps: [[0, -65, 5.5], [-3, -62, 4.5], [3, -66.5, 4]], fill: "hair" },
      ...(o.cap ? ([{ t: "poly", pts: [-5, -66, 7, -66, 13, -64, 7, -70, -3, -70], fill: "bike" }] as Prim[]) : []),
      { t: "line", pts: arm(phase, true), stroke: o.jacket ? "bike" : shirt, w: 3.6 },
    ] },
  ];
  return { t: "group", x, y, s, flip, items };
}

/** Seated, upper body only. `typing` (0–1, cycling) moves the shoulders a little. */
export function seated(x: number, y: number, typing: number, o: Outfit = {}, s = 1, facing: "front" | "back" = "front"): Prim {
  const sh = Math.sin(typing * Math.PI * 2) * 0.8;
  const hair: [number, number, number][] =
    facing === "back"
      ? [[sh * 0.5, -52, 8.6], [-4 + sh * 0.5, -48, 6.5], [4 + sh * 0.5, -48, 6.5], [sh * 0.5, -45, 7]]
      : [[sh * 0.5, -55, 7.5], [-5 + sh * 0.5, -53, 5.5], [5 + sh * 0.5, -54, 5]];
  return {
    t: "group",
    x,
    y,
    s,
    items: [
      { t: "poly", pts: [-17 + sh, -34, 17 + sh, -34, 20, 0, -20, 0], fill: o.shirt ?? "shirt", shade: { dir: "down", depth: 0.45 } },
      { t: "rect", x: -4 + sh * 0.5, y: -40, w: 8, h: 8, fill: "skin", r: 2 },
      { t: "ellipse", x: sh * 0.5, y: -48, rx: 8.5, ry: 9.5, fill: "skin", shade: { dir: "left", depth: 0.25 } },
      { t: "blob", clumps: hair, fill: "hair" },
    ],
  };
}
