import { seeded } from "@/three/geometry";
import { Bouquet, SHAPES, signature, type BouquetInput } from "./schema";

/*
 * "Surprise me": a new bouquet in a chosen palette that doesn't repeat
 * a flower-and-colour mix you've already saved.
 */

export const PALETTES = {
  her: { label: "Her colours: white and pink", colours: ["white", "blush", "pink", "rose"] },
  pastel: { label: "Pastel", colours: ["white", "blush", "peach", "lavender", "softblue", "yellow", "pink"] },
  bold: { label: "Bold", colours: ["red", "burgundy", "yellow", "blue", "rose", "white", "peach"] },
  any: {
    label: "Any colour",
    colours: ["white", "blush", "pink", "rose", "red", "burgundy", "peach", "yellow", "lavender", "softblue", "blue"],
  },
} as const;
export type PaletteId = keyof typeof PALETTES;

const LIGHT = new Set(["white", "blush", "peach", "lavender", "softblue", "yellow"]);

export function surprise(options: {
  palette: PaletteId;
  seed: number;
  /** Signatures of bouquets already made, to avoid. */
  avoid?: Iterable<string>;
  keep?: Pick<Bouquet, "tobi" | "card">;
}): Bouquet {
  const rand = seeded(options.seed);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rand() * a.length)];
  const shuffle = <T,>(a: readonly T[]): T[] =>
    a.map((v) => [rand(), v] as const).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

  const pal: readonly string[] = PALETTES[options.palette].colours;
  const soft = options.palette === "her" || options.palette === "pastel";
  const seen = new Set(options.avoid ?? []);
  let out: Bouquet | null = null;

  for (let attempt = 0; attempt < 25; attempt++) {
    const focal = shuffle(
      ["rose", "lily", "tulip", "gerbera", "peony", ...(pal.includes("yellow") ? ["sunflower"] : [])] as const,
    ).slice(0, int(1, 3));
    const stems: BouquetInput["stems"] = [];
    for (const flower of focal) {
      for (const c of shuffle(pal).slice(0, rand() < 0.55 ? 2 : 1)) {
        const main = flower === "sunflower" ? "yellow" : c;
        const detail = flower === "sunflower" ? "brown" : rand() < 0.5 ? main : pick(pal);
        stems.push({ flower, main, detail, count: int(1, 3) });
      }
    }
    if (rand() < 0.4) stems.push({ flower: "stock", main: pick(pal), detail: pick(pal), count: int(2, 3) });
    if (rand() < 0.75) {
      if (rand() < 0.5) {
        const daisyColours = soft ? [...pal, "softblue", "lavender"] : pal;
        stems.push({ flower: "daisy", main: pick(daisyColours), detail: "yellow", count: int(3, 6) });
      } else {
        stems.push({ flower: "babys-breath", main: rand() < 0.7 ? "white" : pick(pal), detail: "white", count: int(3, 5) });
      }
    }
    const light = pal.filter((c) => LIGHT.has(c));
    out = Bouquet.parse({
      name: "",
      stems,
      shape: pick(SHAPES).id,
      wrap: {
        style: rand() < 0.2 ? "none" : rand() < 0.6 ? "cone" : "simple",
        paper: pick(light.length ? light : ["white"]),
        inner: pick(["white", ...light]),
        ribbon: pick(pal),
      },
      greenery: int(4, 9),
      tobi: options.keep?.tobi ?? false,
      card: options.keep?.card ?? null,
      seed: int(1, 1_000_000),
    });
    if (!seen.has(signature(out))) break;
  }
  return out!;
}
