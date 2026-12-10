import * as THREE from 'three';

// Four lights, following the time in India. The sun is a target, not a switch: it travels there.

export type LightName = 'morning' | 'day' | 'golden' | 'night';

export interface LightPreset {
  label: string;
  dir: [number, number, number];   // where the light comes from
  color: number; sun: number;      // key light colour and strength
  env: number; hemi: number;       // room fill
  bg: number;                      // the room around the desk
  night: boolean;
}

export const LIGHTS: Record<LightName, LightPreset> = {
  morning: { label: 'Morning', dir: [0.7, 0.75, 0.55], color: 0xffe3c2, sun: 2.4, env: 0.62, hemi: 0.35, bg: 0x2a1e15, night: false },
  day: { label: 'Day', dir: [-0.35, 1, 0.6], color: 0xfff3e3, sun: 2.7, env: 0.72, hemi: 0.4, bg: 0x2c2016, night: false },
  golden: { label: 'Golden hour', dir: [-0.85, 0.55, 0.45], color: 0xffb06a, sun: 2.6, env: 0.5, hemi: 0.3, bg: 0x2a1b12, night: false },
  night: { label: 'Night', dir: [-0.5, 1, -0.2], color: 0x8fa4dc, sun: 0.55, env: 0.22, hemi: 0.12, bg: 0x120d0a, night: true },
};

export function lightNow(): LightName {
  const h = +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date());
  if (h < 5 || h >= 19) return 'night';
  return h < 10 ? 'morning' : h < 16 ? 'day' : 'golden';
}

export class Lighting {
  current: LightName;
  private dir = new THREE.Vector3(); private goalDir = new THREE.Vector3();
  private col = new THREE.Color(); private goalCol = new THREE.Color();
  private bg = new THREE.Color(); private goalBg = new THREE.Color();
  private v = { sun: 0, env: 0, hemi: 0 }; private g = { sun: 0, env: 0, hemi: 0 };

  constructor(private scene: THREE.Scene, private sun: THREE.DirectionalLight, private hemi: THREE.HemisphereLight, start: LightName) {
    this.current = start;
    this.set(start, true);
  }

  set(name: LightName, instant = false) {
    this.current = name;
    const p = LIGHTS[name];
    this.goalDir.set(...p.dir).normalize();
    this.goalCol.setHex(p.color); this.goalBg.setHex(p.bg);
    this.g = { sun: p.sun, env: p.env, hemi: p.hemi };
    if (instant) {
      this.dir.copy(this.goalDir); this.col.copy(this.goalCol); this.bg.copy(this.goalBg); this.v = { ...this.g };
    }
  }

  /** call every frame; `at` is where the light should aim; returns true while still travelling */
  update(dt: number, at: THREE.Vector3) {
    const k = 1 - Math.exp(-3 * dt);
    this.dir.lerp(this.goalDir, k).normalize();
    this.col.lerp(this.goalCol, k); this.bg.lerp(this.goalBg, k);
    for (const key of ['sun', 'env', 'hemi'] as const) this.v[key] += (this.g[key] - this.v[key]) * k;
    this.sun.color.copy(this.col); this.sun.intensity = this.v.sun;
    this.sun.target.position.copy(at);
    this.sun.position.copy(at).addScaledVector(this.dir, 36);
    this.scene.environmentIntensity = this.v.env;
    this.hemi.intensity = this.v.hemi;
    (this.scene.background as THREE.Color).copy(this.bg);
    (this.scene.fog as THREE.Fog).color.copy(this.bg);
    return this.dir.distanceTo(this.goalDir) > 1e-3 || Math.abs(this.v.sun - this.g.sun) > 1e-3;
  }
}
