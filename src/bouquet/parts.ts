import { getFlower } from "@/flowers/catalog";
import { FLOWER_COLOURS, type ColourKey } from "@/flowers/palette";
import { SHAPES, totalStems, type Bouquet } from "./schema";

/*
 * What you need to make a bouquet: pipe cleaners by colour when you twist it
 * yourself, or a stem list to send a florist.
 */

export type PartLine = { colour: ColourKey | null; count: number | null; text: string };

const name = (k: ColourKey) => FLOWER_COLOURS[k].name;

export const TOBI_PIPE_CLEANERS = { red: 4, black: 4 } as const;
const LEAF_PIPE_CLEANERS = 0.5;

export function pipeCleanerLines(b: Bouquet): PartLine[] {
  const counts = new Map<ColourKey, number>();
  const add = (k: ColourKey, n: number) => n > 0 && counts.set(k, (counts.get(k) ?? 0) + n);
  for (const s of b.stems) {
    const spec = getFlower(s.flower);
    if (!spec) continue;
    add(s.main as ColourKey, spec.pipeCleaners.main * s.count);
    add(s.detail as ColourKey, spec.pipeCleaners.detail * s.count);
    add("green", spec.pipeCleaners.green * s.count);
  }
  add("green", b.greenery * LEAF_PIPE_CLEANERS);
  if (b.tobi) {
    add("red", TOBI_PIPE_CLEANERS.red);
    add("black", TOBI_PIPE_CLEANERS.black);
  }
  return [...counts.entries()]
    .map(([k, n]) => ({ colour: k, count: Math.ceil(n), text: name(k) }))
    .sort((a, b) => b.count - a.count);
}

/** One kind of flower in one colour, with how many: the numbered lines of a florist brief. */
export type FlowerGroup = { n: number; flower: string; main: ColourKey; detail: ColourKey; count: number; text: string };

export function flowerGroups(b: Pick<Bouquet, "stems">): FlowerGroup[] {
  const merged = new Map<string, { flower: string; main: ColourKey; detail: ColourKey; count: number }>();
  for (const s of b.stems) {
    const key = groupKey(s.flower, s.main, s.detail);
    const m = merged.get(key);
    if (m) m.count += s.count;
    else merged.set(key, { flower: s.flower, main: s.main as ColourKey, detail: s.detail as ColourKey, count: s.count });
  }
  const groups: FlowerGroup[] = [];
  for (const m of merged.values()) {
    const spec = getFlower(m.flower);
    if (!spec) continue;
    const flower = m.count === 1 ? spec.name.toLowerCase() : spec.plural;
    let detail = "";
    if (m.detail !== m.main) {
      const c = name(m.detail).toLowerCase();
      detail = spec.detailLabel === "Second colour" || spec.detailLabel === "Some buds"
        ? `, mixed with ${c}`
        : ` with ${c} ${spec.detailLabel.toLowerCase()}`;
    }
    groups.push({ ...m, n: groups.length + 1, text: `${name(m.main)} ${flower}${detail}` });
  }
  return groups;
}

export const groupKey = (flower: string, main: string, detail: string) => `${flower}|${main}|${detail}`;

/** The wrap in words: "Blush paper over a white inner layer, rose ribbon". */
export function wrapText(b: Pick<Bouquet, "wrap">): string {
  const w = b.wrap;
  const paper = name(w.paper as ColourKey);
  const inner = name(w.inner as ColourKey).toLowerCase();
  const ribbon = name(w.ribbon as ColourKey).toLowerCase();
  switch (w.style) {
    case "none":
      return `${name(w.ribbon as ColourKey)} ribbon tied round the stems`;
    case "cone":
      return `${paper} paper over a ${inner} inner layer, ${ribbon} ribbon`;
    case "korean":
      return `Korean-style layered wrap: ${paper.toLowerCase()} sheets in front, ${inner} sheets behind, ${ribbon} ribbon`;
    case "simple":
      return `${paper} paper, ${ribbon} ribbon`;
    case "kraft":
      return `Kraft paper with ${inner} tissue inside, ${ribbon} ribbon`;
    case "mesh":
      return `${paper} mesh over ${inner} paper, ${ribbon} ribbon`;
    case "cellophane":
      return `Clear cellophane, ${ribbon} ribbon`;
    case "box":
      return `Arranged in a round ${paper.toLowerCase()} flower box, ${ribbon} ribbon`;
    case "basket":
      return `Arranged in a wicker basket, ${ribbon} ribbon on the handle`;
  }
}

/** The colour that stands for the wrap in a list. */
function wrapColour(b: Bouquet): ColourKey {
  const w = b.wrap;
  switch (w.style) {
    case "none":
    case "cellophane":
    case "basket":
      return w.ribbon as ColourKey;
    case "kraft":
      return "brown";
    default:
      return w.paper as ColourKey;
  }
}

export function floristLines(b: Bouquet): PartLine[] {
  const lines: PartLine[] = flowerGroups(b).map((g) => ({ colour: g.main, count: g.count, text: g.text }));
  if (b.greenery) lines.push({ colour: "green", count: b.greenery, text: "leaves or greenery around the edge" });
  lines.push({ colour: wrapColour(b), count: null, text: wrapText(b) });
  if (b.card) lines.push({ colour: null, count: null, text: `Card: "${b.card.message || "For you, with love"}"` });
  if (b.tobi) lines.push({ colour: "red", count: null, text: "Little Tobi (red and black octopus)" });
  return lines;
}

export function listText(b: Bouquet, mode: "pipe" | "florist"): string {
  const lines = mode === "pipe" ? pipeCleanerLines(b) : floristLines(b);
  const title = b.name.trim() || "Bouquet";
  const head = mode === "pipe" ? `${title}: pipe cleaners needed` : `${title}: ${totalStems(b)} stems`;
  const shape = SHAPES.find((s) => s.id === b.shape)?.label ?? "";
  return [
    head,
    ...lines.map((l) => `- ${l.count === null ? "" : `${l.count} `}${l.text}`),
    mode === "florist" ? `Shape: ${shape}` : "Rough count of 30 cm pipe cleaners. Buy a few extra.",
  ].join("\n");
}
