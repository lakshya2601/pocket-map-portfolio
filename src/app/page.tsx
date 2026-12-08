import MapHero from "@/components/map/MapHero";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main>
      <header className={styles.top}>
        <p className={styles.name}>Lakshya Porwal</p>
        <p className={styles.meta}>Software engineer · Indore</p>
      </header>
      <MapHero />
    </main>
  );
}
