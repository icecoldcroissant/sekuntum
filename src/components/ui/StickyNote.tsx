"use client";

import styles from "./StickyNote.module.css";

/** Little messages appear as a sticky note at the bottom of the screen. */
export function StickyNote({ message }: { message: string }) {
  return (
    <div className={`${styles.note} ${message ? styles.show : ""}`} role="status" aria-live="polite">
      <span className="hand">{message}</span>
    </div>
  );
}
