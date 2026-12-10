import * as THREE from 'three';
import { makePiece, PieceSpec } from './paper';
import { Tween, clamp, smoother } from './motion';

const TURN = 0.85;       // seconds for a page turn
const FIRST_OPEN = 1.35; // opening the cover the first time is a moment, so it takes its time

// A pop-up book made of stiff boards. Leaves hinge on the spine (the z axis at x = 0):
// angle 0 = lying on the right stack, angle PI = turned over onto the left.

export interface PopupSpec { piece: PieceSpec; at: [number, number]; } // at = page coords (units from page centre)
export interface LeafSpec { piece: PieceSpec; popups?: PopupSpec[]; }

interface Leaf {
  pivot: THREE.Group;
  holder: THREE.Group;
  thick: number;
  angle: Tween;
  y: number;
  popups: { hinge: THREE.Group; open: number }[];
}

export class Book {
  group = new THREE.Group();
  leaves: Leaf[] = [];
  base: THREE.Mesh;
  spread = 0;
  readonly W: number; readonly H: number;
  private baseThick: number;
  private openedOnce = false;

  constructor(W: number, H: number, leaves: LeafSpec[], baseSpec: PieceSpec) {
    this.W = W; this.H = H;
    this.baseThick = baseSpec.thick ?? 0.1;
    this.base = makePiece(baseSpec);
    this.base.rotation.x = -Math.PI / 2;
    this.base.position.set(W / 2, this.baseThick / 2, 0);
    this.group.add(this.base);

    leaves.forEach((spec) => {
      const thick = spec.piece.thick ?? 0.05;
      const pivot = new THREE.Group(), holder = new THREE.Group();
      holder.rotation.x = -Math.PI / 2;          // lie flat, front face up, art's top to the north
      const mesh = makePiece(spec.piece);
      mesh.position.x = W / 2 + 0.004;           // hinge sits at the spine edge
      holder.add(mesh);
      pivot.add(holder);
      const popups = (spec.popups ?? []).map((p) => {
        const hinge = new THREE.Group();
        const pm = makePiece(p.piece);
        const pt = p.piece.thick ?? 0.04;
        pm.position.set(0, p.piece.h / 2, pt / 2);
        hinge.add(pm);
        hinge.position.set(W / 2 + p.at[0], p.at[1], thick / 2 + 0.002);
        holder.add(hinge);
        return { hinge, open: 0 };
      });
      this.group.add(pivot);
      this.leaves.push({ pivot, holder, thick, angle: new Tween(0), popups, y: 0 });
    });
    this.layout();
  }

  get spreads() { return this.leaves.length; } // 0 = closed, n = last spread

  /** Turn to a spread. Leaves go one after another, a beat apart, like a thumb riffling. */
  go(spread: number) {
    spread = clamp(Math.round(spread), 0, this.spreads);
    const from = this.spread;
    this.spread = spread;
    const dir = spread > from ? 1 : -1;
    const idx = [...this.leaves.keys()];
    const order = dir > 0 ? idx : idx.reverse();
    let k = 0;
    const first = from === 0 && !this.openedOnce;
    if (spread > 0) this.openedOnce = true;
    order.forEach((i) => {
      const target = i < spread ? Math.PI : 0;
      const L = this.leaves[i];
      if (L.angle.target === target) return;
      const delay = k++ * 110;
      setTimeout(() => L.angle.to(target, first && i === 0 ? FIRST_OPEN : TURN, Math.PI), delay);
    });
  }

  /** Little lift of the cover while the pointer is over a closed book. */
  peek(on: boolean) {
    if (this.spread !== 0) return;
    this.leaves[0].angle.to(on ? 0.09 : 0, 0.35, 0.09);
  }

  /** How open the book is, 0..1, for the camera and the light. */
  get openness() {
    const a = this.leaves[0].angle.value / Math.PI;
    return smoother(a);
  }

  update(dt: number) {
    let moving = false;
    for (const L of this.leaves) if (L.angle.update(dt)) moving = true;
    this.layout();
    return moving;
  }

  private layout() {
    const n = this.leaves.length, y0 = this.baseThick;
    this.leaves.forEach((L, i) => {
      // resting heights on each side
      let right = y0, left = 0;
      for (let j = i + 1; j < n; j++) right += this.leaves[j].thick;
      for (let j = 0; j < i; j++) left += this.leaves[j].thick;
      right += L.thick / 2;
      left += L.thick / 2 + (i === 0 ? 0 : this.leaves[0].thick * 0); // the cover lies on the desk
      const a = clamp(L.angle.value, -0.2, Math.PI + 0.2);
      const t = smoother(a / Math.PI);
      L.y = right + (left - right) * t;
      L.pivot.position.set(0, L.y, 0);
      L.pivot.rotation.z = a;

      // pop-ups on this leaf's front stand up as the leaf before it lies open
      if (L.popups.length) {
        const prev = i > 0 ? this.leaves[i - 1].angle.value : Math.PI;
        const o = clamp((prev - L.angle.value) / Math.PI, 0, 1);
        const stand = smoother(clamp((o - 0.15) / 0.75, 0, 1));
        for (const p of L.popups) p.hinge.rotation.x = (Math.PI / 2) * stand;
      }
    });
  }

  /** The two pages of spread k: angle about the spine, centre height and thickness of each board. */
  pages(k: number) {
    const n = this.leaves.length;
    const l = this.leaves[k - 1];
    const r = k < n ? this.leaves[k] : null;
    return {
      aL: l.angle.value, yL: l.y, tL: l.thick,
      aR: r ? r.angle.value : 0, yR: r ? r.y : this.baseThick / 2, tR: r ? r.thick : this.baseThick,
    };
  }

  /** Which side of the open book a world point is on: -1 left, 1 right. */
  side(p: THREE.Vector3) {
    return p.x - this.group.position.x < 0 ? -1 : 1;
  }
}
