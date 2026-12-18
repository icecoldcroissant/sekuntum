import { describe, expect, it } from "vitest";
import { getFlower } from "@/flowers/catalog";
import { arrange, BIND_Y, headRadius } from "./arrange";
import { floristLines, listText, pipeCleanerLines } from "./parts";
import { DEFAULT_BOUQUET, PRESETS } from "./presets";
import { Bouquet, readBouquet, signature, totalStems } from "./schema";
import { PALETTES, surprise } from "./surprise";

const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("bouquet schema", () => {
  it("fills defaults for an empty bouquet", () => {
    const b = Bouquet.parse({});
    expect(b.stems).toEqual([]);
    expect(b.wrap.style).toBe("cone");
    expect(b.card).toBeNull();
  });

  it("rejects flowers that aren't in the catalogue", () => {
    expect(readBouquet({ stems: [{ flower: "cactus", main: "white", detail: "white", count: 1 }] })).toBeNull();
  });

  it("every preset is valid", () => {
    for (const p of PRESETS) expect(readBouquet(p.bouquet)).not.toBeNull();
  });

  it("signature ignores counts and order", () => {
    const a = Bouquet.parse({ stems: [{ flower: "lily", main: "white", detail: "pink", count: 2 }, { flower: "rose", main: "red", detail: "red", count: 1 }] });
    const b = Bouquet.parse({ stems: [{ flower: "rose", main: "red", detail: "white", count: 5 }, { flower: "lily", main: "white", detail: "white", count: 1 }] });
    expect(signature(a)).toBe(signature(b));
  });
});

describe("arrange", () => {
  it("places one head per stem", () => {
    const a = arrange(DEFAULT_BOUQUET);
    expect(a.placements).toHaveLength(totalStems(DEFAULT_BOUQUET));
  });

  it("is deterministic for the same bouquet", () => {
    expect(arrange(DEFAULT_BOUQUET)).toEqual(arrange(DEFAULT_BOUQUET));
  });

  it("a new seed gives a new layout of the same flowers", () => {
    const a = arrange(DEFAULT_BOUQUET);
    const b = arrange({ ...DEFAULT_BOUQUET, seed: 42 });
    expect(b.placements.map((p) => p.flower).sort()).toEqual(a.placements.map((p) => p.flower).sort());
    expect(b.placements[0].head).not.toEqual(a.placements[0].head);
  });

  it("keeps heads from piling on top of each other", () => {
    for (const p of PRESETS) {
      const { placements } = arrange(p.bouquet);
      for (let i = 0; i < placements.length; i++) {
        for (let j = i + 1; j < placements.length; j++) {
          const a = placements[i];
          const b = placements[j];
          expect(dist(a.head, b.head), `${p.id}: ${a.flower} vs ${b.flower}`).toBeGreaterThan(
            (a.radius + b.radius) * 0.6,
          );
        }
      }
    }
  });

  it("routes every stem through the tying point", () => {
    for (const p of arrange(DEFAULT_BOUQUET).placements) {
      expect(p.stem[1].y).toBe(BIND_Y);
      expect(Math.hypot(p.stem[1].x, p.stem[1].z)).toBeLessThan(0.1);
      expect(p.stem.at(-1)).toEqual(p.head);
    }
  });

  it("faces every head outward and up", () => {
    for (const p of arrange(DEFAULT_BOUQUET).placements) {
      expect(Math.hypot(p.facing.x, p.facing.y, p.facing.z)).toBeCloseTo(1, 5);
      expect(p.facing.y).toBeGreaterThan(0);
    }
  });

  it("puts spike flowers above the rest", () => {
    const b = Bouquet.parse({
      stems: [
        { flower: "stock", main: "blush", detail: "white", count: 2 },
        { flower: "rose", main: "pink", detail: "rose", count: 6 },
      ],
    });
    const { placements } = arrange(b);
    const spikeTop = Math.min(...placements.filter((p) => p.flower === "stock").map((p) => p.head.y));
    const roseTop = Math.max(...placements.filter((p) => p.flower === "rose").map((p) => p.head.y));
    expect(spikeTop).toBeGreaterThan(roseTop);
  });

  it("handles an empty bouquet", () => {
    const a = arrange(Bouquet.parse({}));
    expect(a.placements).toEqual([]);
    expect(a.bounds.top).toBeGreaterThan(a.bounds.bottom);
  });

  it("measures heads from their specs", () => {
    expect(headRadius(getFlower("sunflower")!)).toBeGreaterThan(headRadius(getFlower("daisy")!));
  });
});

describe("parts", () => {
  it("counts pipe cleaners by colour, including Tobi and leaves", () => {
    const b = Bouquet.parse({
      stems: [{ flower: "lily", main: "white", detail: "pink", count: 2 }],
      greenery: 4,
      tobi: true,
    });
    const lines = Object.fromEntries(pipeCleanerLines(b).map((l) => [l.colour, l.count]));
    expect(lines).toEqual({ white: 6, pink: 2, green: 5, red: 4, black: 4 });
  });

  it("merges identical stems in the florist list", () => {
    const b = Bouquet.parse({
      stems: [
        { flower: "rose", main: "red", detail: "red", count: 3 },
        { flower: "rose", main: "red", detail: "red", count: 2 },
      ],
      greenery: 0,
    });
    expect(floristLines(b)[0]).toEqual({ colour: "red", count: 5, text: "Red roses" });
  });

  it("writes a list you can paste", () => {
    const text = listText(DEFAULT_BOUQUET, "florist");
    expect(text.split("\n")[0]).toBe("Lilies, gerberas and blue daisies: 14 stems");
    expect(text).toContain("White lilies with pink stripes");
  });
});

describe("surprise", () => {
  it("stays inside her palette", () => {
    for (let seed = 1; seed < 30; seed++) {
      const b = surprise({ palette: "her", seed });
      // sage is for eucalyptus, which is greenery rather than a flower colour
      const allowed = new Set<string>([...PALETTES.her.colours, "softblue", "lavender", "yellow", "brown", "sage"]);
      for (const s of b.stems) expect(allowed.has(s.main), `${s.flower} ${s.main}`).toBe(true);
      expect(totalStems(b)).toBeGreaterThan(0);
    }
  });

  it("avoids mixes that were already made when it can", () => {
    const first = surprise({ palette: "her", seed: 3 });
    const second = surprise({ palette: "her", seed: 3, avoid: [signature(first)] });
    expect(signature(second)).not.toBe(signature(first));
  });

  it("keeps Tobi and the card as they were", () => {
    const b = surprise({ palette: "any", seed: 9, keep: { tobi: true, card: { message: "hi" } } });
    expect(b.tobi).toBe(true);
    expect(b.card?.message).toBe("hi");
  });
});
