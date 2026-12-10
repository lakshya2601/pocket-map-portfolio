// Motion that settles instead of stopping: every value moves by time, not by frame,
// so it feels the same at 30, 60 or 120 fps.

/** Move `from` toward `to`; `rate` is how quickly (per second). Frame-rate independent. */
export const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoother = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/**
 * A spring with a little give: it overshoots a touch and settles, like a stiff card board.
 * `stiffness` sets speed, `damping` how quickly the wobble dies (1 = no overshoot).
 */
export class Spring {
  value: number;
  target: number;
  vel = 0;
  constructor(v = 0, public stiffness = 90, public damping = 0.78) {
    this.value = this.target = v;
  }
  set(v: number) {
    this.value = this.target = v;
    this.vel = 0;
  }
  /** returns true while still moving */
  update(dt: number) {
    const k = this.stiffness, c = 2 * Math.sqrt(k) * this.damping;
    // sub-step so a long frame never explodes the spring
    const steps = Math.ceil(dt / (1 / 120));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = -k * (this.value - this.target) - c * this.vel;
      this.vel += a * h;
      this.value += this.vel * h;
    }
    if (Math.abs(this.value - this.target) < 1e-4 && Math.abs(this.vel) < 1e-3) {
      this.value = this.target;
      this.vel = 0;
      return false;
    }
    return true;
  }
}

/** Seeded random, so hand-made irregularities look the same on every visit. */
export const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** ease in and out: starts gently, lands with zero speed, never overshoots */
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * A timed move with no bounce. Retargeting mid-way starts from where it is now,
 * and the time scales with how far it has to go.
 */
export class Tween {
  value: number; target: number;
  private from: number; private t = 1; private dur = 1;
  constructor(v = 0, private ease = easeInOut) { this.value = this.target = this.from = v; }
  to(target: number, fullDur: number, fullDist: number) {
    if (target === this.target && this.t >= 1) return;
    this.from = this.value; this.target = target; this.t = 0;
    this.dur = Math.max(0.15, fullDur * Math.min(1, Math.abs(target - this.value) / fullDist));
  }
  /** returns true while still moving */
  update(dt: number) {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dt / this.dur);
    this.value = this.from + (this.target - this.from) * this.ease(this.t);
    return true;
  }
}
