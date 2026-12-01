import { getFlower } from "@/flowers/catalog";
import type { Bouquet } from "./schema";

/** "4 lilies, 2 gerberas, 6 daisies" */
export function summarise(b: Pick<Bouquet, "stems">): string {
  const counts = new Map<string, number>();
  for (const s of b.stems) counts.set(s.flower, (counts.get(s.flower) ?? 0) + s.count);
  return [...counts.entries()]
    .map(([id, n]) => {
      const spec = getFlower(id);
      if (!spec) return "";
      return `${n} ${n === 1 ? spec.name.toLowerCase() : spec.plural}`;
    })
    .filter(Boolean)
    .join(", ");
}
