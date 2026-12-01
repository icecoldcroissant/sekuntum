import { z } from "zod";
import { CATALOG } from "@/flowers/catalog";
import { COLOUR_KEYS } from "@/flowers/palette";

/*
 * A bouquet is plain data too: which flowers, in which colours, how many,
 * and how it is wrapped. Saved bouquets and gift links store exactly this.
 * Bump `version` and add a migration if the shape ever changes.
 */

const colour = z.enum(COLOUR_KEYS as [string, ...string[]]);
const flowerId = z
  .string()
  .refine((id) => CATALOG.some((f) => f.id === id), { message: "unknown flower" });

export const StemGroup = z.object({
  flower: flowerId,
  main: colour,
  detail: colour,
  count: z.number().int().min(1).max(24),
});
export type StemGroup = z.infer<typeof StemGroup>;

export const SHAPES = [
  { id: "dome", label: "Round dome" },
  { id: "tall", label: "Tall" },
  { id: "loose", label: "Loose hand-tied" },
  { id: "front", label: "Front-facing" },
] as const;
export type ShapeId = (typeof SHAPES)[number]["id"];

export const WRAPS = [
  { id: "cone", label: "Layered cone" },
  { id: "simple", label: "Single wrap" },
  { id: "none", label: "Ribbon only" },
] as const;
export type WrapId = (typeof WRAPS)[number]["id"];

export const Bouquet = z.object({
  version: z.literal(1).default(1),
  name: z.string().max(80).default(""),
  stems: z.array(StemGroup).max(20).default([]),
  shape: z.enum(["dome", "tall", "loose", "front"]).default("dome"),
  wrap: z
    .object({
      style: z.enum(["cone", "simple", "none"]).default("cone"),
      paper: colour.default("blush"),
      inner: colour.default("white"),
      ribbon: colour.default("rose"),
    })
    .default({ style: "cone", paper: "blush", inner: "white", ribbon: "rose" }),
  /** Leaves around the rim. */
  greenery: z.number().int().min(0).max(14).default(6),
  /** Little Tobi tucked in at the front. */
  tobi: z.boolean().default(false),
  card: z
    .object({ message: z.string().max(60) })
    .nullable()
    .default(null),
  /** Changes the arrangement without changing the flowers. */
  seed: z.number().int().min(1).default(1),
});
export type Bouquet = z.output<typeof Bouquet>;
export type BouquetInput = z.input<typeof Bouquet>;

export const MAX_STEMS = 60;

export function totalStems(b: Bouquet): number {
  return b.stems.reduce((n, s) => n + s.count, 0);
}

/** Parse untrusted data (local storage, a database, a link) into a bouquet, or null. */
export function readBouquet(data: unknown): Bouquet | null {
  const r = Bouquet.safeParse(data);
  return r.success ? r.data : null;
}

/** Which flowers in which colours: two bouquets with the same signature look alike. */
export function signature(b: Pick<Bouquet, "stems">): string {
  return [...new Set(b.stems.map((s) => `${s.flower}:${s.main}`))].sort().join(",");
}
