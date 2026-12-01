"use client";

import { COLOUR_KEYS, FLOWER_COLOURS, hexOf, type ColourKey } from "@/flowers/palette";
import styles from "./Studio.module.css";

export type SwatchKind = "coil" | "roll" | "spool";

/** A colour you can click: a pipe-cleaner coil, a roll of paper or a ribbon spool. */
export function Swatch({
  colour,
  label,
  open,
  kind = "coil",
  small,
  onClick,
}: {
  colour: ColourKey;
  label: string;
  open: boolean;
  kind?: SwatchKind;
  small?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.swatch} ${styles[kind]} ${small ? styles.small : ""}`}
      style={{ "--c": hexOf(colour) } as React.CSSProperties}
      aria-label={`${label}: ${FLOWER_COLOURS[colour].name}`}
      aria-expanded={open}
      title={`${label}: ${FLOWER_COLOURS[colour].name}`}
      onClick={onClick}
    />
  );
}

/** Every colour, laid out like a tray of pipe cleaners. */
export function PaletteStrip({
  label,
  value,
  kind = "coil",
  onPick,
}: {
  label: string;
  value: ColourKey;
  kind?: SwatchKind;
  onPick: (k: ColourKey) => void;
}) {
  return (
    <div className={styles.strip} role="group" aria-label={label}>
      <p className="type">{label}</p>
      <div className={styles.stripRow}>
        {COLOUR_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={`${styles.swatch} ${styles[kind]} ${styles.small}`}
            style={{ "--c": hexOf(k) } as React.CSSProperties}
            aria-label={FLOWER_COLOURS[k].name}
            aria-pressed={k === value}
            title={FLOWER_COLOURS[k].name}
            onClick={() => onPick(k)}
          />
        ))}
      </div>
    </div>
  );
}
