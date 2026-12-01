import type { ReactNode } from "react";
import styles from "./CuttingMat.module.css";

/** The green self-healing cutting mat every 3D view sits on, with rulers. */
export function CuttingMat({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`${styles.mat} ${className}`}>
      <div className={styles.rulerTop} aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => (
          <span key={i} style={{ left: 40 + i * 60 }}>
            {i}
          </span>
        ))}
      </div>
      <div className={styles.rulerLeft} aria-hidden="true">
        {Array.from({ length: 20 }, (_, i) => (
          <span key={i} style={{ top: 40 + i * 60 }}>
            {i}
          </span>
        ))}
      </div>
      <svg className={styles.diagonals} aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 100">
        <line x1="0" y1="100" x2="100" y2="0" />
        <line x1="0" y1="60" x2="60" y2="0" />
        <line x1="40" y1="100" x2="100" y2="40" />
      </svg>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
