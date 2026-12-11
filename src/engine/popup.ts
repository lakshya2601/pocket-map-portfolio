import * as THREE from 'three';
import { Book } from './book';
import { clamp, damp, smoother } from './motion';

// Pop-up layers for one spread. Every layer is a card hinged along a line on the page (a V-fold):
// it lies flat while the spread opens and only stands up in the last part of the opening.
// Front layers arrive first; the back of the scene a moment later. No bounce, just a soft arrival.

export interface LayerDef {
  obj: THREE.Object3D;      // stands along +y, faces +z, foot line centred on its origin
  x: number; z: number;     // where its foot sits on the open spread (spine at x = 0, +z toward the reader)
  depth: number;            // 0 = front of the scene, 1 = back
  fold?: 1 | -1;            // which way it lies when shut: 1 away from the reader, -1 toward
  side?: 'L' | 'R' | 'M';   // glued to the left page, the right page, or across the spine
  hit?: THREE.Object3D;     // what the pointer can touch
  onClick?: () => void;
  wiggle?: boolean;         // flicks a little when the pointer brushes it
  info?: { title: string; sub: string; spread?: number }; // shown on hover; a spread to turn to on click
}

interface Layer extends LayerDef { hinge: THREE.Group; s: number; wig: number; }

const POP_FROM = 0.6, POP_TO = 0.97;

export class SpreadScene {
  frames = { L: new THREE.Group(), R: new THREE.Group(), M: new THREE.Group() };
  layers: Layer[] = [];
  open = 0; // how open this spread is, 0..1
  private nL = new THREE.Vector3(); private nR = new THREE.Vector3();

  constructor(private book: Book, public spread: number) {
    for (const f of Object.values(this.frames)) book.group.add(f);
  }

  add(def: LayerDef) {
    const side = def.side ?? (def.x < 0 ? 'L' : 'R');
    const hinge = new THREE.Group();
    hinge.position.set(def.x, 0.003 + this.layers.length * 0.004, def.z);
    hinge.add(def.obj);
    this.frames[side].add(hinge);
    const L: Layer = { ...def, side, fold: def.fold ?? (def.depth > 0.5 ? -1 : 1), hinge, s: 0, wig: 1 };
    (def.hit ?? def.obj).traverse((o) => { o.userData.layer = L; });
    this.layers.push(L);
    return L;
  }

  /** brush or press a layer */
  poke(L: Layer) { if (L.wiggle !== false) L.wig = 0; }

  update(dt: number) {
    const p = this.book.pages(this.spread);
    // each page's top surface: the frame rides it, so things glued to the page move with it
    this.nR.set(-Math.sin(p.aR), Math.cos(p.aR), 0);
    this.nL.set(Math.sin(p.aL), -Math.cos(p.aL), 0);
    const { L, R, M } = this.frames;
    R.position.set(0, p.yR, 0).addScaledVector(this.nR, p.tR / 2);
    R.rotation.z = p.aR;
    L.position.set(0, p.yL, 0).addScaledVector(this.nL, p.tL / 2);
    L.rotation.z = p.aL - Math.PI;
    M.position.copy(L.position).add(R.position).multiplyScalar(0.5);
    M.rotation.z = (L.rotation.z + R.rotation.z) / 2;

    const o = clamp((p.aL - p.aR) / Math.PI, 0, 1);
    this.open = o;
    const goal = smoother((o - POP_FROM) / (POP_TO - POP_FROM));
    let moving = false;
    for (const l of this.layers) {
      const rising = goal > l.s;
      const rate = rising ? 15 - 8 * l.depth : 26;
      const prev = l.s;
      l.s = damp(l.s, goal, rate, dt);
      if (Math.abs(l.s - goal) < 1e-4) l.s = goal;
      if (l.s !== prev) moving = true;
      let a = (1 - l.s) * (Math.PI / 2) * -l.fold!;
      if (l.wig < 1) {
        l.wig = Math.min(1, l.wig + dt / 0.6);
        a += Math.sin(l.wig * Math.PI * 2) * (1 - l.wig) * 0.06;
        moving = true;
      }
      l.hinge.rotation.x = a;
      // folded inside a shut spread: out of sight; across the spine: only once the pages are nearly flat
      // and once a layer has folded down flat it is inside the closing book, not lying across a lifting page
      l.hinge.visible = o > (l.side === 'M' ? 0.74 : 0.04) && l.s > 0.02;
    }
    return moving;
  }
}
