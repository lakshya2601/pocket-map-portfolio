# Pocket Map

A portfolio as a 3D pop-up book shaped like a pocket map, lying on a desk.

## Layout
- `src/engine/stage.ts` renderer, room light, soft shadows, render-on-demand loop, quality tiers
- `src/engine/paper.ts` thick paper pieces: canvas-painted faces, gold foil, embossing, real edges
- `src/engine/book.ts` board pages hinged on the spine, stacking, pop-up joints
- `src/engine/camera.ts` damped camera rig with drag, inertia and drift back
- `src/engine/motion.ts` frame-rate independent springs and easing
- `src/engine/desk.ts` desk, mug, cloth spine
- `src/engine/popup.ts` pop-up layers: V-fold cards glued to a page or across the spine, standing up late in the opening, front first
- `src/engine/light.ts` four lights following the time in India
- `src/scenes/kit.ts` the shared cut-paper painting kit
- `src/scenes/cafe.ts` the first spread: neighbourhood, a cafe in Saket Nagar, Indore
- `src/scenes/map.ts` the second spread: the Map of India, the book's index
- `src/scenes/india.json` India's official outline (DataMeet, Survey of India based) and state lines; neighbours and coast from Natural Earth, simplified
- `src/main.ts` the book's content

## Run
npm install
npm run build   # writes dist/
