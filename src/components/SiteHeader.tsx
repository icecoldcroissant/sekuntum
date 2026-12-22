import Link from "next/link";
import { AccountChip } from "./AccountChip";
import { SoundToggle } from "./SoundToggle";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles.bar}>
      <div className={`wrap ${styles.inner}`}>
        <Link href="/" className={styles.mark} aria-label="happiest, home">
          <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true" className="sticker">
            <circle cx="32" cy="32" r="30" fill="#fff" />
            <g fill="#EE91B3" stroke="#B8325F" strokeWidth="2">
              <ellipse cx="32" cy="18" rx="8" ry="11" />
              <ellipse cx="32" cy="18" rx="8" ry="11" transform="rotate(72 32 32)" />
              <ellipse cx="32" cy="18" rx="8" ry="11" transform="rotate(144 32 32)" />
              <ellipse cx="32" cy="18" rx="8" ry="11" transform="rotate(216 32 32)" />
              <ellipse cx="32" cy="18" rx="8" ry="11" transform="rotate(288 32 32)" />
            </g>
            <circle cx="32" cy="32" r="7" fill="#A3172E" />
          </svg>
          <span className={styles.word}>happiest</span>
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          <Link href="/studio" className={styles.tab}>
            studio
          </Link>
          <Link href="/flowers" className={`${styles.tab} ${styles.tab2}`}>
            flowers
          </Link>
          <Link href="/her" className={`${styles.tab} ${styles.tab3}`}>
            her
          </Link>
        </nav>
        <div className={styles.tools}>
          <SoundToggle />
          <AccountChip />
        </div>
      </div>
    </header>
  );
}
