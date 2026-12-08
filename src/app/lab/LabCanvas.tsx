"use client";

import { useEffect, useRef } from "react";
import type { Light } from "@/scene/palette";
import { renderFlat } from "@/scene/render";
import { SCENES } from "@/scene/scenes";

/** Draws a scene flat, and keeps redrawing it if any layer moves. */
export default function LabCanvas({ sceneId, light, animate = false }: { sceneId: string; light: Light; animate?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = SCENES[sceneId];
  useEffect(() => {
    let alive = true;
    let raf = 0;
    const t0 = performance.now();
    Promise.all([document.fonts.load("700 20px Caveat"), document.fonts.load("600 12px 'Plus Jakarta Sans Variable'")]).then(() => {
      const draw = () => {
        if (!alive || !host.current) return;
        const c = renderFlat(scene, light, 2, (performance.now() - t0) / 1000);
        c.style.width = "100%";
        c.style.height = "auto";
        host.current.replaceChildren(c);
        if (animate) raf = requestAnimationFrame(draw);
      };
      draw();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [scene, light, animate]);
  return <div ref={host} style={{ aspectRatio: "4 / 3" }} />;
}
