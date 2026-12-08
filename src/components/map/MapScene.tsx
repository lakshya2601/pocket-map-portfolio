"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { REGIONS, type RegionId } from "@/data/places";
import {
  PIN_H,
  PIN_W,
  TEX_H,
  TEX_W,
  makeBackTexture,
  makeCoverTexture,
  makeMapTexture,
  makePinTexture,
  panelTexture,
  sheetPx,
} from "./textures";

// World units: the open sheet is SW wide; one panel is PW.
const SW = 3.6;
const U = SW / TEX_W;
const SD = TEX_H * U;
const PW = SW / 3;
const PIN_SIZE = 0.46;

// Camera: C0 looks down at the folded map, C1 is the low front view of the open map.
const C0 = { pos: new THREE.Vector3(0, 7.4, 1.6), look: new THREE.Vector3(0, 0, 0.05) };
const C1 = { pos: new THREE.Vector3(0, 4.3, 4.9), look: new THREE.Vector3(0, 0, 0.25) };

/** Animated values, written by GSAP and read every frame. */
interface Motion {
  left: number; // fold angle of the left panel: -PI folded, 0 open
  right: number; // fold angle of the right panel: PI folded, 0 open
  cam: number; // 0 = C0, 1 = C1
  pins: number[]; // 0 = lying flat, 1 = standing
}

type Textures = {
  panels: [THREE.Texture, THREE.Texture, THREE.Texture];
  cover: THREE.Texture;
  back: THREE.Texture;
  pins: Record<RegionId, THREE.Texture>;
};

async function loadTextures(): Promise<Textures> {
  await Promise.all([
    document.fonts.load("700 72px Caveat"),
    document.fonts.load("600 26px 'Plus Jakarta Sans Variable'"),
  ]);
  const full = makeMapTexture();
  const pins = {} as Record<RegionId, THREE.Texture>;
  for (const r of REGIONS) pins[r.id] = makePinTexture(r);
  return {
    panels: [panelTexture(full, 0), panelTexture(full, 1), panelTexture(full, 2)],
    cover: makeCoverTexture(),
    back: makeBackTexture(),
    pins,
  };
}

function Panel({ map, back }: { map: THREE.Texture; back?: THREE.Texture }) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[PW * 1.006, SD]} />
        <meshLambertMaterial map={map} />
      </mesh>
      {back && (
        <mesh rotation={[Math.PI / 2, 0, Math.PI]} castShadow>
          <planeGeometry args={[PW, SD]} />
          <meshLambertMaterial map={back} />
        </mesh>
      )}
    </>
  );
}

function Pin({
  texture,
  at,
  index,
  motion,
  active,
  onSelect,
}: {
  texture: THREE.Texture;
  at: readonly [number, number];
  index: number;
  motion: React.RefObject<Motion>;
  active: boolean;
  onSelect: () => void;
}) {
  const hinge = useRef<THREE.Group>(null);
  const foot = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const h = (PIN_SIZE * PIN_H) / PIN_W;
  const [px, py] = sheetPx(at);
  const geom = useMemo(() => new THREE.PlaneGeometry(PIN_SIZE, h).translate(0, h / 2, 0), [h]);
  // The pin's shadow follows its card-and-stick shape, not its rectangle.
  const depthMat = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.5 }), [texture]);

  useFrame(() => {
    const g = hinge.current;
    if (!g) return;
    const t = motion.current.pins[index] ?? 0;
    g.rotation.x = -Math.PI / 2 + (Math.PI / 2) * t;
    const s = THREE.MathUtils.lerp(g.scale.x, hover || active ? 1.12 : 1, 0.18);
    g.scale.setScalar(s);
    g.visible = t > 0.001;
    if (foot.current) foot.current.visible = t > 0.001;
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover(true);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    setHover(false);
    document.body.style.cursor = "";
  };

  return (
    <group position={[px * U - SW / 2, 0.012, py * U - SD / 2]}>
      <mesh ref={foot} visible={false} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <circleGeometry args={[0.06, 24]} />
        <meshBasicMaterial color="#5b3420" transparent opacity={0.35} />
      </mesh>
      <group ref={hinge}>
        <mesh
          geometry={geom}
          castShadow
          customDepthMaterial={depthMat}
          onPointerOver={over}
          onPointerOut={out}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          <meshLambertMaterial map={texture} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

function Rig({ motion }: { motion: React.RefObject<Motion> }) {
  const { camera, size } = useThree();
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = motion.current.cam;
    // Pull back on portrait screens so the open map fits the width.
    const aspect = size.width / size.height;
    const k = THREE.MathUtils.clamp(1.25 / aspect, 1, 2.3);
    look.lerpVectors(C0.look, C1.look, t);
    pos.lerpVectors(C0.pos, C1.pos, t).sub(look).multiplyScalar(k).add(look);
    camera.position.copy(pos);
    camera.lookAt(look);
  });
  return null;
}

