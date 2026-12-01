import Link from "next/link";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles.bar}>
      <div className={`wrap ${styles.inner}`}>
        <Link href="/" className={styles.mark}>
          happiest
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          <Link href="/studio">Studio</Link>
          <Link href="/flowers">The flowers</Link>
        </nav>
      </div>
    </header>
  );
}
