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

  it("every head uses the main colour somewhere", () => {
    for (const f of CATALOG) {
      const usesMain = f.head.some((p) => "colour" in p && p.colour === "main");
      expect(usesMain, f.id).toBe(true);
    }
  });

  it("finds flowers by id", () => {
    expect(getFlower("lily")?.name).toBe("Lily");
    expect(getFlower("nope")).toBeUndefined();
  });
});

describe("defineFlower", () => {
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
