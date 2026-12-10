import * as THREE from 'three';
import { rng } from './motion';

// The desk the book lies on, and the coffee beside it.

export function makeDesk(maxAniso: number, size = 2048) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!, r = rng(3);
  c.fillStyle = '#5a3b25';
  c.fillRect(0, 0, size, size);
  const plank = size / 4;
  for (let p = 0; p < 4; p++) {
    const y0 = p * plank, tone = r();
    c.fillStyle = `rgba(${90 + tone * 30},${58 + tone * 18},${34 + tone * 10},1)`;
    c.fillRect(0, y0, size, plank);
    // grain: long wavy lines, denser near knots
    for (let i = 0; i < 260; i++) {
      const y = y0 + r() * plank, a = 0.04 + r() * 0.08, amp = 2 + r() * 6, ph = r() * 9;
      c.strokeStyle = r() < 0.6 ? `rgba(40,22,10,${a})` : `rgba(160,110,70,${a * 0.8})`;
      c.lineWidth = 0.8 + r() * 2.4;
      c.beginPath();
      for (let x = 0; x <= size; x += 32) c.lineTo(x, y + Math.sin(x / 180 + ph) * amp + Math.sin(x / 47 + ph * 2) * amp * 0.25);
      c.stroke();
    }
    c.fillStyle = 'rgba(20,10,4,.55)';
    c.fillRect(0, y0, size, 3);
    c.fillStyle = 'rgba(255,220,180,.06)';
    c.fillRect(0, y0 + 3, size, 2);
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAniso;
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0, bumpMap: map, bumpScale: 0.6 }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  return desk;
}

export function makeMug() {
  const g = new THREE.Group();
  const glaze = new THREE.MeshPhysicalMaterial({ color: 0xeee3cf, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
  const pts = [
    [0, 0], [0.5, 0], [0.56, 0.04], [0.6, 0.3], [0.63, 1.1], [0.64, 1.25], [0.58, 1.25], [0.57, 1.1], [0.53, 0.3], [0.46, 0.12], [0, 0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), glaze);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.57, 48), new THREE.MeshPhysicalMaterial({ color: 0x2a170c, roughness: 0.15, clearcoat: 1 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 1.08;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.615, 0.6, 0.16, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8742f, roughness: 0.5 }));
  band.position.y = 0.82;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 16, 32, Math.PI * 1.15), glaze);
  handle.position.set(0.62, 0.66, 0); handle.rotation.z = -Math.PI / 2 - 0.07;
  [body, handle, band].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  g.add(body, coffee, band, handle);
  return g;
}

/** the cloth spine that wraps the book's left edge */
export function makeSpine(length: number, height: number) {
  const cloth = new THREE.MeshPhysicalMaterial({ color: 0x4a2c1a, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x8a5a3a) });
  const geo = new THREE.CylinderGeometry(height / 2, height / 2, length, 24, 1, false, Math.PI, Math.PI);
  const m = new THREE.Mesh(geo, cloth);
  m.rotation.x = Math.PI / 2;
  m.position.set(-0.02, height / 2, 0);
  m.scale.set(0.22, 1, 1);
  m.castShadow = m.receiveShadow = true;
  return m;
}
