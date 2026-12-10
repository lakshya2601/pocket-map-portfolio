import * as THREE from 'three';
import { rng } from './motion';

// Thick paper pieces. Any outline becomes a solid board with real edges.
// Each face is painted in 2D (colour), with optional gold foil and embossing on top.

export type Painter = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export interface FaceSpec {
  base?: string;          // paper colour
  draw?: Painter;         // the picture, in canvas pixels
  foil?: Painter;         // paint white where gold foil goes
  emboss?: Painter;       // white raises, black presses in
  foilTint?: [string, string];
  rough?: number;         // paper roughness (0..1)
  grain?: number;         // how strong the paper tooth is
}

export interface PieceSpec {
  w: number; h: number;   // size in world units
  thick?: number;
  radius?: number;        // corner radius for the default rounded rectangle
  outline?: [number, number][]; // custom outline in units, centred on 0,0
  holes?: [number, number][][]; // openings cut through, same units
  front?: FaceSpec;
  back?: FaceSpec;
  edge?: number;          // colour of the paper core seen on the edges
  res?: number;           // canvas pixels per world unit
  seed?: number;
}

let RES_SCALE = 1, MAX_ANISO = 8;
export const configurePaper = (resScale: number, maxAniso: number) => { RES_SCALE = resScale; MAX_ANISO = maxAniso; };

export const roundRect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

const canvas = (w: number, h: number) => {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return cv;
};

function paintFace(spec: FaceSpec, W: number, H: number, seed: number) {
  const r = rng(seed);
  // colour
  const col = canvas(W, H), c = col.getContext('2d')!;
  c.fillStyle = spec.base ?? '#e9dcc3';
  c.fillRect(0, 0, W, H);
  // fibres: faint, long, never quite straight
  c.globalAlpha = 0.05;
  for (let i = 0; i < (W * H) / 900; i++) {
    c.strokeStyle = r() < 0.5 ? '#5a3d22' : '#fff8ea';
    c.lineWidth = 0.6 + r();
    const x = r() * W, y = r() * H, a = r() * Math.PI, l = 4 + r() * 14;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  c.globalAlpha = 1;
  spec.draw?.(c, W, H);

  // surface: G = roughness, B = metalness (three.js reads these channels)
  const orm = canvas(W, H), o = orm.getContext('2d')!;
  const rough = Math.round((spec.rough ?? 0.86) * 255);
  o.fillStyle = `rgb(255,${rough},0)`;
  o.fillRect(0, 0, W, H);

  // height: mid grey, paper tooth, then emboss
  const hgt = canvas(W, H), b = hgt.getContext('2d')!;
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);
  const g = spec.grain ?? 1;
  for (let i = 0; i < (W * H) / 6; i++) {
    const v = 128 + (r() - 0.5) * 70 * g;
    b.fillStyle = `rgb(${v},${v},${v})`;
    b.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  if (spec.emboss) { b.save(); spec.emboss(b, W, H); b.restore(); }

  if (spec.foil) {
    const mask = canvas(W, H), m = mask.getContext('2d')!;
    m.fillStyle = m.strokeStyle = '#fff';
    spec.foil(m, W, H);
    // gold into the colour
    const tint = canvas(W, H), t = tint.getContext('2d')!;
    const [a, z] = spec.foilTint ?? ['#ffe29a', '#c8923a'];
    const gr = t.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, a); gr.addColorStop(0.5, z); gr.addColorStop(1, a);
    t.fillStyle = gr; t.fillRect(0, 0, W, H);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(mask, 0, 0);
    c.drawImage(tint, 0, 0);
    // smooth and metal where the foil sits
    const s = canvas(W, H), sc = s.getContext('2d')!;
    sc.fillStyle = 'rgb(255,46,255)'; sc.fillRect(0, 0, W, H);
    sc.globalCompositeOperation = 'destination-in'; sc.drawImage(mask, 0, 0);
    o.drawImage(s, 0, 0);
    // foil is stamped: pressed slightly into the board
    b.globalAlpha = 0.35; b.globalCompositeOperation = 'multiply'; b.drawImage(mask, 0, 0);
    b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1;
    const dk = canvas(W, H), d = dk.getContext('2d')!;
    d.fillStyle = '#5a5a5a'; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-in'; d.drawImage(mask, 0, 0);
    b.drawImage(dk, 0, 0);
  }

  const tex = (cv: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = MAX_ANISO;
    t.generateMipmaps = true;
    return t;
  };
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex(col, true),
    roughnessMap: tex(orm, false), metalnessMap: tex(orm, false),
    roughness: 1, metalness: 1,
    bumpMap: tex(hgt, false), bumpScale: 1.4,
    sheen: 0.35, sheenRoughness: 0.75, sheenColor: new THREE.Color(0xfff3df),
  });
  return { mat, canvas: col };
}

