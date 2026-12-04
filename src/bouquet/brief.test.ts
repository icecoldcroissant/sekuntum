import { describe, expect, it } from "vitest";
import { briefRows, briefText, budgetText, pickupText } from "./brief";
import { flowerGroups } from "./parts";
import { Bouquet } from "./schema";

const bouquet = Bouquet.parse({
  name: "Her favourites",
  stems: [
    { flower: "lily", main: "white", detail: "pink", count: 3 },
    { flower: "peony", main: "blush", detail: "pink", count: 2 },
    { flower: "lily", main: "white", detail: "pink", count: 1 },
  ],
  card: { message: "for you, with love" },
  brief: { budget: 150, size: "medium", pickup: "2026-12-05T18:00", swapOk: false, notes: "No thorns please" },
});

describe("florist brief", () => {
  it("numbers each kind of flower once, adding up repeats", () => {
    const groups = flowerGroups(bouquet);
    expect(groups.map((g) => [g.n, g.flower, g.count])).toEqual([
      [1, "lily", 4],
      [2, "peony", 2],
    ]);
    expect(groups[0].text).toBe("White lilies with pink stripes");
  });

  it("writes pickup times the way people say them", () => {
    expect(pickupText("2026-12-05T18:00")).toBe("Saturday 5 Dec, 6:00 pm");
    expect(pickupText("2026-12-07T09:30")).toBe("Monday 7 Dec, 9:30 am");
    expect(pickupText("2026-12-07")).toBe("Monday 7 Dec");
    expect(pickupText("tomorrow")).toBeNull();
    expect(pickupText(null)).toBeNull();
  });

  it("writes the budget in ringgit and skips it when empty", () => {
    expect(budgetText(150)).toBe("around RM150");
    expect(budgetText(1200)).toBe("around RM1,200");
    expect(budgetText(null)).toBeNull();
  });

  it("lists every detail the florist needs", () => {
    const labels = briefRows(bouquet).map((r) => r.label);
    expect(labels).toEqual(["Wrap", "Greenery", "Shape", "Size", "Budget", "Pickup", "Card", "Swaps", "Notes"]);
  });

  it("makes a message ready for WhatsApp, with the link when there is one", () => {
    const text = briefText(bouquet, "https://sekuntum.vercel.app/b/abc");
    expect(text).toContain("*Her favourites* (6 stems)");
    expect(text).toContain("1. 4 × White lilies with pink stripes");
    expect(text).toContain("Budget: around RM150");
    expect(text).toContain("Swaps: Please ask me before swapping anything");
    expect(text).toContain("See it in 3D: https://sekuntum.vercel.app/b/abc");
  });

  it("old saved bouquets without a brief still read", () => {
    const old = Bouquet.parse({ stems: [{ flower: "rose", main: "red", detail: "red", count: 12 }] });
    expect(old.brief).toEqual({ budget: null, size: null, pickup: null, swapOk: true, notes: "" });
  });
});

describe("links without an account", () => {
  it("packs a bouquet into a short string and back", async () => {
    const { packBouquet, unpackBouquet } = await import("./pack");
    const packed = await packBouquet(bouquet);
    expect(packed.startsWith("z.")).toBe(true);
    expect(packed.length).toBeLessThan(900);
    expect(packed).toMatch(/^z\.[A-Za-z0-9_-]+$/);
    expect(await unpackBouquet(packed)).toEqual(bouquet);
  });

  it("rejects anything that isn't a bouquet", async () => {
    const { unpackBouquet } = await import("./pack");
    expect(await unpackBouquet("z.nonsense")).toBeNull();
    expect(await unpackBouquet("hello")).toBeNull();
    expect(await unpackBouquet(`j.${btoa('{"stems":[{"flower":"cactus"}]}')}`)).toBeNull();
  });
});
