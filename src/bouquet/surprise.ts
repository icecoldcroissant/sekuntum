import { seeded } from "@/three/geometry";
import { mainOf } from "./given";
import { Bouquet, SHAPES, signature, type BouquetInput, type WrapId } from "./schema";

/*
 * "Surprise me": a new bouquet in a chosen palette that doesn't repeat
 * a flower-and-colour mix you've already saved, leans toward her favourite
 * flowers, leaves out what she doesn't like, and never leads with the same
 * flower and colour as the last few bouquets she got.
 */

export const PALETTES = {
  her: { label: "Her colours", colours: ["white", "blush", "pink", "rose"] },
  pastel: { label: "Pastel", colours: ["white", "blush", "peach", "lavender", "softblue", "yellow", "pink"] },
  bold: { label: "Bold", colours: ["red", "burgundy", "yellow", "blue", "rose", "white", "peach"] },
  any: {
    label: "Any colour",
    colours: ["white", "blush", "pink", "rose", "red", "burgundy", "peach", "yellow", "lavender", "softblue", "blue"],
  },
} as const;
export type PaletteId = keyof typeof PALETTES;

const LIGHT = new Set(["white", "blush", "peach", "lavender", "softblue", "yellow"]);

/** How often each wrap comes up: the everyday ones most. */
const WRAP_ODDS: [WrapId, number][] = [
  ["cone", 20],
  ["korean", 20],
  ["simple", 12],
  ["none", 10],
  ["kraft", 10],
  ["mesh", 8],
  ["cellophane", 6],
  ["box", 8],
  ["basket", 6],
];

export function surprise(options: {
  palette: PaletteId;
  seed: number;
  /** Signatures of bouquets already made, to avoid. */
  avoid?: Iterable<string>;
  keep?: Pick<Bouquet, "tobi" | "card">;
  /** What she likes and doesn't, from her profile. */
  her?: { colours?: readonly string[]; flowers?: readonly string[]; avoidFlowers?: readonly string[]; avoidColours?: readonly string[] };
  /** Leading flower-and-colour ("rose:pink") of the last few bouquets she got. */
  recent?: readonly string[];
}): Bouquet {
  const rand = seeded(options.seed);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rand() * a.length)];
  const shuffle = <T,>(a: readonly T[]): T[] =>
    a.map((v) => [rand(), v] as const).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

  const her = options.her ?? {};
  const noFlower = new Set(her.avoidFlowers ?? []);
  const noColour = new Set(her.avoidColours ?? []);
  const base: readonly string[] =
    options.palette === "her" && her.colours?.length ? her.colours : PALETTES[options.palette].colours;
  // leave out colours she doesn't like, unless that would leave nothing
  const pal = base.filter((c) => !noColour.has(c)).length ? base.filter((c) => !noColour.has(c)) : base;
  const soft = options.palette === "her" || options.palette === "pastel";
  const seen = new Set(options.avoid ?? []);
  const recent = new Set(options.recent ?? []);
  const ok = (flower: string) => !noFlower.has(flower);
  const favourites = (her.flowers ?? []).filter(ok);
  let out: Bouquet | null = null;
  let fallback: Bouquet | null = null;

  for (let attempt = 0; attempt < 40; attempt++) {
    const pool = [
      "rose",
      "lily",
      "tulip",
      "gerbera",
      "peony",
      "carnation",
      "lisianthus",
      "hydrangea",
      "spray-rose",
      "chrysanthemum",
      ...(pal.includes("yellow") ? ["sunflower"] : []),
    ].filter(ok);
    // her favourites come up about twice as often
    const focal = [...new Set(shuffle([...pool, ...favourites.filter((f) => pool.includes(f))]))].slice(0, int(1, 3));
    if (focal.length === 0) focal.push(pick(pool.length ? pool : ["rose"]));
    const stems: BouquetInput["stems"] = [];
    for (const flower of focal) {
      for (const c of shuffle(pal).slice(0, rand() < 0.55 ? 2 : 1)) {
        const main = flower === "sunflower" ? "yellow" : c;
        const detail = flower === "sunflower" ? "brown" : rand() < 0.5 ? main : pick(pal);
        // hydrangeas are big: one or two is plenty
        stems.push({ flower, main, detail, count: flower === "hydrangea" ? int(1, 2) : int(1, 3) });
      }
    }
    if (ok("stock") && rand() < (favourites.includes("stock") ? 0.65 : 0.4))
      stems.push({ flower: "stock", main: pick(pal), detail: pick(pal), count: int(2, 3) });
    if (rand() < 0.75) {
      const daisy = ok("daisy") && (!ok("babys-breath") || rand() < 0.5);
      if (daisy) {
        // pale blue and lilac daisies go with soft palettes, unless her own colours are set
        const extra = soft && !(options.palette === "her" && her.colours?.length) ? ["softblue", "lavender"] : [];
        const daisyColours = [...pal, ...extra.filter((c) => !noColour.has(c))];
        stems.push({ flower: "daisy", main: pick(daisyColours), detail: "yellow", count: int(3, 6) });
      } else if (ok("babys-breath")) {
        stems.push({ flower: "babys-breath", main: rand() < 0.7 ? "white" : pick(pal), detail: "white", count: int(3, 5) });
      }
    }
    if (ok("eucalyptus") && rand() < 0.35) stems.push({ flower: "eucalyptus", main: "sage", detail: "sage", count: int(2, 4) });
    const light = pal.filter((c) => LIGHT.has(c));
    let roll = rand() * WRAP_ODDS.reduce((n, [, w]) => n + w, 0);
    const style = WRAP_ODDS.find(([, w]) => (roll -= w) < 0)?.[0] ?? "cone";
    out = Bouquet.parse({
      name: "",
      stems,
      shape: pick(SHAPES).id,
      wrap: {
        style,
        paper: pick(light.length ? light : ["white"]),
        inner: pick(["white", ...light]),
        ribbon: pick(pal),
      },
      greenery: int(4, 9),
      tobi: options.keep?.tobi ?? false,
      card: options.keep?.card ?? null,
      seed: int(1, 1_000_000),
    });
    if (seen.has(signature(out))) continue;
    fallback ??= out;
    // don't lead with the same flower and colour she just got
    if (!recent.has(mainOf(out) ?? "")) return out;
  }
  return fallback ?? out!;
}