/** Build one thick piece. Lies in the XY plane, thickness along Z, centred. */
export function makePiece(spec: PieceSpec) {
  const { w, h } = spec, thick = spec.thick ?? 0.05, seed = spec.seed ?? 1;
  const shape = new THREE.Shape();
  if (spec.outline) {
    spec.outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  } else {
    const r = Math.min(spec.radius ?? 0.06, w / 2, h / 2), x = -w / 2, y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  }
  for (const h of spec.holes ?? []) {
    const p = new THREE.Path();
    h.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    shape.holes.push(p);
  }
  const bev = Math.min(thick * 0.3, 0.012);
  const raw = new THREE.ExtrudeGeometry(shape, {
    depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 10,
  });
  raw.translate(0, 0, -(thick - bev * 2) / 2);

  // split the caps into front (+z) and back (-z), give them clean 0..1 UVs, keep sides separate
  const pos = raw.attributes.position, nor = raw.attributes.normal, uv = raw.attributes.uv;
  const capEnd = raw.groups[0].count;
  const buckets: number[][] = [[], [], []];
  for (let tri = 0; tri < pos.count / 3; tri++) {
    const i0 = tri * 3;
    let bucket = 2;
    if (i0 < capEnd) bucket = nor.getZ(i0) > 0 ? 0 : 1;
    buckets[bucket].push(i0, i0 + 1, i0 + 2);
  }
  const order = buckets.flat();
  const P = new Float32Array(order.length * 3), N = new Float32Array(order.length * 3), U = new Float32Array(order.length * 2);
  order.forEach((src, k) => {
    const x = pos.getX(src), y = pos.getY(src);
    P.set([x, y, pos.getZ(src)], k * 3);
    N.set([nor.getX(src), nor.getY(src), nor.getZ(src)], k * 3);
    if (k < buckets[0].length) U.set([x / w + 0.5, y / h + 0.5], k * 2);
    else if (k < buckets[0].length + buckets[1].length) U.set([0.5 - x / w, y / h + 0.5], k * 2);
    else U.set([uv.getX(src), uv.getY(src)], k * 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  geo.addGroup(0, buckets[0].length, 0);
  geo.addGroup(buckets[0].length, buckets[1].length, 1);
  geo.addGroup(buckets[0].length + buckets[1].length, buckets[2].length, 2);
  geo.computeBoundingSphere();
  raw.dispose();

  const res = Math.round((spec.res ?? 150) * RES_SCALE);
  const W = Math.max(64, Math.round(w * res)), H = Math.max(64, Math.round(h * res));
  const front = paintFace(spec.front ?? {}, W, H, seed);
  const back = paintFace(spec.back ?? { base: '#d9c6a3' }, W, H, seed + 7);
  const edge = new THREE.MeshStandardMaterial({ color: spec.edge ?? 0xe8dcc6, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, [front.mat, back.mat, edge]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// ---------- cut-out sheets: a picture on card, cut along its outline ----------

export interface SheetSpec {
  w: number; h: number;          // units; the sheet stands on its bottom edge
  draw: (c: CanvasRenderingContext2D, px: number) => void; // drawn in units (1 = one world unit), y down from the top
  back?: string;                 // colour of the bare card behind
  res?: number;
  glow?: boolean;                // can light up (screen, lamp)
}

export interface Sheet {
  group: THREE.Group;
  front: THREE.Mesh;
  mat: THREE.MeshPhysicalMaterial;
  repaint(draw?: SheetSpec['draw']): void;
  setGlow(v: number): void;
}

export function makeSheet(spec: SheetSpec): Sheet {
  const res = Math.round((spec.res ?? 170) * RES_SCALE);
  const W = Math.max(32, Math.round(spec.w * res)), H = Math.max(32, Math.round(spec.h * res));
  const cv = canvas(W, H), c = cv.getContext('2d')!;
  const sil = canvas(W, H), sc = sil.getContext('2d')!;
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = MAX_ANISO;
  const backMap = new THREE.CanvasTexture(sil);
  backMap.colorSpace = THREE.SRGBColorSpace;
  let draw = spec.draw;
  const paint = () => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    c.save(); c.scale(W / spec.w, H / spec.h); draw(c, W / spec.w); c.restore();
    // a whisper of paper tooth over the picture
    c.save(); c.globalCompositeOperation = 'source-atop';
    const r = rng(W * 7 + H);
    for (let i = 0; i < (W * H) / 140; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(60,40,20,.06)' : 'rgba(255,250,240,.07)';
      c.fillRect(r() * W, r() * H, 1.3, 1.3);
    }
    c.restore();
    // the back is the same outline in bare card
    sc.clearRect(0, 0, W, H); sc.drawImage(cv, 0, 0);
    sc.globalCompositeOperation = 'source-in'; sc.fillStyle = spec.back ?? '#d8c7a6'; sc.fillRect(0, 0, W, H);
    sc.globalCompositeOperation = 'source-over';
    map.needsUpdate = true; backMap.needsUpdate = true;
  };
  paint();
  const geo = new THREE.PlaneGeometry(spec.w, spec.h);
  geo.translate(0, spec.h / 2, 0);
  const mat = new THREE.MeshPhysicalMaterial({
    map, transparent: true, alphaTest: 0.5, roughness: 0.88, metalness: 0,
    sheen: 0.3, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xfff2dc),
    emissive: new THREE.Color(0xffffff), emissiveMap: spec.glow ? map : null, emissiveIntensity: 0,
  });
  const front = new THREE.Mesh(geo, mat);
  const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: backMap, transparent: true, alphaTest: 0.5, roughness: 0.92 }));
  back.rotation.y = Math.PI; back.position.z = -0.006;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  for (const m of [front, back]) { m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = depth; }
  const group = new THREE.Group();
  group.add(front, back);
  return {
    group, front, mat,
    repaint(d) { if (d) draw = d; paint(); },
    setGlow(v) { mat.emissiveIntensity = spec.glow ? v : 0; },
  };
}
