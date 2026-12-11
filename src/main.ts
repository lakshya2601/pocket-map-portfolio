import * as THREE from 'three';
import { createStage } from './engine/stage';
import { configurePaper, roundRect, PieceSpec, FaceSpec } from './engine/paper';
import { Book, LeafSpec } from './engine/book';
import { CameraRig, shot } from './engine/camera';
import { makeDesk, makeMug, makeSpine } from './engine/desk';
import { Lighting, LIGHTS, LightName, lightNow } from './engine/light';
import { buildCafe, groundFace } from './scenes/cafe';
import { buildMap, mapFace } from './scenes/map';
import { lerp } from './engine/motion';

// Pocket Map, checkpoint 1: the engine. A thick pop-up book on a desk that opens and turns.
// Pages are blank on purpose; art comes in phase 2.

const SPREADS = ['Cover', 'neighbourhood, Indore', 'Map of India', 'Projects', 'Dhar and Mandu', 'Himalayas', 'Bengaluru and contact'];
const CAPTIONS: Record<number, string> = {
  2: 'Places that made me. <b>Pick one</b> and I\'ll take you there.',
  1: 'Lakshya is at <b>neighbourhood</b>, his coffee spot in Saket Nagar, Indore, building with Python and FastAPI.',
};
const PAPER = '#e8e0cf', KRAFT = '#8f6239', COFFEE = '#3b2418';

