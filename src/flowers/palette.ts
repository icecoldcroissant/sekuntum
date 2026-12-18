/**
 * Colours a flower can be made in. Keys are stable ids that saved bouquets
 * refer to, so never rename one — add a new key instead.
 */
export const FLOWER_COLOURS = {
  white: { name: "White", hex: "#F7F3EE" },
  blush: { name: "Blush", hex: "#F8D3DE" },
  pink: { name: "Pink", hex: "#EE91B3" },
  rose: { name: "Rose", hex: "#D4537E" },
  red: { name: "Red", hex: "#C8233C" },
  burgundy: { name: "Burgundy", hex: "#7A1E33" },
  peach: { name: "Peach", hex: "#F5B58F" },
  yellow: { name: "Yellow", hex: "#F2C53D" },
  lavender: { name: "Lavender", hex: "#B9A5E3" },
  softblue: { name: "Soft blue", hex: "#A9CBEE" },
  blue: { name: "Blue", hex: "#4F8FD6" },
  green: { name: "Green", hex: "#7DB24A" },
  sage: { name: "Sage", hex: "#93AD98" },
  brown: { name: "Brown", hex: "#7A4A2A" },
  black: { name: "Black", hex: "#2A2A2A" },
} as const;

export type ColourKey = keyof typeof FLOWER_COLOURS;

export const COLOUR_KEYS = Object.keys(FLOWER_COLOURS) as ColourKey[];

/** Fixed colours used for the parts of a flower you don't choose. */
export const NATURE = {
  stem: "#4F7A2E",
  leaf: "#7FAE4E",
  pollen: "#E8A31C",
  anther: "#8E3B1B",
  heart: "#93C25A",
} as const;

export function hexOf(key: ColourKey): string {
  return FLOWER_COLOURS[key].hex;
}
