import { REGIONS } from "@/data/places";
import { INDIA_ASPECT, indiaPath, project } from "@/lib/geo";
import styles from "./page.module.css";

// Phase 1: the flat paper map with the three region pins.
// Phase 2 replaces this with the folding 3D map (React Three Fiber).
const W = 1000;
const H = Math.round(W / INDIA_ASPECT);
const PAD = 48;

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <p className={styles.name}>Lakshya Porwal</p>
        <p className={styles.meta}>Software engineer · Indore</p>
      </header>

      <figure className={styles.map}>
        <svg viewBox={`${-PAD} ${-PAD} ${W + 2 * PAD} ${H + 2 * PAD}`} role="img" aria-label="Map of India with three places: Home in Madhya Pradesh, the Himalayas, and Bengaluru">
          <rect x={-PAD} y={-PAD} width={W + 2 * PAD} height={H + 2 * PAD} fill="var(--paper)" rx="12" />
          <path d={indiaPath(W)} fill="var(--land)" stroke="var(--espresso)" strokeWidth="2" strokeLinejoin="round" />
          {REGIONS.map((r) => {
            const [x, y] = project(r.anchor, W);
            return (
              <g key={r.id}>
                <circle cx={x} cy={y} r="11" fill="var(--chai)" stroke="var(--espresso)" strokeWidth="2.5" />
                <text x={x + 20} y={y + 8} className={styles.pinLabel}>
                  {r.name}
                </text>
              </g>
            );
          })}
        </svg>
        <figcaption className={styles.caption}>
          Prototype. The folding 3D map arrives in the next build phase.
        </figcaption>
      </figure>
    </main>
  );
}