async function fonts() {
  try {
    await Promise.race([
      Promise.all(['500 120px Fraunces', '600 60px Caveat', '500 40px "DM Sans"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch { /* fall back to system fonts */ }
}

// ---------- the cover ----------
const coverFront: FaceSpec = {
  base: KRAFT, rough: 0.9, grain: 1.2,
  draw(c, W, H) {
    // a darker band where a thumb would hold it
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(60,35,15,.18)'); g.addColorStop(0.08, 'rgba(60,35,15,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  },
  foil(c, W, H) {
    const u = W / 100;
    c.lineWidth = u * 0.5;
    roundRect(c, u * 5, u * 5, W - u * 10, H - u * 10, u * 3); c.stroke();
    c.lineWidth = u * 0.22;
    roundRect(c, u * 6.6, u * 6.6, W - u * 13.2, H - u * 13.2, u * 2.2); c.stroke();
    c.textAlign = 'center';
    c.font = `500 ${u * 15}px Fraunces, Georgia, serif`;
    c.fillText('Pocket', W / 2, H * 0.3);
    c.fillText('Map', W / 2, H * 0.3 + u * 15);
    c.font = `600 ${u * 6.4}px Caveat, cursive`;
    c.fillText('India · places that made me', W / 2, H * 0.3 + u * 26);
    // a small compass rose
    const cx = W / 2, cy = H * 0.66, R = u * 10;
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.lineWidth = u * 0.4; c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * R * 1.35, cy + Math.sin(a) * R * 1.35);
      c.lineTo(cx + Math.cos(a + 0.5) * R * 0.28, cy + Math.sin(a + 0.5) * R * 0.28);
      c.lineTo(cx + Math.cos(a - 0.5) * R * 0.28, cy + Math.sin(a - 0.5) * R * 0.28);
      c.closePath(); c.fill();
    }
    c.font = `500 ${u * 3.6}px "DM Sans", sans-serif`;
    c.fillText('LAKSHYA PORWAL', W / 2, H - u * 13);
  },
  emboss(c, W, H) {
    // the title area pressed a touch into the board
    const u = W / 100;
    c.fillStyle = 'rgba(0,0,0,.25)';
    roundRect(c, u * 12, H * 0.18, W - u * 24, u * 36, u * 3); c.fill();
  },
};

// ---------- interior: every page is printed like a field atlas ----------
const ICONS = ['cup', 'peak', 'star', 'leaf'] as const;
function icon(c: CanvasRenderingContext2D, kind: typeof ICONS[number], x: number, y: number, s: number) {
  c.beginPath();
  if (kind === 'cup') {
    c.moveTo(x - s, y - s * 0.6); c.lineTo(x + s * 0.8, y - s * 0.6); c.lineTo(x + s * 0.6, y + s * 0.8); c.lineTo(x - s * 0.8, y + s * 0.8); c.closePath();
    c.moveTo(x + s * 1.25, y); c.arc(x + s * 0.95, y, s * 0.3, -1.4, 1.4);
  } else if (kind === 'peak') {
    c.moveTo(x - s * 1.3, y + s * 0.8); c.lineTo(x - s * 0.3, y - s * 0.9); c.lineTo(x + s * 0.2, y - s * 0.1); c.lineTo(x + s * 0.6, y - s * 0.6); c.lineTo(x + s * 1.3, y + s * 0.8);
  } else if (kind === 'star') {
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? s * 0.35 : s; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.closePath();
  } else {
    c.ellipse(x, y, s * 0.45, s, 0.6, 0, Math.PI * 2); c.moveTo(x - s * 0.5, y + s * 0.7); c.lineTo(x + s * 0.5, y - s * 0.7);
  }
  c.stroke();
}

/** spine: which edge of this face's canvas meets the spine: 'left' on a right-hand page, 'right' on a left-hand page */
const atlasPage = (n: number, spine: 'left' | 'right', running: string, note?: string): FaceSpec => ({
  base: PAPER, rough: 0.9, grain: 0.8,
  draw(c, W, H) {
    const u = W / 100, gx = spine === 'left' ? 0 : W, out = spine === 'left' ? W : 0, dir = spine === 'left' ? 1 : -1;
    // age: warmer toward the edges
    const v = c.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.95);
    v.addColorStop(0, 'rgba(150,100,50,0)'); v.addColorStop(1, 'rgba(150,100,50,.16)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    // graticule: faint lines of latitude and longitude
    c.strokeStyle = 'rgba(70,105,100,.09)'; c.lineWidth = u * 0.18;
    for (let x = u * 10; x < W; x += u * 12) { c.beginPath(); c.moveTo(x, u * 9); c.lineTo(x + u * 1.5, H - u * 9); c.stroke(); }
    for (let y = u * 14; y < H - u * 8; y += u * 12) { c.beginPath(); c.moveTo(u * 7, y); c.quadraticCurveTo(W / 2, y - u * 1.6, W - u * 7, y); c.stroke(); }
    // printed frame with ticks along the top, like an atlas border
    c.strokeStyle = 'rgba(59,36,24,.55)'; c.lineWidth = u * 0.22;
    c.strokeRect(u * 7, u * 9, W - u * 14, H - u * 18);
    c.lineWidth = u * 0.12; c.strokeRect(u * 8, u * 10, W - u * 16, H - u * 20);
    c.fillStyle = 'rgba(59,36,24,.55)';
    for (let i = 7; i <= 93; i += 3) c.fillRect(u * i, u * 9 - u * (i % 15 ? 0.6 : 1.2), u * 0.12, u * (i % 15 ? 0.6 : 1.2));
    // running head and folio on the outer side
    c.fillStyle = 'rgba(59,36,24,.62)';
    c.font = `500 ${u * 2.3}px "DM Sans", sans-serif`;
    c.textAlign = spine === 'left' ? 'right' : 'left';
    c.fillText(running.toUpperCase().split('').join(String.fromCharCode(8202)), spine === 'left' ? W - u * 8 : u * 8, u * 6.6);
    const fx = out - dir * u * 10;
    c.beginPath(); c.arc(fx, H - u * 5, u * 2.6, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(59,36,24,.5)'; c.lineWidth = u * 0.2; c.stroke();
    c.textAlign = 'center'; c.font = `500 ${u * 2.4}px "DM Sans", sans-serif`;
    c.fillText(String(n), fx, H - u * 4.1);
    if (note) {
      c.font = `600 ${u * 6.5}px Caveat, cursive`; c.fillStyle = 'rgba(59,36,24,.28)';
      c.fillText(note, W / 2, H / 2);
    }
    // the gutter: paper darkens as it dives into the spine
    const g = c.createLinearGradient(gx, 0, gx + dir * u * 11, 0);
    g.addColorStop(0, 'rgba(70,40,18,.42)'); g.addColorStop(0.35, 'rgba(70,40,18,.12)'); g.addColorStop(1, 'rgba(70,40,18,0)');
    c.fillStyle = g; c.fillRect(Math.min(gx, gx + dir * u * 11), 0, u * 11, H);
  },
});

/** kraft endpaper with a hand-drawn pattern, and a bookplate */
const endpaper = (spine: 'left' | 'right', plate: boolean, seed: number): FaceSpec => ({
  base: '#9c6d41', rough: 0.92, grain: 1.1,
  draw(c, W, H) {
    const u = W / 100;
    let r = seed;
    const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    c.strokeStyle = 'rgba(50,28,12,.3)'; c.lineWidth = u * 0.28; c.lineJoin = c.lineCap = 'round';
    let k = 0;
    for (let y = u * 4; y < H; y += u * 7.5) {
      for (let x = k % 2 ? u * 7 : u * 3; x < W; x += u * 8) {
        icon(c, ICONS[Math.floor(rand() * 4)], x + (rand() - 0.5) * u * 1.5, y + (rand() - 0.5) * u * 1.5, u * 1.4);
      }
      k++;
    }
    if (plate) {
      const pw = u * 56, ph = u * 30, px = (W - pw) / 2, py = H * 0.36;
      c.save(); c.shadowColor = 'rgba(40,20,8,.35)'; c.shadowBlur = u * 1.2; c.shadowOffsetY = u * 0.5;
      roundRect(c, px, py, pw, ph, u * 2); c.fillStyle = '#efe5cf'; c.fill(); c.restore();
      c.strokeStyle = 'rgba(59,36,24,.6)'; c.lineWidth = u * 0.25; roundRect(c, px + u * 2, py + u * 2, pw - u * 4, ph - u * 4, u * 1.4); c.stroke();
      c.textAlign = 'center'; c.fillStyle = 'rgba(59,36,24,.6)';
      c.font = `500 ${u * 2.4}px "DM Sans", sans-serif`; c.fillText('THIS  BOOK  BELONGS  TO', W / 2, py + u * 10);
      c.fillStyle = COFFEE; let fs = u * 8; c.font = `600 ${fs}px Caveat, cursive`;
      while (c.measureText('Lakshya Porwal').width > pw - u * 10 && fs > u * 3) { fs *= 0.92; c.font = `600 ${fs}px Caveat, cursive`; }
      c.fillText('Lakshya Porwal', W / 2, py + u * 21);
    }
    const gx = spine === 'left' ? 0 : W, dir = spine === 'left' ? 1 : -1;
    const g = c.createLinearGradient(gx, 0, gx + dir * u * 9, 0);
    g.addColorStop(0, 'rgba(40,20,8,.45)'); g.addColorStop(1, 'rgba(40,20,8,0)');
    c.fillStyle = g; c.fillRect(Math.min(gx, gx + dir * u * 9), 0, u * 9, H);
  },
});

async function main() {
  await fonts();
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  const stage = createStage(canvas, 0x24180f);
  const { scene, camera, sun, quality } = stage;
  configurePaper(quality === 'full' ? 1 : quality === 'phone' ? 0.75 : 0.5, stage.maxAniso);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  scene.add(makeDesk(stage.maxAniso, quality === 'lite' ? 1024 : 2048));
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x3a2414, 0.35);
  scene.add(hemi);
  const lighting = new Lighting(scene, sun, hemi, lightNow());

  const W = 5.6, H = 7.6, CW = W + 0.12, CH = H + 0.16;
  const board = (front: FaceSpec, back: FaceSpec, seed: number): LeafSpec => ({
    piece: { w: W, h: H, thick: 0.032, radius: 0.03, front, back, edge: 0xeee4d0, seed },
  });
  const leaves: LeafSpec[] = [
    { piece: { w: CW, h: CH, thick: 0.1, radius: 0.08, front: coverFront, back: groundFace('L', CW, CH), edge: 0x6e4f33, seed: 1 } },
    board(groundFace('R', W, H), mapFace('L', W, H), 2),
    board(mapFace('R', W, H), atlasPage(4, 'right', 'Pocket Map'), 3),
    board(atlasPage(5, 'left', 'Projects', 'projects'), atlasPage(6, 'right', 'Pocket Map'), 4),
    board(atlasPage(7, 'left', 'Dhar and Mandu', 'Dhar and Mandu'), atlasPage(8, 'right', 'Pocket Map'), 5),
    board(atlasPage(9, 'left', 'Himalayas', 'Himalayas'), atlasPage(10, 'right', 'Pocket Map'), 6),
  ];
  const base: PieceSpec = { w: CW, h: CH, thick: 0.1, radius: 0.08, front: atlasPage(11, 'left', 'Bengaluru and contact', 'Bengaluru and contact'), back: { base: KRAFT }, edge: 0x6e4f33, seed: 20 };
  const book = new Book(W, H, leaves, base);
  scene.add(book.group);
  book.group.add(makeSpine(CH, 0.1 + 5 * 0.032 - 0.02));

  let focused = false;
  const home = buildCafe(book, 1, lighting.current, (at) => {
    focused = true;
    rig.set(shot([at.x, at.y, at.z], -0.28, 0.34, [3.0, 1.2, 1.9]));
  });
  const map = buildMap(book, 2, lighting.current);
  const scenes = [home.scene, map.scene];

  const mug = makeMug();
  mug.position.set(W + 2.6, 0, -1.2);
  scene.add(mug);

  // ---------- camera shots: closed from above at an angle, open from the front, low, like a stage ----------
  const shots = {
    closed: shot([W / 2 + 0.6, 0, 0.4], -0.32, 0.92, [W * 1.9, H * 1.25]),
    // the scene stands 5 units tall; aim a little low so the caption sits under the book, not on it
    // close on the scene, not the whole book: the front edge of the pages may crop
    open: shot([0, 1.7, -0.35], 0, 0.5, [W * 1.82, 4.6, 4.8]),
  };
  // the map lies nearly flat, so it is seen more from above
  const mapShot = shot([-0.35, 0.3, 0.15], 0, 0.95, [W * 2.0, H * 1.02, 1.3]);
  const shotFor = (s: number) => (s === 0 ? shots.closed : s === 2 ? mapShot : shots.open);
  const rig = new CameraRig(camera, canvas, shots.closed);

  // ---------- UI ----------
  const $ = (id: string) => document.getElementById(id)!;
  const openBtn = $('open'), pager = $('pager'), closeBtn = $('close'), label = $('label'), sub = $('sub');
  const caption = $('caption'), capText = $('captext'), card = $('card');
  const show = () => {
    const s = book.spread;
    openBtn.hidden = s !== 0;
    pager.hidden = s === 0;
    closeBtn.hidden = s === 0;
    label.textContent = SPREADS[s];
    sub.textContent = `${s} of ${book.spreads}` + (CAPTIONS[s] ? '' : ' · coming next');
    ($('prev') as HTMLButtonElement).disabled = s <= 1;
    ($('next') as HTMLButtonElement).disabled = s >= book.spreads;
    caption.classList.toggle('on', !!CAPTIONS[s]);
    if (CAPTIONS[s]) capText.innerHTML = CAPTIONS[s];
    if (s !== 1) card.classList.remove('on');
    focused = false;
    rig.set(shotFor(s));
    stage.invalidate();
  };
  const go = (s: number) => { book.go(s); show(); };
  openBtn.onclick = () => go(1);
  closeBtn.onclick = () => go(0);
  $('prev').onclick = () => go(book.spread - 1);
  $('next').onclick = () => go(book.spread + 1);
  $('more').onclick = () => card.classList.add('on');
  $('cardx').onclick = () => card.classList.remove('on');
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && card.classList.contains('on')) { card.classList.remove('on'); return; }
    if (e.key === 'Escape' && focused) { focused = false; rig.set(shotFor(book.spread)); return; }
    if (e.key === 'ArrowRight') go(book.spread + 1);
    else if (e.key === 'ArrowLeft') go(book.spread - 1);
    else if (e.key === 'Escape') go(0);
  });

  // time of day: follows India's clock, and can be picked
  const lightBtn = $('lightbtn'), lightMenu = $('lightmenu');
  const clock = () => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date());
  const paintLightBtn = () => { lightBtn.innerHTML = `${clock()} IST · ${LIGHTS[lighting.current].label} <span aria-hidden="true">▾</span>`; };
  lightMenu.innerHTML = (Object.keys(LIGHTS) as LightName[]).map((k) => `<button data-l="${k}" role="menuitemradio">${LIGHTS[k].label}</button>`).join('');
  const setLight = (k: LightName) => {
    lighting.set(k); home.setLight(k); map.setLight(k); paintLightBtn();
    lightMenu.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.l === k)));
    stage.invalidate();
  };
  lightBtn.onclick = () => { const open = lightMenu.hidden; lightMenu.hidden = !open; lightBtn.setAttribute('aria-expanded', String(open)); };
  lightMenu.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    setLight(b.dataset.l as LightName); lightMenu.hidden = true; lightBtn.setAttribute('aria-expanded', 'false');
  });
  setLight(lighting.current);
  setInterval(paintLightBtn, 30000);

  // a small paper label that follows the pointer over a place
  const tip = $('tip');
  const showTip = (inf: { title: string; sub: string }, e: PointerEvent) => {
    tip.innerHTML = `<b></b><span></span>`;
    (tip.firstChild as HTMLElement).textContent = inf.title; (tip.lastChild as HTMLElement).textContent = inf.sub;
    tip.style.left = `${Math.min(innerWidth - 240, e.clientX + 14)}px`; tip.style.top = `${e.clientY + 14}px`; tip.hidden = false;
  };
  const hideTip = () => { tip.hidden = true; };

  // ---------- pointer: open the book, turn pages, touch the pop-ups ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // a hit only counts where something is really there: not on a hidden card, not on the clear part of a cut-out
  const shown = (o: THREE.Object3D | null) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const opaque = (h: THREE.Intersection) => {
    const m = (h.object as THREE.Mesh).material;
    const mat = (Array.isArray(m) ? m[h.face?.materialIndex ?? 0] : m) as THREE.MeshStandardMaterial;
    const img = mat?.map?.image as HTMLCanvasElement | undefined;
    if (!mat?.alphaTest || !img || !h.uv || !(img instanceof HTMLCanvasElement)) return true;
    const x = Math.min(img.width - 1, Math.floor(h.uv.x * img.width)), y = Math.min(img.height - 1, Math.floor((1 - h.uv.y) * img.height));
    return img.getContext('2d')!.getImageData(x, y, 1, 1).data[3] > 128;
  };
  const pick = (e: PointerEvent) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(book.group, true).find((h) => shown(h.object) && opaque(h));
  };
  const layerOf = (o: THREE.Object3D | null) => { while (o) { if (o.userData.layer) return o.userData.layer; o = o.parent; } return null; };
  canvas.addEventListener('pointerup', (e) => {
    if (!rig.wasClick) return;
    const h = pick(e);
    if (!h) { if (focused) { focused = false; rig.set(shotFor(book.spread)); } return; }
    const layer = layerOf(h.object);
    if (focused && !layer?.onClick) { focused = false; rig.set(shotFor(book.spread)); return; }
    if (layer && book.spread > 0) {
      const sc = scenes.find((x) => x.layers.includes(layer));
      sc?.poke(layer);
      if (layer.onClick) { layer.onClick(); stage.invalidate(); return; }
      if (layer.info?.spread !== undefined) { hideTip(); go(layer.info.spread); return; }
      return;
    }
    if (focused) { focused = false; rig.set(shotFor(book.spread)); return; }
    if (book.spread === 0) { go(1); return; }
    // on a spread with a scene, the pages are the stage: clicks are for the scene, not for turning
    if (scenes.some((x) => x.spread === book.spread)) return;
    go(book.spread + (book.side(h.point) > 0 ? 1 : -1));
  });
  let over: unknown = null;
  canvas.addEventListener('pointermove', (e) => {
    const h = pick(e);
    const layer = h ? layerOf(h.object) : null;
    canvas.style.cursor = layer?.onClick || layer?.info ? 'pointer' : h && book.spread === 0 ? 'pointer' : 'grab';
    if (layer?.info) showTip(layer.info, e); else hideTip();
    if (layer && layer !== over && !reduce.matches) {
      const sc = scenes.find((x) => x.layers.includes(layer));
      sc?.poke(layer);
    }
    over = layer;
    const isBook = !!h;
    if (book.spread === 0) book.peek(isBook);
  });

  const aim = new THREE.Vector3();
  stage.onFrame((dt) => {
    let moving = book.update(dt);
    for (const sc of scenes) if (sc.update(dt)) moving = true;
    const typing = !reduce.matches && book.spread === 1 && home.scene.open > 0.98;
    if (home.tick(dt, typing)) moving = true;
    if (map.tick(dt)) moving = true;
    const o = book.openness;
    aim.set(lerp(W / 2, 0, o), 0, 0);
    if (lighting.update(dt, aim)) moving = true;
    if (rig.update(dt)) moving = true;
    return moving;
  });
  show();
  stage.start();
  requestAnimationFrame(() => $('load').classList.add('gone'));
}

main();
