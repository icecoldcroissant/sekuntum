/** Mix a #rrggbb colour toward another by `amount` (0 to 1). */
export function mix(hex: string, toward: string, amount: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(toward.slice(1), 16);
  const ch = (v: number, s: number) => (v >> s) & 255;
  const out = [16, 8, 0].map((s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * amount));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export const darken = (hex: string, amount = 0.25) => mix(hex, "#2a1f22", amount);
export const lighten = (hex: string, amount = 0.4) => mix(hex, "#ffffff", amount);
