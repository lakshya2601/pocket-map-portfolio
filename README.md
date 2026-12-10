# Pocket Map

A portfolio as a 3D pop-up book shaped like a pocket map, lying on a desk.

## Layout
- `src/engine/stage.ts` renderer, room light, soft shadows, render-on-demand loop, quality tiers
- `src/engine/paper.ts` thick paper pieces: canvas-painted faces, gold foil, embossing, real edges
- `src/engine/book.ts` board pages hinged on the spine, stacking, pop-up joints
- `src/engine/camera.ts` damped camera rig with drag, inertia and drift back
- `src/engine/motion.ts` frame-rate independent springs and easing
- `src/engine/desk.ts` desk, mug, cloth spine
- `src/main.ts` the book's content

## Run
npm install
npm run build   # writes dist/
