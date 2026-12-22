import { z } from "zod";
import type { Bouquet } from "./schema";

/*
 * What happened when a bouquet was given: the date, the occasion, how she
 * liked it, what it cost, who made it, and a photo of the real thing.
 */

export const OCCASIONS = [
  "Just because",
  "Birthday",
  "Anniversary",
  "Sorry",
  "Congrats",
  "Raya",
  "Valentine's",
  "Get well",
  "Date night",
] as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const Given = z.object({
  /** The day it was given, YYYY-MM-DD. */
  on: z.string().regex(DAY),
  occasion: z.string().trim().max(40).nullable().default(null),
  /** 1 to 5 hearts. */
  reaction: z.number().int().min(1).max(5).nullable().default(null),
  note: z.string().max(300).default(""),
  /** What it cost, in whole ringgit. */
  price: z.number().int().min(0).max(100_000).nullable().default(null),
  florist: z.string().trim().max(60).default(""),
  /** Where the photo is: a storage path when signed in, "local:<id>" in this browser. */
  photo: z.string().max(200).nullable().default(null),
});
export type Given = z.infer<typeof Given>;

/** Today in the person's own time zone, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function emptyGiven(on = today()): Given {
  return Given.parse({ on });
}

/**
 * Reads a given record from storage. Older saves only kept a timestamp
 * (`givenOn`), so that is turned into a record with just the date.
 */
export function readGiven(raw: unknown, legacyOn?: string | null): Given | null {
  const parsed = Given.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (typeof legacyOn === "string" && legacyOn.length >= 10) {
    const on = legacyOn.slice(0, 10);
    if (DAY.test(on)) return emptyGiven(on);
  }
  return null;
}

/**
 * A bouquet's leading flower and its colour, like "rose:pink": the flower with
 * the most stems. Surprise me avoids repeating the last few of these.
 */
export function mainOf(b: Pick<Bouquet, "stems">): string | null {
  const totals = new Map<string, number>();
  for (const s of b.stems) totals.set(s.flower, (totals.get(s.flower) ?? 0) + s.count);
  let best: string | null = null;
  let most = 0;
  for (const [flower, n] of totals) {
    if (n > most) {
      best = flower;
      most = n;
    }
  }
  if (!best) return null;
  const biggest = b.stems.filter((s) => s.flower === best).sort((x, y) => y.count - x.count)[0];
  return `${best}:${biggest.main}`;
}

/** The leading flower-and-colour of the last few bouquets given, newest first. */
export function recentMains(saved: readonly { bouquet: Bouquet; given: Given | null }[], n = 3): string[] {
  return saved
    .filter((s) => s.given)
    .sort((a, b) => b.given!.on.localeCompare(a.given!.on))
    .slice(0, n)
    .map((s) => mainOf(s.bouquet))
    .filter((m): m is string => !!m);
}
