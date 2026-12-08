"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { LIGHTS, type Light } from "@/scene/palette";

const PopupScene = dynamic(() => import("@/components/popup/PopupScene"), { ssr: false });

const btn = (on: boolean) =>
  ({
    minHeight: 44,
    padding: "0 16px",
    borderRadius: 999,
    border: "1.5px solid var(--espresso)",
    background: on ? "var(--espresso)" : "transparent",
    color: on ? "var(--cream)" : "var(--espresso)",
    font: "600 14px var(--font-sans)",
    cursor: "pointer",
  }) as const;

export default function PopupLab() {
  const [light, setLight] = useState<Light>("midday");
  const [play, setPlay] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    Promise.all([document.fonts.load("700 20px Caveat"), document.fonts.load("600 12px 'Plus Jakarta Sans Variable'")]).then(() => setFontsReady(true));
  }, []);
  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {LIGHTS.map((l) => (
          <button key={l} style={btn(l === light)} onClick={() => setLight(l)}>
            {l}
          </button>
        ))}
        <button style={btn(false)} onClick={() => setPlay((p) => p + 1)}>
          Replay
        </button>
      </div>
      <div style={{ height: "min(70vh, 640px)", minHeight: 420 }}>{fontsReady && <PopupScene sceneId="home-desk" light={light} play={play} />}</div>
    </>
  );
}
