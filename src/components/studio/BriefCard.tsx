"use client";

import { SIZES, type Bouquet, type Brief } from "@/bouquet/schema";
import styles from "./Brief.module.css";

/** Budget, size, pickup and notes for the florist, with the send button. */
export function BriefCard({
  bouquet,
  onChange,
  onTyping,
  onStartTyping,
  onSend,
  onAddCard,
}: {
  bouquet: Bouquet;
  /** A one-off change (a tap): goes on the undo list straight away. */
  onChange: (patch: Partial<Brief>) => void;
  /** A change while typing: grouped into one undo step. */
  onTyping: (patch: Partial<Brief>) => void;
  /** Called when a text field gets focus, so typing can be undone in one step. */
  onStartTyping: () => void;
  onSend: () => void;
  onAddCard: () => void;
}) {
  const brief = bouquet.brief;
  const [date, time] = (brief.pickup ?? "").split("T");
  const setPickup = (d: string, t: string) => onChange({ pickup: d ? (t ? `${d}T${t}` : d) : null });

  return (
    <section className={`paper grid ${styles.brief}`} aria-labelledby="brief-title">
      <span className="tape tr mint" />
      <h2 id="brief-title" className="torn blush">
        for the florist
      </h2>

      <div className={styles.row}>
        <label className={styles.field}>
          <span className="type">budget</span>
          <span className={styles.money}>
            <b>RM</b>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={100000}
              step={10}
              placeholder="150"
              value={brief.budget ?? ""}
              onFocus={onStartTyping}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                onTyping({ budget: e.target.value === "" || !Number.isFinite(n) || n <= 0 ? null : Math.min(n, 100000) });
              }}
            />
          </span>
        </label>
        <fieldset className={styles.field}>
          <legend className="type">size</legend>
          <div className={styles.sizes}>
            {SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                className="tag small"
                aria-pressed={brief.size === s.id}
                title={s.hint}
                onClick={() => onChange({ size: brief.size === s.id ? null : s.id })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset className={styles.field}>
        <legend className="type">pickup</legend>
        <div className={styles.when}>
          <label>
            <span className="sr-only">Pickup date</span>
            <input type="date" value={date ?? ""} onChange={(e) => setPickup(e.target.value, time ?? "")} />
          </label>
          <label>
            <span className="sr-only">Pickup time</span>
            <input type="time" step={900} value={time ?? ""} disabled={!date} onChange={(e) => setPickup(date ?? "", e.target.value)} />
          </label>
        </div>
      </fieldset>

      <p className={styles.cardLine}>
        <span className="type">card</span>
        {bouquet.card ? (
          <span className="hand">&ldquo;{bouquet.card.message.trim() || "for you, with love"}&rdquo;</span>
        ) : (
          <button type="button" className={styles.link} onClick={onAddCard}>
            add a message card
          </button>
        )}
      </p>

      <label className={styles.toggle}>
        <input type="checkbox" checked={brief.swapOk} onChange={(e) => onChange({ swapOk: e.target.checked })} />
        <span>OK to use a similar flower or colour if something is out of stock</span>
      </label>

      <label className={styles.field}>
        <span className="type">notes for the florist</span>
        <textarea
          rows={2}
          maxLength={300}
          placeholder="e.g. no thorns please, keep the stems long"
          value={brief.notes}
          onFocus={onStartTyping}
          onChange={(e) => onTyping({ notes: e.target.value })}
        />
      </label>

      <button type="button" className={`tag red ${styles.send}`} onClick={onSend}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M21 3L3 10.5l7 2.5 2.5 7L21 3zM10 13l5-5" />
        </svg>
        Send to florist
      </button>
    </section>
  );
}
