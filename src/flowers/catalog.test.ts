import { describe, expect, it } from "vitest";
import { CATALOG, getFlower } from "./catalog";
import { COLOUR_KEYS } from "./palette";
import { defineFlower, FlowerSpec } from "./schema";

describe("flower catalogue", () => {
  it("every flower passes the spec schema", () => {
    for (const flower of CATALOG) {
      expect(() => FlowerSpec.parse(flower)).not.toThrow();
    }
  });

  it("ids are unique", () => {
    const ids = CATALOG.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("default colours exist in the palette", () => {
    for (const f of CATALOG) {
      expect(COLOUR_KEYS).toContain(f.defaults.main);
      expect(COLOUR_KEYS).toContain(f.defaults.detail);
    }
  });

  it("every flower uses its main colour somewhere", () => {
    for (const f of CATALOG) {
      const parts = [...f.head, ...(f.florets?.parts ?? [])];
      const usesMain = parts.some((p) => (p.kind === "posy" ? p.floret.colour : p.colour) === "main");
      expect(usesMain, f.id).toBe(true);
    }
  });

  it("has the florist's flowers, focal flowers first and greenery last", () => {
    expect(CATALOG.map((f) => f.id)).toEqual([
      "rose",
      "spray-rose",
      "lily",
      "tulip",
      "peony",
      "hydrangea",
      "carnation",
      "lisianthus",
      "chrysanthemum",
      "gerbera",
      "sunflower",
      "daisy",
      "stock",
      "babys-breath",
      "eucalyptus",
    ]);
  });

  it("finds flowers by id", () => {
    expect(getFlower("lily")?.name).toBe("Lily");
    expect(getFlower("nope")).toBeUndefined();
  });
});

const base = {
  id: "test",
  name: "Test",
  plural: "tests",
  genus: "Testus",
  meaning: "A test.",
  detailLabel: "Centre",
  defaults: { main: "white", detail: "pink" },
  stem: {},
  pipeCleaners: { main: 1, detail: 0, green: 1 },
} as const;

describe("defineFlower", () => {
  it("accepts a spray head and fills its defaults", () => {
    const f = defineFlower({
      ...base,
      head: [{ kind: "cluster", twigs: 5, length: 0.4, spread: 0.5, buds: 2, budRadius: 0.05, colour: "main" }],
    });
    const c = f.head[0];
    expect(c.kind === "cluster" && c.altEvery).toBe(0);
  });

  it("accepts florets and fills their size", () => {
    const f = defineFlower({
      ...base,
      head: [{ kind: "bud", radius: 0.07, colour: "leaf" }],
      florets: { from: 0.6, count: 8, parts: [{ kind: "bud", radius: 0.04, colour: "main" }] },
    });
    expect(f.florets?.to).toBe(1);
    expect(f.florets?.size).toEqual([1.2, 0.75]);
  });

  it("rejects florets that end below where they start", () => {
    expect(() =>
      defineFlower({
        ...base,
        head: [{ kind: "bud", radius: 0.07, colour: "leaf" }],
        florets: { from: 0.8, to: 0.5, count: 8, parts: [{ kind: "bud", radius: 0.04, colour: "main" }] },
      }),
    ).toThrow(/florets\.to must be above florets\.from/);
  });

  it("fills in defaults", () => {
    const f = defineFlower({
      id: "test",
      name: "Test",
      plural: "tests",
      genus: "Testus",
      meaning: "A test.",
      detailLabel: "Centre",
      defaults: { main: "white", detail: "pink" },
      head: [{ kind: "petals", count: 5, length: 0.4, width: 0.1, tilt: 45, colour: "main" }],
      stem: {},
      pipeCleaners: { main: 1, detail: 0, green: 1 },
    });
    expect(f.stem.length).toBe(3);
    expect(f.wobble).toBe(0.35);
    const ring = f.head[0];
    expect(ring.kind === "petals" && ring.wire).toBe(0.035);
  });

  it("explains what is wrong with a bad spec", () => {
    expect(() =>
      defineFlower({
        id: "Bad Id",
        name: "Bad",
        plural: "bads",
        genus: "X",
        meaning: "x",
        detailLabel: "x",
        defaults: { main: "white", detail: "pink" },
        head: [{ kind: "petals", count: 0, length: 0.4, width: 0.1, tilt: 45, colour: "#nothex" }],
        stem: {},
        pipeCleaners: { main: 1, detail: 0, green: 1 },
      }),
    ).toThrow(/Bad Id[\s\S]*id[\s\S]*head\.0\.count/);
  });
});
