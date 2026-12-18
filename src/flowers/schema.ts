import { z } from "zod";
import { COLOUR_KEYS, NATURE } from "./palette";

/**
 * The flower spec format.
 *
 * A flower is described as data, never as hand-made 3D models. The renderer
 * turns a spec into pipe-cleaner geometry, so adding a flower means writing
 * one of these objects. See docs/flower-spec.md for a walkthrough.
 *
 * Units: lengths are in "stem units" (a stem is about 3 long),
 * angles are in degrees.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a #rrggbb colour");

/** "main" and "detail" are the two colours a person picks; anything else is fixed. */
export const ColourRef = z.union([
  z.enum(["main", "detail"]),
  z.enum(Object.keys(NATURE) as [keyof typeof NATURE, ...(keyof typeof NATURE)[]]),
  hex,
]);
export type ColourRef = z.infer<typeof ColourRef>;

const wire = z.number().min(0.01).max(0.12).default(0.035);

/** A ring of looped-wire petals around the centre of the head. */
export const PetalRing = z.object({
  kind: z.literal("petals"),
  count: z.number().int().min(1).max(64),
  /** Length of each petal loop. */
  length: z.number().positive().max(2),
  /** Half-width of each petal loop at its widest. */
  width: z.number().positive().max(1),
  /** Bend toward the tip: positive curls outward, negative cups inward. */
  curl: z.number().min(-1).max(1).default(0),
  /** 0 = petals point straight up, 90 = lying flat. */
  tilt: z.number().min(-30).max(120),
  /** Rotates the whole ring, so stacked rings don't line up. */
  twist: z.number().default(0),
  /** Raises the ring along the head's axis. */
  lift: z.number().default(0),
  wire,
  colour: ColourRef,
  /** Optional stripe down the middle of each petal (lily markings). */
  vein: ColourRef.optional(),
  /** Every nth petal uses `altColour` instead (0 = never). */
  altEvery: z.number().int().min(0).default(0),
  altColour: ColourRef.optional(),
  /**
   * A second colour round the rim (picotee lisianthus). Fresh petals get a
   * tinted edge; pipe-cleaner petals become a double loop, rim colour outside.
   */
  edge: ColourRef.optional(),
  /** How these petals look as real flowers (the fresh look). Pipe cleaners ignore it. */
  fresh: z
    .object({
      /**
       * round = spoon-shaped, lance = long and pointed (lilies), heart = broad with a notch,
       * strap = long with parallel sides (gerberas), fan = narrow base, broad square tip (carnations).
       */
      shape: z.enum(["round", "lance", "heart", "strap", "fan"]).optional(),
      /** How much the edges fold toward the centre: 0 = flat, 1 = deep cup. */
      cup: z.number().min(-1).max(1).optional(),
      /** Waviness along the edge (peonies). */
      ruffle: z.number().min(0).max(1).optional(),
      /** Real petals overlap more than wire loops: widen them by this much. */
      wide: z.number().min(0.5).max(2.5).optional(),
      /** The top corners roll back outward, like a rose petal's. */
      roll: z.number().min(0).max(1).optional(),
      /** Small teeth cut into the tip (carnations). */
      fringe: z.number().min(0).max(0.3).optional(),
      /** Fresh-only overrides, so tuning real petals never changes the pipe-cleaner version. */
      tilt: z.number().min(-30).max(120).optional(),
      curl: z.number().min(-1).max(1).optional(),
      length: z.number().positive().max(2).optional(),
      /** Petals start this far out from the centre, round a fat base (tulips). */
      base: z.number().min(0).max(0.4).optional(),
      /** A tint at the base of each petal, like a lily's green throat. */
      throat: ColourRef.optional(),
    })
    .optional(),
});

/** A fuzzy ball or disc at the centre: pom-pom hearts, daisy eyes. */
export const Bud = z.object({
  kind: z.literal("bud"),
  radius: z.number().positive().max(1),
  /** 1 = round ball, 0.3 = flat button. */
  squash: z.number().min(0.1).max(1.5).default(1),
  lift: z.number().default(0),
  colour: ColourRef,
});

/** A wire wound into a ring: gerbera eyes, peony hearts. */
export const Coil = z.object({
  kind: z.literal("coil"),
  radius: z.number().positive().max(1),
  wire,
  lift: z.number().default(0),
  colour: ColourRef,
  /** As a fresh flower: a soft dome (peony heart) or a ring of pollen (gerbera eye). */
  freshAs: z.enum(["dome", "ring"]).default("dome"),
});

/** Thin wires with a pom-pom on the end (lily stamens). */
export const Stamens = z.object({
  kind: z.literal("stamens"),
  count: z.number().int().min(1).max(16),
  length: z.number().positive().max(1.5),
  /** How far the tips spread from the centre. */
  spread: z.number().min(0).max(1),
  lift: z.number().default(0),
  colour: ColourRef,
  tip: ColourRef,
});

