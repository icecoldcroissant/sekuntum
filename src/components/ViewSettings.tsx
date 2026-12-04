"use client";

import { useEffect, useRef, useState } from "react";
import { look as lookPref, LOOKS, quality as qualityPref, QUALITIES } from "@/lib/prefs";
import { sound } from "@/lib/sound";
import styles from "./ViewSettings.module.css";

/** Fresh flowers or pipe cleaners: one switch, remembered everywhere. */
export function LookSwitch({ className = "", iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const look = lookPref.use();
  return (
    <div className={`${styles.switch} ${className}`} role="group" aria-label="How the flowers look">
      {LOOKS.map((l) => (
        <button
          key={l.id}
          type="button"
          aria-pressed={look === l.id}
          aria-label={iconOnly ? l.label : undefined}
          title={iconOnly ? l.label : undefined}
          className={iconOnly ? styles.iconOnly : undefined}
          onClick={() => {
            if (look === l.id) return;
            lookPref.set(l.id);
            sound.rustle();
          }}
        >
          {l.id === "fresh" ? <FreshIcon /> : <PipeIcon />}
          {!iconOnly && (
            <>
              <span className={styles.long}>{l.label}</span>
              <span className={styles.short}>{l.short}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}

/** How sharp the 3D is drawn. */
export function QualityPicker({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const q = qualityPref.use();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const current = QUALITIES.find((x) => x.id === q)!;

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box} className={`${styles.quality} ${className}`}>
      <button
        type="button"
        className={`tag small ${compact ? styles.iconTag : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`3D quality: ${current.label}`}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
          <circle cx="16" cy="7" r="2.2" />
          <circle cx="10" cy="17" r="2.2" />
        </svg>
        {!compact && <span>Quality: {current.label}</span>}
      </button>
      {open && (
        <div className={`paper ${styles.menu}`} role="radiogroup" aria-label="3D quality">
          <p className="type">3D quality</p>
          {QUALITIES.map((x) => (
            <label key={x.id} className={styles.option}>
              <input
                type="radio"
                name="quality"
                checked={q === x.id}
                onChange={() => {
                  qualityPref.set(x.id);
                  setOpen(false);
                }}
              />
              <span>
                <b>{x.label}</b>
                <small>{x.note}</small>
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function FreshIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M12 3c2.5 2.6 2.5 6 0 8.5C9.5 9 9.5 5.6 12 3z" fill="currentColor" />
      <path d="M12 11.5c3.4-1.1 6.4.4 7.5 3.6-3.4 1.1-6.4-.4-7.5-3.6zM12 11.5c-3.4-1.1-6.4.4-7.5 3.6 3.4 1.1 6.4-.4 7.5-3.6z" fill="currentColor" opacity="0.7" />
      <path d="M12 11.5V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function PipeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M12 21v-8M12 13c-3-1-5-4-3-7s5 0 3 3M12 13c3-1 5-4 3-7s-5 0-3 3" strokeDasharray="1.5 2.2" />
    </svg>
  );
}
