"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Light } from "@/scene/palette";
import { isAnimated, renderLayer, type LayerName, type Scene } from "@/scene/render";
import { SCENES } from "@/scene/scenes";

// A scene as a pop-up card: three paper layers hinged to a base, standing at
// different depths. World units: a layer is 4 × 3 (the scene's 400 × 300).
const LW = 4;
const LH = 3;
const DEPTH: Record<LayerName, number> = { back: -1.1, mid: -0.35, front: 0.45 };
const ORDER: LayerName[] = ["back", "mid", "front"];
const SCALE = 2; // canvas pixels per scene unit

const CAM_TOP = { pos: new THREE.Vector3(0, 8.5, 1.2), look: new THREE.Vector3(0, 0, -0.2) };
const CAM_FRONT = { pos: new THREE.Vector3(2.4, 2.9, 7.0), look: new THREE.Vector3(0, 1.2, -0.3) };

interface Motion {
  hinge: Record<LayerName, number>; // 0 = lying flat, 1 = standing
  cam: number;
}

interface LayerTex {
  name: LayerName;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  depthMat: THREE.MeshDepthMaterial;
  moving: boolean;
}

function makeLayers(scene: Scene, light: Light): LayerTex[] {
  return ORDER.map((name) => {
    const canvas = renderLayer(scene, name, light, SCALE, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    // Shadows follow the painted silhouette, not the rectangle.
    const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.5 });
    return { name, canvas, texture, depthMat, moving: isAnimated(scene.layers[name]) };
  });
}

function Layer({ tex, motion }: { tex: LayerTex; motion: React.RefObject<Motion> }) {
  const hinge = useRef<THREE.Group>(null);
  const geom = useMemo(() => new THREE.PlaneGeometry(LW, LH).translate(0, LH / 2, 0), []);
  useFrame(() => {
    const g = hinge.current;
    if (!g) return;
    const t = motion.current.hinge[tex.name];
    g.rotation.x = -Math.PI / 2 + (Math.PI / 2) * t;
    g.visible = t > 0.001;
  });
  return (
    <group position={[0, 0.002, DEPTH[tex.name]]}>
      <group ref={hinge}>
        <mesh geometry={geom} castShadow receiveShadow customDepthMaterial={tex.depthMat}>
          <meshLambertMaterial map={tex.texture} transparent alphaTest={0.02} depthWrite={tex.name === "back"} side={THREE.DoubleSide} />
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
    const k = THREE.MathUtils.clamp(1.3 / (size.width / size.height), 1, 2.2);
    look.lerpVectors(CAM_TOP.look, CAM_FRONT.look, t);
    pos.lerpVectors(CAM_TOP.pos, CAM_FRONT.pos, t).sub(look).multiplyScalar(k).add(look);
    camera.position.copy(pos);
    camera.lookAt(look);
  });
  return null;
}

/** Tells three.js to re-upload a canvas texture after it was repainted. */
function markDirty(t: THREE.Texture) {
  t.needsUpdate = true;
}

/** Repaints the moving layers about 30 times a second. */
function Animator({ scene, light, layers }: { scene: Scene; light: Light; layers: LayerTex[] }) {
  const last = useRef(0);
  // Textures are three.js objects updated every frame, so they live in a ref.
  const live = useRef(layers);
  useEffect(() => {
    live.current = layers;
  }, [layers]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (t - last.current < 1 / 30) return;
    last.current = t;
    for (const l of live.current) {
      if (!l.moving) continue;
      renderLayer(scene, l.name, light, SCALE, t, l.canvas);
      markDirty(l.texture);
    }
  });
  return null;
}

export interface PopupSceneProps {
  sceneId: string;
  light: Light;
  /** change this number to replay the opening */
  play?: number;
}

export default function PopupScene({ sceneId, light, play = 0 }: PopupSceneProps) {
  const scene = SCENES[sceneId];
  const layers = useMemo(() => makeLayers(scene, light), [scene, light]);
  const motion = useRef<Motion>({ hinge: { back: 0, mid: 0, front: 0 }, cam: 0 });

  useEffect(() => () => layers.forEach((l) => (l.texture.dispose(), l.depthMat.dispose())), [layers]);

  useEffect(() => {
    const m = motion.current;
    m.hinge = { back: 0, mid: 0, front: 0 };
    m.cam = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tl = gsap.timeline({ delay: 0.3 });
    tl.to(m, { cam: 1, duration: 1.5, ease: "power2.inOut" }, 0);
    ORDER.forEach((name, i) => {
      tl.to(m.hinge, { [name]: 1, duration: 0.9, ease: "back.out(1.6)" }, 0.25 + i * 0.18);
    });
    if (reduce) tl.progress(1);
    return () => {
      tl.kill();
    };
  }, [play]);

  return (
    <Canvas shadows dpr={[1, 2]} flat camera={{ fov: 30, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={1.5} />
      <directionalLight
        position={[3, 6, 5]}
        intensity={1.0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      {/* The paper base the layers are hinged to */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0.2]}>
        <planeGeometry args={[LW + 0.8, 3.4]} />
        <meshLambertMaterial color="#e9dcc0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
      <Rig motion={motion} />
      <Animator scene={scene} light={light} layers={layers} />
      {layers.map((l) => (
        <Layer key={`${l.name}-${light}`} tex={l} motion={motion} />
      ))}
    </Canvas>
  );
}
