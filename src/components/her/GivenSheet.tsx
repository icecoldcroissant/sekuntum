"use client";

import { useEffect, useRef, useState } from "react";
import { emptyGiven, OCCASIONS, today, type Given } from "@/bouquet/given";
import { removePhoto, savePhoto, shrinkPhoto, usePhotoUrl } from "@/bouquet/photos";
import { store, type SavedBouquet } from "@/bouquet/store";
import { sound } from "@/lib/sound";
import { BouquetSticker } from "../ui/BouquetSticker";
import styles from "./Her.module.css";

const HEART = "M12 21s-8-4.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 6.5-8 11-8 11z";
const REACTIONS = ["Not her thing", "It was okay", "She liked it", "She loved it", "Happiest ever"];

/** "Given it": when, what for, how she liked it, what it cost, and a photo of the real thing. */
export function GivenSheet({
  entry,
  onClose,
  onNote,
}: {
  entry: SavedBouquet;
  onClose: () => void;
  onNote: (message: string) => void;
}) {
  const [form, setForm] = useState<Given>(entry.given ?? emptyGiven());
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [dropPhoto, setDropPhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const saved = usePhotoUrl(dropPhoto ? null : (entry.given?.photo ?? null));
  const custom = form.occasion && !(OCCASIONS as readonly string[]).includes(form.occasion) ? form.occasion : "";
  const first = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Given>) => setForm((f) => ({ ...f, ...patch }));

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // focus the first field once, when the sheet opens; Escape closes it
  useEffect(() => {
    first.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setDropPhoto(false);
    } catch (e) {
      onNote((e as Error).message);
    }
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      let ref = form.photo;
      const old = entry.given?.photo ?? null;
      if (photo) ref = await savePhoto(entry.id, photo.blob);
      else if (dropPhoto) ref = null;
      if (old && old !== ref) await removePhoto(old).catch(() => {});
      await store.setGiven(entry.id, { ...form, photo: ref });
      sound.chime();
      onNote(entry.given ? "Updated" : "Given! It's in her history now");
      onClose();
    } catch (e) {
      onNote(`Couldn't save: ${(e as Error).message}`);
      setBusy(false);
    }
  };

  const unmark = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await removePhoto(entry.given?.photo ?? null).catch(() => {});
      await store.setGiven(entry.id, null);
      onNote("Marked as not given");
      onClose();
    } catch (e) {
      onNote(`Couldn't update: ${(e as Error).message}`);
      setBusy(false);
    }
  };

  const shown = photo?.url ?? saved;
  const name = entry.bouquet.name || "this bouquet";

  return (
    <div className={styles.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`paper ${styles.sheet}`} role="dialog" aria-modal="true" aria-labelledby="given-title">
        <span className="tape" />
        <div className={styles.sheetHead}>
          <div>
            <h2 id="given-title">{entry.given ? "how it went" : "you gave it!"}</h2>
            <p className={styles.small}>{name}</p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className={styles.pair}>
          <figure className={styles.frame} style={{ margin: 0 }}>
            <BouquetSticker bouquet={entry.bouquet} size={150} />
            <figcaption className="type">your design</figcaption>
          </figure>
          <figure className={styles.frame} style={{ margin: 0 }}>
            {shown ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- a private photo by signed link, not for the image optimiser */}
                <img src={shown} alt="The bouquet she got" />
                <figcaption className="type">the real one</figcaption>
              </>
            ) : (
              <label className={styles.addPhoto}>
                <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                Add a photo of the real one
                <input type="file" accept="image/*" onChange={(e) => pickPhoto(e.target.files?.[0])} />
              </label>
            )}
          </figure>
        </div>
        {shown && (
          <div className={styles.photoTools}>
            <label className="tag small">
              Change photo
              <input
                type="file"
                accept="image/*"
                style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
                onChange={(e) => pickPhoto(e.target.files?.[0])}
              />
            </label>
            <button
              type="button"
              className="tag small"
              onClick={() => {
                setPhoto(null);
                setDropPhoto(true);
              }}
            >
              Remove photo
            </button>
          </div>
        )}

        <div className={styles.row}>
          <label className={styles.field}>
            <span className="type">given on</span>
            <input ref={first} className={styles.date} type="date" max={today()} value={form.on} onChange={(e) => e.target.value && set({ on: e.target.value })} />
          </label>
          <label className={styles.field}>
            <span className="type">price</span>
            <span className={styles.money}>
              <b>RM</b>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100000}
                placeholder="—"
                value={form.price ?? ""}
                onChange={(e) => set({ price: e.target.value === "" ? null : Math.max(0, Math.min(100000, Math.round(+e.target.value))) })}
              />
            </span>
          </label>
        </div>

        <fieldset className={styles.field}>
          <legend className="type">occasion</legend>
          <div className={styles.chips}>
            {OCCASIONS.map((o) => (
              <button
                key={o}
                type="button"
                className="tag small"
                aria-pressed={form.occasion === o}
                onClick={() => set({ occasion: form.occasion === o ? null : o })}
              >
                {o}
              </button>
            ))}
          </div>
          <input
            className={styles.line}
            type="text"
            maxLength={40}
            placeholder="or write your own"
            value={custom}
            onChange={(e) => set({ occasion: e.target.value || null })}
            aria-label="Another occasion"
          />
        </fieldset>

        <fieldset className={styles.field}>
          <legend className="type">how she liked it {form.reaction ? `· ${REACTIONS[form.reaction - 1].toLowerCase()}` : ""}</legend>
          <div className={styles.hearts}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={styles.heart}
                aria-pressed={(form.reaction ?? 0) >= n}
                aria-label={`${n} ${n === 1 ? "heart" : "hearts"}: ${REACTIONS[n - 1]}`}
                onClick={() => set({ reaction: form.reaction === n ? null : n })}
              >
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                  <path d={HEART} fill="currentColor" />
                </svg>
              </button>
            ))}
          </div>
        </fieldset>

        <label className={styles.field}>
          <span className="type">florist</span>
          <input className={styles.line} type="text" maxLength={60} placeholder="which shop made it" value={form.florist} onChange={(e) => set({ florist: e.target.value })} />
        </label>

        <label className={styles.field}>
          <span className="type">a note to remember</span>
          <textarea
            className={styles.box}
            rows={2}
            maxLength={300}
            placeholder="what she said, what to try next time…"
            value={form.note}
            onChange={(e) => set({ note: e.target.value })}
          />
        </label>

        <div className={styles.actions}>
          {entry.given ? (
            <button type="button" className="tag small" onClick={unmark} disabled={busy}>
              Not given after all
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="tag red" onClick={save} disabled={busy}>
            {busy ? "Saving…" : entry.given ? "Save" : "Add to her history"}
          </button>
        </div>
      </div>
    </div>
  );
}
