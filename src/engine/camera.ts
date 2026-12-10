import * as THREE from 'three';
import { damp, clamp, lerp } from './motion';

// A camera on a gentle rig. Drag to look around; let go and it drifts back with a little inertia.

export interface Shot { look: THREE.Vector3; az: number; el: number; span: [number, number, number?]; }

export class CameraRig {
  look = new THREE.Vector3();
  az = 0; el = 0.9; dist = 30;
  private goal: Shot;
  private drag = { az: 0, el: 0, vaz: 0, vel: 0, down: false, x: 0, y: 0, moved: 0 };
  private zoom = 1; private zoomGoal = 1;

  constructor(private cam: THREE.PerspectiveCamera, private dom: HTMLElement, shot: Shot) {
    this.goal = shot;
    this.look.copy(shot.look); this.az = shot.az; this.el = shot.el; this.dist = this.fit(shot);
    dom.addEventListener('pointerdown', (e) => {
      this.drag.down = true; this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.moved = 0;
      dom.setPointerCapture(e.pointerId);
    });
    dom.addEventListener('pointermove', (e) => {
      if (!this.drag.down) return;
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      this.drag.x = e.clientX; this.drag.y = e.clientY;
      this.drag.moved += Math.abs(dx) + Math.abs(dy);
      const k = 0.0042;
      this.drag.az = clamp(this.drag.az - dx * k, -0.7, 0.7);
      this.drag.el = clamp(this.drag.el + dy * k, -0.45, 0.35);
      this.drag.vaz = -dx * k * 60; this.drag.vel = dy * k * 60;
    });
    const up = () => { this.drag.down = false; };
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', (e) => {
      this.zoomGoal = clamp(this.zoomGoal * Math.exp(e.deltaY * 0.0012), 0.55, 1.35);
    }, { passive: true });
  }

  /** true if the last press was a click, not a drag */
  get wasClick() { return this.drag.moved < 6; }

  set(shot: Shot) { this.goal = shot; }

  /** distance that fits a span (width, depth) on screen, whatever the window shape */
  private fit(s: Shot) {
    const vfov = (this.cam.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.cam.aspect);
    const depthOnScreen = s.span[1] * Math.sin(s.el) + (s.span[2] ?? 0) * Math.cos(s.el) + 0.6;
    return Math.max((s.span[0] / 2) / Math.tan(hfov / 2), (depthOnScreen / 2) / Math.tan(vfov / 2)) * 1.08;
  }

  update(dt: number) {
    const g = this.goal, d = this.drag;
    // let go: keep a little momentum, then drift home
    if (!d.down) {
      const decay = Math.exp(-6 * dt);
      d.az += d.vaz * dt; d.el += d.vel * dt;
      d.vaz *= decay; d.vel *= decay;
      d.az = damp(d.az, 0, 1.2, dt); d.el = damp(d.el, 0, 1.2, dt);
    }
    const rate = 2.6;
    this.look.x = damp(this.look.x, g.look.x, rate, dt);
    this.look.y = damp(this.look.y, g.look.y, rate, dt);
    this.look.z = damp(this.look.z, g.look.z, rate, dt);
    this.az = damp(this.az, g.az, rate, dt);
    this.el = damp(this.el, g.el, rate, dt);
    this.dist = damp(this.dist, this.fit(g), rate, dt);
    this.zoom = damp(this.zoom, this.zoomGoal, 6, dt);

    const az = this.az + d.az, el = clamp(this.el + d.el, 0.35, 1.45), r = this.dist * this.zoom;
    this.cam.position.set(
      this.look.x + Math.sin(az) * Math.cos(el) * r,
      this.look.y + Math.sin(el) * r,
      this.look.z + Math.cos(az) * Math.cos(el) * r,
    );
    this.cam.lookAt(this.look);
    const settling = Math.abs(d.az) + Math.abs(d.el) + Math.abs(this.zoom - this.zoomGoal) > 1e-4 ||
      this.look.distanceTo(g.look) > 1e-3 || Math.abs(this.az - g.az) + Math.abs(this.el - g.el) > 1e-4;
    return settling || d.down;
  }
}

export const shot = (look: [number, number, number], az: number, el: number, span: [number, number, number?]): Shot =>
  ({ look: new THREE.Vector3(...look), az, el, span });
export { lerp };
