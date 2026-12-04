"use client";

import styles from "./TobiPeek.module.css";

/*
 * Tobi peeking over the top edge of a card, with a speech bubble.
 * Put it inside a positioned element; it sits on that element's top edge.
 */

const RED = "#A3172E";
const INK = "#231C20";

export type TobiMood = "happy" | "wow" | "wink";

export function TobiPeek({
  say,
  mood = "happy",
  side = "right",
  className = "",
  live = true,
}: {
  say?: string | null;
  mood?: TobiMood;
  side?: "left" | "right";
  className?: string;
  /** Announce what Tobi says to screen readers (only one Tobi on a page should). */
  live?: boolean;
}) {
  return (
    <div className={`${styles.peek} ${styles[side]} ${className}`} aria-live={live ? "polite" : undefined} aria-hidden={live ? undefined : true}>
      {say && (
        <p key={say} className={`hand ${styles.bubble}`}>
          {say}
        </p>
      )}
      <svg viewBox="0 0 140 96" width="112" height="77" className={styles.tobi} role="img" aria-label="Tobi the octopus">
        <ellipse cx="70" cy="98" rx="56" ry="58" fill={RED} />
        <ellipse cx="70" cy="98" rx="56" ry="58" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="7" strokeDasharray="1 7" strokeLinecap="round" />
        <ellipse cx="50" cy="52" rx="13" ry="7" fill="rgba(255,255,255,.28)" transform="rotate(-25 50 52)" />
        {mood === "wink" ? (
          <path d="M42 70 Q52 63 60 70" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <ellipse cx="51" cy="70" rx="8.5" ry="10" fill={INK} />
            <circle cx="54" cy="66" r="3" fill="#fff" />
          </>
        )}
        <ellipse cx="89" cy="70" rx="8.5" ry="10" fill={INK} />
        <circle cx="92" cy="66" r="3" fill="#fff" />
        <ellipse cx="34" cy="86" rx="9" ry="5" fill="#F7A9C2" />
        <ellipse cx="106" cy="86" rx="9" ry="5" fill="#F7A9C2" />
        {mood === "wow" ? (
          <ellipse cx="70" cy="88" rx="5" ry="6" fill={INK} />
        ) : (
          <path d="M62 86 Q70 94 78 86" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        )}
        <path d="M22 96 C16 84 26 76 32 84 C34 88 30 92 28 96" stroke={INK} strokeWidth="9" strokeLinecap="round" fill="none" />
        <path d="M118 96 C124 84 114 76 108 84 C106 88 110 92 112 96" stroke={RED} strokeWidth="9" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}
