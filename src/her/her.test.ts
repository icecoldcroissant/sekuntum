import { describe, expect, it } from "vitest";
import { mainOf, readGiven, recentMains, today } from "@/bouquet/given";
import { Bouquet } from "@/bouquet/schema";
import { surprise } from "@/bouquet/surprise";
import { addDays, daysBetween, nextOccurrence, upcoming, yearsText, type Occasion } from "./occasions";
import { readProfile } from "./profile";

const bd: Occasion = { id: "a", label: "Her birthday", date: "2004-01-04", yearly: true };
const anniv: Occasion = { id: "b", label: "Our anniversary", date: "2023-06-10", yearly: true };
const trip: Occasion = { id: "c", label: "Date trip", date: "2027-01-05", yearly: false };

describe("dates that matter", () => {
  it("counts days across a month and a year", () => {
    expect(daysBetween("2026-12-22", "2027-01-04")).toBe(13);
    expect(addDays("2027-01-04", -2)).toBe("2027-01-02");
  });

  it("finds the next birthday, this year or next", () => {
    expect(nextOccurrence(bd, "2026-12-22")).toBe("2027-01-04");
    expect(nextOccurrence(bd, "2027-01-04")).toBe("2027-01-04");
    expect(nextOccurrence(bd, "2027-01-05")).toBe("2028-01-04");
  });

  it("drops one-off dates once they've passed", () => {
    expect(nextOccurrence(trip, "2026-12-22")).toBe("2027-01-05");
    expect(nextOccurrence(trip, "2027-01-06")).toBeNull();
  });

  it("keeps a 29 February birthday in other years", () => {
    expect(nextOccurrence({ ...bd, date: "2004-02-29" }, "2026-12-22")).toBe("2027-02-28");
  });

  it("lists what's coming up, soonest first, with when to order", () => {
    const list = upcoming([anniv, bd, trip], "2026-12-22");
    expect(list.map((u) => u.occasion.id)).toEqual(["a", "c", "b"]);
    expect(list[0]).toMatchObject({ date: "2027-01-04", days: 13, orderBy: "2027-01-02", years: 23 });
    expect(yearsText(list[0])).toBe("turns 23");
    expect(yearsText(list[2])).toBe("4 years");
    expect(upcoming([anniv, bd], "2026-12-22", 30)).toHaveLength(1);
  });
});

describe("given history", () => {
  it("reads old saves that only had a date", () => {
    expect(readGiven(undefined, "2026-12-01T09:30:00.000Z")).toMatchObject({ on: "2026-12-01", occasion: null, photo: null });
    expect(readGiven(undefined, null)).toBeNull();
  });

  it("reads a full record and rejects a bad one", () => {
    const g = readGiven({ on: "2026-12-20", occasion: "Birthday", reaction: 5, price: 180, florist: "Bloom", note: "", photo: null });
    expect(g?.reaction).toBe(5);
    expect(readGiven({ on: "yesterday" })).toBeNull();
  });

  it("knows a bouquet's leading flower and colour", () => {
    const b = Bouquet.parse({
      stems: [
        { flower: "rose", main: "pink", detail: "rose", count: 3 },
        { flower: "rose", main: "white", detail: "blush", count: 4 },
        { flower: "lily", main: "white", detail: "pink", count: 5 },
      ],
    });
    expect(mainOf(b)).toBe("rose:white");
  });

  it("takes the last three given, newest first", () => {
    const make = (flower: string, on: string | null) => ({
      bouquet: Bouquet.parse({ stems: [{ flower, main: "pink", detail: "pink", count: 3 }] }),
      given: on ? readGiven({ on }) : null,
    });
    const saved = [make("rose", "2026-10-01"), make("lily", "2026-12-01"), make("tulip", null), make("peony", "2026-11-01"), make("daisy", "2026-01-01")];
    expect(recentMains(saved)).toEqual(["lily:pink", "peony:pink", "rose:pink"]);
  });

  it("today is a plain date", () => {
    expect(today(new Date(2027, 0, 4, 23, 30))).toBe("2027-01-04");
  });
});

describe("her profile", () => {
  it("keeps what still reads when part of it is off", () => {
    const p = readProfile({ name: "Sayang", colours: ["white", "not-a-colour"], flowers: ["lily"], occasions: [bd] });
    expect(p.name).toBe("Sayang");
    expect(p.colours).toEqual([]);
    expect(p.flowers).toEqual(["lily"]);
    expect(p.occasions).toHaveLength(1);
  });
});

describe("surprise me with her profile", () => {
  const her = { colours: ["white", "pink"], flowers: ["lily", "peony"], avoidFlowers: ["sunflower", "carnation", "gerbera"], avoidColours: ["red"] };

  it("never uses a flower or colour she doesn't like", () => {
    for (let seed = 1; seed < 60; seed++) {
      const b = surprise({ palette: "her", seed, her });
      for (const s of b.stems) {
        expect(her.avoidFlowers).not.toContain(s.flower);
        if (s.flower !== "eucalyptus") expect(["white", "pink", "yellow"]).toContain(s.main);
      }
    }
  });

  it("leans toward her favourites", () => {
    let withFav = 0;
    for (let seed = 1; seed < 80; seed++) {
      const b = surprise({ palette: "her", seed, her });
      if (b.stems.some((s) => her.flowers.includes(s.flower))) withFav++;
    }
    expect(withFav / 79).toBeGreaterThan(0.6);
  });

  it("doesn't lead with what she just got", () => {
    for (let seed = 1; seed < 40; seed++) {
      const first = surprise({ palette: "her", seed });
      const lead = mainOf(first)!;
      const again = surprise({ palette: "her", seed, recent: [lead] });
      expect(mainOf(again)).not.toBe(lead);
    }
  });
});
