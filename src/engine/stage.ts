import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// The stage: renderer, room light, the sun, and a loop that only draws when something moved.

export type Quality = 'full' | 'phone' | 'lite';
export const pickQuality = (): Quality => {
  const q = new URLSearchParams(location.search).get('q');
  if (q === 'lite' || q === 'phone' || q === 'full') return q;
  const coarse = matchMedia('(pointer: coarse)').matches;
  return coarse || Math.min(innerWidth, innerHeight) < 820 ? 'phone' : 'full';
};

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  quality: Quality;
  maxAniso: number;
  invalidate(): void;
  onFrame(fn: (dt: number, t: number) => boolean | void): void;
  start(): void;
}

export function createStage(canvas: HTMLCanvasElement, bg = 0x2a1d14): Stage {
  const quality = pickQuality();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality !== 'lite',
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const dpr = quality === 'lite' ? 1 : quality === 'phone' ? Math.min(devicePixelRatio || 2, 2) : Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const bgc = new THREE.Color(bg);
  scene.background = bgc;
  scene.fog = new THREE.Fog(bgc, 34, 70);

  // soft light bouncing around a room: gives paper and foil something to reflect
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;

  // one warm key light: the window
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.castShadow = true;
  const sm = quality === 'lite' ? 1024 : quality === 'phone' ? 2048 : 4096;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 8, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = quality === 'full' ? 14 : 8; // big, soft edges
  sun.shadow.blurSamples = quality === 'full' ? 20 : 10;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(26, 1, 1, 220);

  // ---------- render on demand ----------
  let dirty = true;
  const subs: ((dt: number, t: number) => boolean | void)[] = [];
  const clock = new THREE.Clock();
  let running = false;
  const size = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  };
  addEventListener('resize', size);
  size();

  const frame = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const t = clock.elapsedTime;
    let moving = false;
    for (const f of subs) if (f(dt, t)) moving = true;
    if (moving || dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) {
      running = true;
      clock.getDelta();
      requestAnimationFrame(frame);
    }
  });

  return {
    renderer, scene, camera, sun, quality, maxAniso,
    invalidate: () => { dirty = true; },
    onFrame: (fn) => { subs.push(fn); },
    start: () => { running = true; clock.start(); requestAnimationFrame(frame); },
  };
}
