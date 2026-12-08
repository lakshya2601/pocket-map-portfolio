"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { REGIONS, STOPS, stopsIn, type RegionId } from "@/data/places";
import styles from "./MapHero.module.css";

// WebGL only runs in the browser, so the scene skips server rendering.
const MapScene = dynamic(() => import("./MapScene"), {
  ssr: false,
  loading: () => <div className={styles.loading} aria-hidden="true" />,
});

const LATEST = STOPS.find((s) => s.id === "neighbourhood-cafe")!;

export default function MapHero() {
  const [active, setActive] = useState<RegionId | null>(null);
  const [opened, setOpened] = useState(false);
  const onOpened = useCallback(() => setOpened(true), []);
  const region = REGIONS.find((r) => r.id === active);

  return (
    <section className={styles.hero} aria-label="Pocket map">
      <div className={styles.stage}>
        <MapScene active={active} onSelect={setActive} onOpened={onOpened} />
      </div>

      <p className={styles.seen}>
        Lakshya was last seen at <span className={styles.mark}>{LATEST.name}</span>, {LATEST.place}
        {opened && !region && <span className={styles.hint}> · tap a pin</span>}
      </p>

      {region && (
        <div className={styles.card} role="status">
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>{region.name}</h2>
            <button className={styles.close} onClick={() => setActive(null)} aria-label="Close">
              ×
            </button>
          </div>
          <p className={styles.cardState}>{region.state}</p>
          <p className={styles.cardBlurb}>{region.blurb}</p>
          <ul className={styles.stops}>
            {stopsIn(region.id).map((s) => (
              <li key={s.id}>
                <span>{s.name}</span>
                {s.when && <span className={styles.when}>{s.when}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
