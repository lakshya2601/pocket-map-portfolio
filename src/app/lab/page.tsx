import type { Metadata } from "next";
import { LIGHTS } from "@/scene/palette";
import { homeDesk } from "@/scene/scenes/home-desk";
import LabCanvas from "./LabCanvas";

// A work page for checking scenes in all four lights. Not linked from the site.
export const metadata: Metadata = { title: "Scene lab", robots: { index: false } };

export default function Lab() {
  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>
      <h1 style={{ fontSize: 16, margin: "0 0 16px" }}>Scene lab · {homeDesk.id}</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 20 }}>
        {LIGHTS.map((l) => (
          <figure key={l} style={{ margin: 0 }}>
            <LabCanvas scene={homeDesk} light={l} />
            <figcaption style={{ fontSize: 13, color: "var(--text-2)", marginTop: 6 }}>{l}</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
