import { grain, paint, tornPath, type Prim } from "./paint";
import { paletteFor, type Light, type PaletteSpec } from "./palette";
import { rng, seedOf } from "./rng";

export const SCENE_W = 400;
export const SCENE_H = 300;

/**
 * A scene is three paper layers. In the pop-up they stand at different
 * depths: back (sky, far walls), mid (the place itself), front (people, props).
 */
export interface Scene {
  id: string;
  palette: PaletteSpec;
  layers: { back: Prim[]; mid: Prim[]; front: Prim[] };
}

export type LayerName = keyof Scene["layers"];

function canvasFor(scale: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(SCENE_W * scale);
  c.height = Math.round(SCENE_H * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  return { c, ctx };
}

/** One layer on a transparent canvas, for the 3D pop-up. */
export function renderLayer(scene: Scene, layer: LayerName, light: Light, scale = 2): HTMLCanvasElement {
  const { c, ctx } = canvasFor(scale);
  const r = rng(seedOf(`${scene.id}:${layer}`));
  paint(ctx, scene.layers[layer], { palette: paletteFor(scene.palette, light), rng: r });
  return c;
}

/** The whole scene flattened inside a torn-paper edge: thumbnails, stamps, the 2D fallback. */
export function renderFlat(scene: Scene, light: Light, scale = 2): HTMLCanvasElement {
  const { c, ctx } = canvasFor(scale);
  const pal = paletteFor(scene.palette, light);
  const edge = tornPath(SCENE_W, SCENE_H, 6, rng(seedOf(scene.id + ":edge")));

  // Shadow of the torn sheet, then the sheet itself
  ctx.save();
  ctx.translate(1.2, 1.8);
  ctx.fillStyle = "rgba(40,24,14,0.25)";
  ctx.fill(edge);
  ctx.restore();

  ctx.save();
  ctx.clip(edge);
  ctx.fillStyle = pal.paper ?? "#efe4cc";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  for (const layer of ["back", "mid", "front"] as const) {
    paint(ctx, scene.layers[layer], { palette: pal, rng: rng(seedOf(`${scene.id}:${layer}`)) });
  }
  grain(ctx, SCENE_W, SCENE_H, rng(seedOf(scene.id + ":grain")));
  ctx.restore();
  return c;
}
