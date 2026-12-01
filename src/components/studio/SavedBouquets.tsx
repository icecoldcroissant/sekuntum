"use client";

import { useState } from "react";
import { signature } from "@/bouquet/schema";
import { store, type SavedBouquet } from "@/bouquet/store";
import { summarise } from "@/bouquet/summary";
import { FLOWER_COLOURS, hexOf, type ColourKey } from "@/flowers/palette";
import styles from "./Studio.module.css";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function SavedBouquets({
  saved,
  openId,
  onOpen,
  onToast,
}: {
  saved: readonly SavedBouquet[];
  openId: string | null;
  onOpen: (s: SavedBouquet) => void;
  onToast: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const given = saved.filter((s) => s.givenOn).length;
  const mixes = new Set(saved.map((s) => signature(s.bouquet))).size;

  return (
    <section className={styles.saved} aria-labelledby="saved-title">
      <div className="wrap">
        <div className={styles.savedHead}>
          <h2 id="saved-title">Saved bouquets</h2>
          <p className={styles.note}>
            {saved.length === 0
              ? "Nothing saved yet. Save a bouquet you like and it shows up here. Saved bouquets stay in this browser for now."
              : `${saved.length} saved, ${given} given, ${mixes} different mixes. Surprise me won't repeat a mix you've saved.`}
          </p>
        </div>
        <ul className={styles.savedGrid}>
          {saved.map((s) => {
            const colours = [...new Set(s.bouquet.stems.map((x) => x.main as ColourKey))];
            return (
              <li key={s.id} className={`${styles.savedCard} ${s.id === openId ? styles.current : ""}`}>
                <h3>{s.bouquet.name || "Untitled bouquet"}</h3>
                <p className={styles.meta}>
                  Saved {date(s.createdAt)}
                  {s.givenOn && <span className={styles.given}> · Given {date(s.givenOn)}</span>}
                </p>
                <div className={styles.dots}>
                  {colours.map((c) => (
                    <span key={c} className={styles.dot} style={{ background: hexOf(c) }} title={FLOWER_COLOURS[c].name} />
                  ))}
                </div>
                <p className={styles.meta}>{summarise(s.bouquet)}</p>
                <div className={styles.cardActions}>
                  <button type="button" className="pill" onClick={() => onOpen(s)}>
                    Open
                  </button>
                  <button
                    type="button"
                    className="pill"
                    onClick={() =>
                      store
                        .setGiven(s.id, s.givenOn ? null : new Date().toISOString())
                        .then(() => onToast(s.givenOn ? "Unmarked" : "Marked as given today"))
                    }
                  >
                    {s.givenOn ? "Not given" : "Given today"}
                  </button>
                  <button
                    type="button"
                    className="pill"
                    onClick={() => {
                      if (confirming !== s.id) return setConfirming(s.id);
                      setConfirming(null);
                      store.remove(s.id).then(() => onToast("Deleted"));
                    }}
                    onBlur={() => setConfirming((c) => (c === s.id ? null : c))}
                  >
                    {confirming === s.id ? "Confirm delete" : "Delete"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