/** A spray of tiny pom-poms on short twigs (baby's breath). */
export const Cluster = z.object({
  kind: z.literal("cluster"),
  twigs: z.number().int().min(1).max(24),
  /** Length of each twig. */
  length: z.number().positive().max(1),
  /** How far the twigs lean out: 0 = straight up, 1 = sideways. */
  spread: z.number().min(0).max(1),
  /** Pom-poms at the end of each twig. */
  buds: z.number().int().min(1).max(6),
  budRadius: z.number().positive().max(0.2),
  lift: z.number().default(0),
  colour: ColourRef,
  /** Every nth pom-pom uses `altColour` instead (0 = never). */
  altEvery: z.number().int().min(0).default(0),
  altColour: ColourRef.optional(),
});

/** A ball of many tiny flowers (hydrangea). Each floret is a small ring of petals. */
export const Posy = z.object({
  kind: z.literal("posy"),
  count: z.number().int().min(4).max(80),
  /** Radius of the ball. */
  radius: z.number().positive().max(1),
  /** How far round the ball the florets reach: 90 = a half ball. */
  cap: z.number().min(10).max(150).default(90),
  /** 1 = round, below 1 = a flatter mophead. */
  squash: z.number().min(0.3).max(1.5).default(1),
  lift: z.number().default(0),
  /** One floret; its colour is the posy's main colour. */
  floret: PetalRing,
  /** Every nth floret uses `altColour` instead (0 = never). */
  altEvery: z.number().int().min(0).default(0),
  altColour: ColourRef.optional(),
  /** A tiny dot in the middle of each floret. */
  centre: ColourRef.optional(),
});

export const HeadPart = z.discriminatedUnion("kind", [PetalRing, Bud, Coil, Stamens, Cluster, Posy]);
export type HeadPart = z.infer<typeof HeadPart>;
export type PetalRingPart = z.infer<typeof PetalRing>;
export type PosyPart = z.infer<typeof Posy>;

export const Leaf = z.object({
  /** 0 = bottom of the stem, 1 = just under the head. */
  at: z.number().min(0).max(1),
  length: z.number().positive().max(2),
  width: z.number().positive().max(0.6),
  /** Angle away from the stem. */
  angle: z.number().min(0).max(90),
  /** Which way round the stem the leaf faces. */
  turn: z.number().default(0),
});

export const FlowerSpec = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  name: z.string().min(1),
  plural: z.string().min(1),
  /** Botanical genus, shown small in the catalogue. */
  genus: z.string().min(1),
  /** What the flower traditionally says, in one or two sentences. */
  meaning: z.string().min(1),
  /** What the person calls the second colour on this flower. */
  detailLabel: z.string().min(1),
  defaults: z.object({
    main: z.enum(COLOUR_KEYS as [string, ...string[]]),
    detail: z.enum(COLOUR_KEYS as [string, ...string[]]),
  }),
  head: z.array(HeadPart).min(1),
  /** Scales the whole head. */
  headScale: z.number().positive().default(1),
  /**
   * Where it goes in a bouquet. Spikes (stock) stand in the middle; foliage
   * (eucalyptus) fans out round the edge. Left out, it's worked out from the shape.
   */
  role: z.enum(["focal", "filler", "spike", "foliage"]).optional(),
  /** 0 = head follows the stem's direction, 1 = head always faces the sky. */
  upright: z.number().min(0).max(1).default(0),
  /** Handmade unevenness: 0 = machine perfect, 1 = clearly hand-twisted. */
  wobble: z.number().min(0).max(1).default(0.35),
  stem: z.object({
    length: z.number().positive().max(5).default(3),
    wire: z.number().min(0.02).max(0.1).default(0.045),
    /** Sideways bow of the stem. */
    bend: z.number().min(0).max(0.6).default(0.12),
    leaves: z.array(Leaf).default([]),
  }),
  /**
   * Small flowers along the top of the stem, for spike flowers like stock.
   * Each floret is built from `parts`, like a tiny head.
   */
  florets: z
    .object({
      /** Where the florets start and stop up the stem, 0 to 1. */
      from: z.number().min(0).max(1),
      to: z.number().min(0).max(1).default(1),
      count: z.number().int().min(1).max(40),
      /** A short side stem to each floret, for sprays (spray roses). 0 = sitting on the stem. */
      stalk: z.number().min(0).max(1).default(0),
      /** How far each floret leans out from the stem, in degrees. */
      angle: z.number().min(0).max(120).default(61),
      parts: z.array(z.discriminatedUnion("kind", [PetalRing, Bud, Coil])).min(1),
      /** Floret size at the bottom and the top of the spike. */
      size: z.tuple([z.number().positive(), z.number().positive()]).default([1.2, 0.75]),
      /** Every nth floret swaps "main" for "detail" (0 = never). */
      detailEvery: z.number().int().min(0).default(0),
    })
    .refine((f) => f.to > f.from, { message: "florets.to must be above florets.from" })
    .optional(),
  /** Rough count of 30 cm pipe cleaners per stem, by colour role. */
  pipeCleaners: z.object({
    main: z.number().min(0),
    detail: z.number().min(0),
    green: z.number().min(0),
  }),
});

export type FlowerSpecInput = z.input<typeof FlowerSpec>;
export type FlowerSpec = z.output<typeof FlowerSpec>;

/** Parse and fill in defaults. Throws with a readable message if a spec is wrong. */
export function defineFlower(input: FlowerSpecInput): FlowerSpec {
  const result = FlowerSpec.safeParse(input);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Flower spec "${input.id ?? "?"}" is invalid:\n${issues}`);
  }
  return result.data;
}
