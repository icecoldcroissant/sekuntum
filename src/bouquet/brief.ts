import { flowerGroups, wrapText } from "./parts";
import { SHAPES, SIZES, totalStems, type Bouquet } from "./schema";

/*
 * The florist brief: everything a florist needs to make the bouquet,
 * in plain words. The image card, the PDF, the shared page and the copied
 * text all read from here, so they always say the same thing.
 */

export type BriefRow = { label: string; value: string };

const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Friday 5 Dec, 6:00 pm" from "2026-12-05T18:00" (no time zones: it's the florist's local time). */
export function pickupText(pickup: string | null): string | null {
  if (!pickup) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(pickup);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  const date = new Date(Date.UTC(+y, +mo - 1, +d));
  let text = `${WEEKDAY[date.getUTCDay()]} ${+d} ${MONTH[+mo - 1]}`;
  if (h !== undefined) {
    const hour = +h % 12 || 12;
    text += `, ${hour}:${mi} ${+h < 12 ? "am" : "pm"}`;
  }
  return text;
}

export function budgetText(budget: number | null): string | null {
  return budget ? `around RM${budget.toLocaleString("en-MY")}` : null;
}

/** The details under the flower list, in the order a florist reads them. */
export function briefRows(b: Bouquet): BriefRow[] {
  const rows: BriefRow[] = [];
  const add = (label: string, value: string | null | undefined) => value && rows.push({ label, value });
  add("Wrap", wrapText(b));
  if (b.greenery) add("Greenery", `${b.greenery} leaves or sprigs around the edge`);
  add("Shape", SHAPES.find((s) => s.id === b.shape)?.label);
  add("Size", SIZES.find((s) => s.id === b.brief.size)?.label);
  add("Budget", budgetText(b.brief.budget));
  add("Pickup", pickupText(b.brief.pickup));
  if (b.card) add("Card", `"${b.card.message.trim() || "For you, with love"}"`);
  if (b.tobi) add("Extra", "Little Tobi, a red pipe-cleaner octopus (I'll bring it)");
  add("Swaps", b.brief.swapOk ? "OK to use a similar flower or colour if something is out of stock" : "Please ask me before swapping anything");
  add("Notes", b.brief.notes.trim());
  return rows;
}

/** A message ready to paste into WhatsApp (*bold* is WhatsApp's bold). */
export function briefText(b: Bouquet, link?: string | null): string {
  const groups = flowerGroups(b);
  const title = b.name.trim() || "Bouquet order";
  const lines = [
    "Hi! I'd like to order this bouquet, please.",
    "",
    `*${title}* (${totalStems(b)} stems)`,
    ...groups.map((g) => `${g.n}. ${g.count} × ${g.text}`),
    "",
    ...briefRows(b).map((r) => `${r.label}: ${r.value}`),
  ];
  if (link) lines.push("", `See it in 3D: ${link}`);
  lines.push("", "Thank you!");
  return lines.join("\n");
}
