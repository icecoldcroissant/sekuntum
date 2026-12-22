/*
 * Dates that matter, and how far away they are. Pure date maths on
 * YYYY-MM-DD strings, so it's the same in every time zone and easy to test.
 */

export type Occasion = {
  id: string;
  label: string;
  /** YYYY-MM-DD. For yearly dates, the year is when it started (her birth year, your first date). */
  date: string;
  yearly: boolean;
};

export type Upcoming = {
  occasion: Occasion;
  /** The next time it comes round, YYYY-MM-DD. */
  date: string;
  days: number;
  /** When to order, leaving the florist a couple of days. */
  orderBy: string;
  /** How many years it will have been, for yearly dates with a real starting year. */
  years: number | null;
};

/** Days a florist usually wants to make a bouquet you've designed. */
export const FLORIST_DAYS = 2;

const parse = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return { y, m, d: day };
};
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const fmt = (t: number) => new Date(t).toISOString().slice(0, 10);
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysBetween(from: string, to: string): number {
  const a = parse(from);
  const b = parse(to);
  return Math.round((utc(b.y, b.m, b.d) - utc(a.y, a.m, a.d)) / 86_400_000);
}

export function addDays(date: string, n: number): string {
  const p = parse(date);
  return fmt(utc(p.y, p.m, p.d) + n * 86_400_000);
}

/** In a given year, a yearly date lands here (29 Feb becomes 28 Feb in other years). */
function inYear(date: string, year: number): string {
  const p = parse(date);
  const day = p.m === 2 && p.d === 29 && !leap(year) ? 28 : p.d;
  return fmt(utc(year, p.m, day));
}

/** The next time an occasion comes round, on or after `from`; null if a one-off date has passed. */
export function nextOccurrence(o: Occasion, from: string): string | null {
  if (!o.yearly) return o.date >= from ? o.date : null;
  const year = parse(from).y;
  const thisYear = inYear(o.date, year);
  return thisYear >= from ? thisYear : inYear(o.date, year + 1);
}

/** Every date coming up within `within` days, soonest first. */
export function upcoming(occasions: readonly Occasion[], from: string, within = 370): Upcoming[] {
  return occasions
    .flatMap((occasion) => {
      const date = nextOccurrence(occasion, from);
      if (!date) return [];
      const days = daysBetween(from, date);
      if (days > within) return [];
      const start = parse(occasion.date).y;
      const years = occasion.yearly ? parse(date).y - start : null;
      return [
        {
          occasion,
          date,
          days,
          orderBy: addDays(date, -FLORIST_DAYS),
          years: years !== null && years > 0 && start > 1900 ? years : null,
        },
      ];
    })
    .sort((a, b) => a.days - b.days || a.occasion.label.localeCompare(b.occasion.label));
}

/** "today", "tomorrow", "in 13 days". */
export function whenText(days: number): string {
  return days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

/** "turns 23" for birthdays, "3 years" for anything else yearly. */
export function yearsText(u: Upcoming): string | null {
  if (u.years === null) return null;
  return /birthday/i.test(u.occasion.label) ? `turns ${u.years}` : `${u.years} ${u.years === 1 ? "year" : "years"}`;
}

/** "Sat 4 Jan". */
export function dayText(date: string): string {
  const p = parse(date);
  return new Date(utc(p.y, p.m, p.d)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
