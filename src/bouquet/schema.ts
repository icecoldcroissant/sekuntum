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

/**
 * Ways to wrap it. `slots` says which colours each one uses and what to call
 * them; the ribbon is always there. Never rename an id: saved bouquets use them.
 */
export const WRAPS = [
  { id: "cone", label: "Layered cone", slots: { paper: "Paper", inner: "Inner layer" } },
  { id: "korean", label: "Korean layers", slots: { paper: "Front sheets", inner: "Back sheets" } },
  { id: "simple", label: "Single wrap", slots: { paper: "Paper" } },
  { id: "kraft", label: "Kraft paper", slots: { inner: "Tissue" } },
  { id: "mesh", label: "Mesh", slots: { paper: "Mesh", inner: "Paper inside" } },
  { id: "cellophane", label: "Cellophane", slots: {} },
  { id: "box", label: "Flower box", slots: { paper: "Box" } },
  { id: "basket", label: "Basket", slots: {} },
  { id: "none", label: "Ribbon only", slots: {} },
] as const satisfies readonly { id: string; label: string; slots: { paper?: string; inner?: string } }[];
export type WrapId = (typeof WRAPS)[number]["id"];
const WRAP_IDS = WRAPS.map((w) => w.id) as [WrapId, ...WrapId[]];

/** Wraps the flowers sit in, rather than wrapped round the stems. */
export const isContainer = (style: WrapId) => style === "box" || style === "basket";

/** The colour slots a wrap uses, with their names: [["paper", "Paper"], ["inner", "Inner layer"]]. */
export function wrapSlots(style: WrapId): ["paper" | "inner", string][] {
  const slots: { paper?: string; inner?: string } = WRAPS.find((w) => w.id === style)?.slots ?? {};
  return (["paper", "inner"] as const).filter((k) => slots[k]).map((k) => [k, slots[k]!]);
}

export const SIZES = [
  { id: "small", label: "Small", hint: "a handful" },
  { id: "medium", label: "Medium", hint: "the usual" },
  { id: "large", label: "Large", hint: "an armful" },
  { id: "grand", label: "Extra large", hint: "a statement" },
] as const;
export type SizeId = (typeof SIZES)[number]["id"];

/** What the florist needs besides the flowers. */
export const Brief = z.object({
  /** Rough budget in ringgit. */
  budget: z.number().int().min(0).max(100000).nullable().default(null),
  size: z.enum(["small", "medium", "large", "grand"]).nullable().default(null),
  /** Local date and time to collect it, as "YYYY-MM-DDTHH:mm". */
  pickup: z.string().max(20).nullable().default(null),
  /** The florist may use a similar flower or colour if one is out of stock. */
  swapOk: z.boolean().default(true),
  notes: z.string().max(300).default(""),
});
export type Brief = z.output<typeof Brief>;
export const EMPTY_BRIEF: Brief = { budget: null, size: null, pickup: null, swapOk: true, notes: "" };

export const Bouquet = z.object({
  version: z.literal(1).default(1),
  name: z.string().max(80).default(""),
  stems: z.array(StemGroup).max(20).default([]),
  shape: z.enum(["dome", "tall", "loose", "front"]).default("dome"),
  wrap: z
    .object({
      style: z.enum(WRAP_IDS).default("cone"),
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
  /** Budget, size, pickup and notes for the florist. */
  brief: Brief.default(EMPTY_BRIEF),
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
