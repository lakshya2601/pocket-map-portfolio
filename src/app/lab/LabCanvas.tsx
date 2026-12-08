"use client";

import { useEffect, useRef } from "react";
import type { Light } from "@/scene/palette";
import { renderFlat, type Scene } from "@/scene/render";

export default function LabCanvas({ scene, light }: { scene: Scene; light: Light }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([document.fonts.load("700 20px Caveat"), document.fonts.load("600 12px 'Plus Jakarta Sans Variable'")]).then(() => {
      if (!alive || !host.current) return;
      const c = renderFlat(scene, light, 2);
      c.style.width = "100%";
      c.style.height = "auto";
      host.current.replaceChildren(c);
    });
    return () => {
      alive = false;
    };
  }, [scene, light]);
  return <div ref={host} style={{ aspectRatio: "4 / 3" }} />;
}
