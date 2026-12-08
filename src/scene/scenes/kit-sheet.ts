import { autoRickshaw, chaiGlass, coffeeCup, deskLamp, KIT_LIT, KIT_MIDDAY, laptop, laptopLid, motorcycle, neemTree, pineTree, pottedPlant, prayerFlags, scooter, streetLamp, tent } from "../kit";
import type { Prim } from "../paint";
import { walker } from "../person";
import type { Scene } from "../render";
import { rng } from "../rng";

// A contact sheet of every prop and the walk cycle, for the lab page only.
const label = (text: string, x: number, y: number): Prim => ({ t: "text", text, x, y, size: 8, fill: "ink", align: "center", alpha: 0.7 });

const back: Prim[] = [{ t: "rect", x: 0, y: 0, w: 400, h: 300, fill: "paper", paper: false }];

const front = (t: number): Prim[] => [
  coffeeCup(30, 70, 1, t * 0.5), label("coffee", 30, 84),
  chaiGlass(66, 70, 1.2), label("chai", 66, 84),
  laptop(130, 70, 0.6, (t * 1.5) % 1), label("laptop", 130, 84),
  laptopLid(196, 70, 0.6), label("lid + stack", 196, 84),
  deskLamp(250, 70, 0.8, true), label("desk lamp", 256, 84),
  pottedPlant(300, 70), label("plant", 300, 84),
  streetLamp(354, 70, 0.8, true), label("street lamp", 356, 84),
  motorcycle(50, 160, 0.9), label("motorcycle", 50, 174),
  scooter(140, 160, 1), label("scooter", 140, 174),
  autoRickshaw(236, 160, 0.95), label("auto", 236, 174),
  tent(330, 160, 1), label("tent", 330, 174),
  neemTree(40, 280, rng(7), 0.85), label("neem", 40, 294),
  pineTree(100, 280, 1), label("pine", 100, 294),
  prayerFlags(130, 205, 250, 205, t * 0.4), label("prayer flags", 190, 230),
  walker(300 + ((t * 18) % 40) - 20, 280, t * 18, {}, 1), label("walk", 300, 294),
  walker(360, 280, 7, { jacket: true, backpack: true, cap: true }, 1, true), label("trek outfit", 360, 294),
];

export const kitSheet: Scene = {
  id: "kit-sheet",
  palette: { midday: { ...KIT_MIDDAY, paper: "#efe4cc", lampGlow: "#ffd9a0" }, lit: [...KIT_LIT] },
  layers: { back, mid: [], front },
};