function FoldingMap({
  tex,
  motion,
  active,
  onSelect,
}: {
  tex: Textures;
  motion: React.RefObject<Motion>;
  active: RegionId | null;
  onSelect: (id: RegionId) => void;
}) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  useFrame(() => {
    if (left.current) left.current.rotation.z = motion.current.left;
    if (right.current) right.current.rotation.z = motion.current.right;
  });
  return (
    <group>
      {/* Middle panel stays on the desk */}
      <Panel map={tex.panels[1]} />
      {/* Right panel folds first, so it sits underneath */}
      <group ref={right} position={[PW / 2, 0.004, 0]}>
        <group position={[PW / 2, 0, 0]}>
          <Panel map={tex.panels[2]} back={tex.back} />
        </group>
      </group>
      {/* Left panel folds last; its back is the cover */}
      <group ref={left} position={[-PW / 2, 0.008, 0]}>
        <group position={[-PW / 2, 0, 0]}>
          <Panel map={tex.panels[0]} back={tex.cover} />
        </group>
      </group>
      {REGIONS.map((r, i) => (
        <Pin
          key={r.id}
          texture={tex.pins[r.id]}
          at={r.anchor}
          index={i}
          motion={motion}
          active={active === r.id}
          onSelect={() => onSelect(r.id)}
        />
      ))}
    </group>
  );
}

export interface MapSceneProps {
  active: RegionId | null;
  onSelect: (id: RegionId) => void;
  onOpened: () => void;
}

export default function MapScene({ active, onSelect, onOpened }: MapSceneProps) {
  const [tex, setTex] = useState<Textures | null>(null);
  const motion = useRef<Motion>({ left: -Math.PI, right: Math.PI, cam: 0, pins: REGIONS.map(() => 0) });
  const tl = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    let alive = true;
    loadTextures().then((t) => alive && setTex(t));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!tex) return;
    const m = motion.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = gsap.timeline({ delay: 1, paused: true, onComplete: onOpened });
    t.to(m, { left: 0, duration: 1.1, ease: "back.out(1.1)" })
      .to(m, { right: 0, duration: 1.1, ease: "back.out(1.1)" }, "-=0.75")
      .to(m, { cam: 1, duration: 1.6, ease: "power2.inOut" }, "-=0.9");
    REGIONS.forEach((_, i) => {
      const p = { v: 0 };
      t.to(
        p,
        {
          v: 1,
          duration: 0.7,
          ease: "back.out(2.2)",
          onUpdate: () => {
            m.pins[i] = p.v;
          },
        },
        `-=${i === 0 ? 0.3 : 0.55}`,
      );
    });
    tl.current = t;
    if (reduce) t.progress(1);
    else t.play();
    return () => {
      t.kill();
    };
  }, [tex, onOpened]);

  return (
    <Canvas
      shadows
      flat
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.1, far: 60, position: C0.pos.toArray() }}
      gl={{ antialias: true, alpha: true }}
      onPointerDown={() => {
        // A tap during the intro skips straight to the open map.
        const t = tl.current;
        if (t && t.progress() < 1) t.progress(1);
      }}
      aria-label="Folded paper map of India that opens to show three places"
    >
      <ambientLight intensity={1.75} />
      <directionalLight
        position={[2.5, 7, 3.5]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
      <Rig motion={motion} />
      {tex && <FoldingMap tex={tex} motion={motion} active={active} onSelect={onSelect} />}
    </Canvas>
  );
}
