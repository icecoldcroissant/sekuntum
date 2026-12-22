"use client";

import { useState } from "react";
import { signature } from "@/bouquet/schema";
import { moveBrowserBouquetsToAccount, store, useStoreStatus, type SavedBouquet } from "@/bouquet/store";
import { summarise } from "@/bouquet/summary";
import { GivenSheet } from "../her/GivenSheet";
import { BouquetSticker } from "../ui/BouquetSticker";
import styles from "./Studio.module.css";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const short = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const BACKS = ["#fde4ea", "#dff0e8", "#fff1cf", "#e6eefb"];

export function SavedBouquets({
  saved,
  openId,
  onOpen,
  onNote,
}: {
  saved: readonly SavedBouquet[];
  openId: string | null;
  onOpen: (s: SavedBouquet) => void;
  onNote: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [giving, setGiving] = useState<string | null>(null);
  const givingEntry = saved.find((s) => s.id === giving) ?? null;
  const [moving, setMoving] = useState(false);
  const status = useStoreStatus();
  const given = saved.filter((s) => s.given).length;
  const mixes = new Set(saved.map((s) => signature(s.bouquet))).size;

  const where =
    status.mode === "account"
      ? status.loading
        ? "Fetching your bouquets…"
        : status.error
          ? `Couldn't reach your saved bouquets: ${status.error}`
          : "Saved to your account, on every device."
      : "Saved in this browser. Sign in at the top to keep them on every device.";

  return (
    <section className={styles.cork} aria-labelledby="saved-title">
      <div className="wrap">
        <div className={styles.corkHead}>
          <h2 id="saved-title" className="torn">
            saved bouquets
          </h2>
          <p className={`type ${styles.corkMeta}`}>
            {saved.length} saved · {given} given · {mixes} different {mixes === 1 ? "mix" : "mixes"}
          </p>
          <p className={`hand ${styles.corkWhere}`}>{where}</p>
        </div>

        {status.mode === "account" && status.inBrowser > 0 && (
          <div className={`paper ${styles.move}`}>
            <span className="tape butter" />
            <p>
              {status.inBrowser} {status.inBrowser === 1 ? "bouquet is" : "bouquets are"} still only in this browser.
            </p>
            <button
              type="button"
              className="tag red small"
              onClick={async () => {
                if (moving) return;
                setMoving(true);
                try {
                  const n = await moveBrowserBouquetsToAccount();
                  onNote(`Moved ${n} to your account`);
                } catch (e) {
                  onNote(`Couldn't move them: ${(e as Error).message}`);
                } finally {
                  setMoving(false);
                }
              }}
            >
              {moving ? "Moving…" : "Move them to my account"}
            </button>
          </div>
        )}

        {saved.length === 0 ? (
          <p className={`hand ${styles.corkEmpty}`}>Nothing pinned up yet. Save a bouquet and it lands here.</p>
        ) : (
          <ul className={styles.polaroids}>
            {saved.map((s, i) => (
              <li
                key={s.id}
                className={`${styles.polaroid} ${s.id === openId ? styles.current : ""}`}
                style={{ "--tilt": `${[-2.5, 1.5, -1, 2.2][i % 4]}deg` } as React.CSSProperties}
              >
                <span className={styles.pin} aria-hidden="true" />
                <div className={styles.photo} style={{ background: BACKS[i % BACKS.length] }}>
                  <BouquetSticker bouquet={s.bouquet} size={150} />
                  {s.given && (
                    <span className={`type ${styles.stamp}`}>
                      given {short(s.given.on)}
                      {s.given.occasion ? ` · ${s.given.occasion.toLowerCase()}` : ""}
                    </span>
                  )}
                </div>
                <h3 className="hand">{s.bouquet.name || "Untitled bouquet"}</h3>
                <p className={`type ${styles.polaroidMeta}`}>saved {date(s.createdAt)}</p>
                <p className={styles.polaroidSummary}>{summarise(s.bouquet)}</p>
                <div className={styles.polaroidActions}>
                  <button type="button" className="tag small" onClick={() => onOpen(s)}>
                    Open
                  </button>
                  <button type="button" className="tag small kraft" onClick={() => setGiving(s.id)}>
                    {s.given ? "How it went" : "Given it"}
                  </button>
                  <button
                    type="button"
                    className="tag small"
                    onClick={() => {
                      if (confirming !== s.id) return setConfirming(s.id);
                      setConfirming(null);
                      store.remove(s.id).then(
                        () => onNote("Unpinned"),
                        (e: Error) => onNote(`Couldn't delete: ${e.message}`),
                      );
                    }}
                    onBlur={() => setConfirming((c) => (c === s.id ? null : c))}
                  >
                    {confirming === s.id ? "Sure?" : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {givingEntry && <GivenSheet entry={givingEntry} onClose={() => setGiving(null)} onNote={onNote} />}
    </section>
  );
}
