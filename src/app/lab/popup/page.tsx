import type { Metadata } from "next";
import PopupLab from "./PopupLab";

export const metadata: Metadata = { title: "Pop-up lab", robots: { index: false } };

export default function Page() {
  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>
      <h1 style={{ fontSize: 16, margin: "0 0 12px" }}>Pop-up lab · home-desk</h1>
      <PopupLab />
    </main>
  );
}
