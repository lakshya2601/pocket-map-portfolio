import type { Metadata } from "next";
import Link from "next/link";
import { LIGHTS } from "@/scene/palette";
import LabCanvas from "./LabCanvas";

// A work page for checking scenes in all four lights. Not linked from the site.
export const metadata: Metadata = { title: "Scene lab", robots: { index: false } };

const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 20 } as const;
const cap = { fontSize: 13, color: "var(--text-2)", marginTop: 6 } as const;

export default function Lab() {
  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>
      <h1 style={{ fontSize: 16, margin: "0 0 4px" }}>Scene lab</h1>
      <p style={{ margin: "0 0 16px", fontSize: 13 }}>
        <Link href="/lab/popup">See the 3D pop-up →</Link>
      </p>
      <h2 style={{ fontSize: 14, margin: "8px 0" }}>home-desk</h2>
      <div style={grid}>
        {LIGHTS.map((l) => (
          <figure key={l} style={{ margin: 0 }}>
            <LabCanvas sceneId="home-desk" light={l} animate />
            <figcaption style={cap}>{l}</figcaption>
          </figure>
        ))}
      </div>
      <h2 style={{ fontSize: 14, margin: "24px 0 8px" }}>Prop kit</h2>
      <div style={grid}>
        <figure style={{ margin: 0 }}>
          <LabCanvas sceneId="kit-sheet" light="midday" animate />
          <figcaption style={cap}>midday</figcaption>
        </figure>
        <figure style={{ margin: 0 }}>
          <LabCanvas sceneId="kit-sheet" light="night" animate />
          <figcaption style={cap}>night</figcaption>
        </figure>
      </div>
    </main>
  );
}
