"use client";

import { COLOUR_KEYS, FLOWER_COLOURS, hexOf, type ColourKey } from "@/flowers/palette";
import styles from "./Studio.module.css";

/** A round colour button that opens a palette. */
export function Swatch({
  colour,
  label,
  open,
  small,
  onClick,
}: {
  colour: ColourKey;
  label: string;
  open: boolean;
  small?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.swatch} ${small ? styles.small : ""}`}
      style={{ background: hexOf(colour) }}
      aria-label={`${label}: ${FLOWER_COLOURS[colour].name}`}
      aria-expanded={open}
      title={`${label}: ${FLOWER_COLOURS[colour].name}`}
      onClick={onClick}
    />
  );
}

/** Every colour, to pick one. */
export function PaletteStrip({
  label,
  value,
  onPick,
}: {
  label: string;
  value: ColourKey;
  onPick: (k: ColourKey) => void;
}) {
  return (
    <div className={styles.strip} role="group" aria-label={label}>
      <p>{label}</p>
      {COLOUR_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className={`${styles.swatch} ${styles.small}`}
          style={{ background: hexOf(k) }}
          aria-label={FLOWER_COLOURS[k].name}
          aria-pressed={k === value}
          title={FLOWER_COLOURS[k].name}
          onClick={() => onPick(k)}
        />
      ))}
    </div>
  );
}
