"use client";

import { CATALOG } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import { FlowerSticker } from "../ui/FlowerSticker";
import styles from "./Studio.module.css";

export const DRAG_TYPE = "application/x-happiest-flower";

/** The flower buckets under the mat: tap one, or drag it onto the mat. */
export function Buckets({
  counts,
  onAdd,
  favourites = [],
  avoid = [],
}: {
  counts: Record<string, number>;
  onAdd: (flowerId: string) => void;
  /** From her profile: marked with a heart, or faded as not for her. */
  favourites?: readonly string[];
  avoid?: readonly string[];
}) {
  return (
    <section className={`paper kraft ${styles.shelf}`} aria-labelledby="buckets-title">
      <span className="tape mint" />
      <div className={styles.shelfHead}>
        <h2 id="buckets-title" className="torn">
          the flower buckets
        </h2>
        <p className={`hand ${styles.shelfNote}`}>tap to add one, or drag it onto the mat</p>
      </div>
      <ul className={styles.buckets}>
        {CATALOG.map((f, i) => {
          const n = counts[f.id] ?? 0;
          const fav = favourites.includes(f.id);
          const no = avoid.includes(f.id);
          return (
            <li key={f.id}>
              <button
                type="button"
                className={`${styles.bucket} ${no ? styles.notForHer : ""}`}
                style={{ "--tilt": `${(i % 3) - 1}deg` } as React.CSSProperties}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_TYPE, f.id);
                  e.dataTransfer.setData("text/plain", f.name);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => onAdd(f.id)}
                aria-label={`Add a ${f.name.toLowerCase()}${fav ? ", one of her favourites" : no ? ", not for her" : ""}${n ? `, ${n} in the bouquet` : ""}`}
              >
                <span className={styles.bunch} aria-hidden="true">
                  <span className={styles.back}>
                    <FlowerSticker
                      spec={f}
                      main={hexOf(f.defaults.detail as ColourKey)}
                      detail={hexOf(f.defaults.main as ColourKey)}
                      size={44}
                    />
                  </span>
                  <FlowerSticker
                    spec={f}
                    main={hexOf(f.defaults.main as ColourKey)}
                    detail={hexOf(f.defaults.detail as ColourKey)}
                    size={60}
                  />
                </span>
                <span className={styles.pail} aria-hidden="true" />
                <span className={`type ${styles.bucketLabel}`}>{f.name.toLowerCase()}</span>
                {n > 0 && <span className={styles.badge}>{n}</span>}
                {fav && (
                  <span className={styles.favHeart} aria-hidden="true">
                    ♥
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
