import Link from "next/link";
import { Tobi } from "@/components/Tobi";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={`wrap ${styles.hero}`}>
      <div className={styles.copy}>
        <h1 className={styles.title}>she&apos;s the happiest when she gets flowers</h1>
        <p className={styles.lede}>
          A little flower studio made by one person for one person. Make the bouquet, give it
          to her, and keep it in a garden that grows with every one.
        </p>
        <p className={`hand ${styles.steps}`}>
          make <span aria-hidden="true">·</span> give <span aria-hidden="true">·</span> remember
        </p>
        <div className={styles.actions}>
          <Link href="/studio" className="pill primary">
            Make a bouquet
          </Link>
          <Link href="/flowers" className="pill">
            See the flowers
          </Link>
        </div>
      </div>
      <div className={styles.tobi}>
        <Tobi size={360} />
        <p className={`hand ${styles.caption}`}>Tobi is warming up the workbench.</p>
      </div>
    </main>
  );
}
