import { describe, expect, it } from "vitest";
import { getFlower } from "@/flowers/catalog";
import { arrange, BASE_Y, CONTAINER_DEPTH, headRadius, roleOf } from "./arrange";
import { floristLines, wrapText } from "./parts";
import { Bouquet, WRAPS, wrapSlots, type BouquetInput } from "./schema";

const make = (input: Partial<BouquetInput>) =>
  Bouquet.parse({
    stems: [
      { flower: "rose", main: "pink", detail: "rose", count: 5 },
      { flower: "hydrangea", main: "white", detail: "blush", count: 1 },
      { flower: "eucalyptus", main: "sage", detail: "sage", count: 3 },
    ],
    ...input,
  });

describe("wraps", () => {
  it("every wrap has words for the florist", () => {
    for (const w of WRAPS) {
      const text = wrapText(make({ wrap: { style: w.id, paper: "blush", inner: "white", ribbon: "rose" } }));
      expect(text.length, w.id).toBeGreaterThan(10);
      expect(text.toLowerCase(), w.id).toContain("rose");
    }
  });

  it("names each wrap the way a florist would", () => {
    const say = (style: (typeof WRAPS)[number]["id"]) =>
      wrapText(make({ wrap: { style, paper: "blush", inner: "white", ribbon: "pink" } }));
    expect(say("korean")).toBe("Korean-style layered wrap: blush sheets in front, white sheets behind, pink ribbon");
    expect(say("kraft")).toBe("Kraft paper with white tissue inside, pink ribbon");
    expect(say("box")).toBe("Arranged in a round blush flower box, pink ribbon");
    expect(say("cellophane")).toBe("Clear cellophane, pink ribbon");
  });

  it("only offers the colours a wrap actually uses", () => {
    expect(wrapSlots("cone").map(([k]) => k)).toEqual(["paper", "inner"]);
    expect(wrapSlots("kraft")).toEqual([["inner", "Tissue"]]);
    expect(wrapSlots("basket")).toEqual([]);
  });

  it("old saved bouquets still read", () => {
    const b = Bouquet.parse({ wrap: { style: "simple", paper: "blush", inner: "white", ribbon: "rose" } });
    expect(b.wrap.style).toBe("simple");
    expect(Bouquet.safeParse({ wrap: { style: "bag" } }).success).toBe(false);
  });

  it("lists the wrap last among the flowers", () => {
    const lines = floristLines(make({ wrap: { style: "basket", paper: "blush", inner: "white", ribbon: "rose" }, greenery: 0 }));
    expect(lines.at(-1)?.text).toContain("basket");
  });
});

describe("boxes and baskets", () => {
  it("stems stop inside the box instead of running down to a tie", () => {
    const b = make({ wrap: { style: "box", paper: "blush", inner: "white", ribbon: "rose" } });
    const a = arrange(b);
    const floor = a.rim.y - CONTAINER_DEPTH.box!;
    for (const p of a.placements) expect(p.stem[0].y).toBeGreaterThan(floor);
    expect(a.bounds.bottom).toBeGreaterThan(BASE_Y);
  });

  it("leaves room above the flowers for a basket's handle", () => {
    const wrapped = arrange(make({}));
    const basket = arrange(make({ wrap: { style: "basket", paper: "blush", inner: "white", ribbon: "rose" } }));
    expect(basket.bounds.top).toBeGreaterThan(wrapped.bounds.top + 0.3);
  });
});

describe("new flowers in a bouquet", () => {
  it("knows what each flower is for", () => {
    expect(roleOf(getFlower("eucalyptus")!)).toBe("foliage");
    expect(roleOf(getFlower("stock")!)).toBe("spike");
    expect(roleOf(getFlower("spray-rose")!)).toBe("flower");
    expect(roleOf(getFlower("hydrangea")!)).toBe("flower");
  });

  it("gives a hydrangea a big head and a spray rose room for its side flowers", () => {
    expect(headRadius(getFlower("hydrangea")!)).toBeGreaterThan(headRadius(getFlower("rose")!));
    expect(headRadius(getFlower("spray-rose")!)).toBeGreaterThan(0.3);
  });

  it("puts eucalyptus round the edge and fits the wrap to the flowers", () => {
    const b = make({});
    const a = arrange(b);
    const out = (p: (typeof a.placements)[number]) => Math.hypot(p.head.x, p.head.z);
    const euc = a.placements.filter((p) => p.flower === "eucalyptus").map(out);
    const roses = a.placements.filter((p) => p.flower === "rose").map(out);
    expect(Math.min(...euc)).toBeGreaterThan(Math.max(...roses) * 0.9);
    expect(a.rim.radius).toBeLessThan(Math.max(...euc));
  });
});
