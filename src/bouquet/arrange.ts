import { getFlower } from "@/flowers/catalog";
import type { ColourKey } from "@/flowers/palette";
import type { FlowerSpec } from "@/flowers/schema";
import { seeded } from "@/three/geometry";
import { isContainer, type Bouquet, type ShapeId, type WrapId } from "./schema";

/*
 * The arranger: turns a bouquet's list of stems into positions in space.
 *
 * 1. Stems are interleaved so the same flower never clumps together, with
 *    spike flowers first so they take the tall centre.
 * 2. Heads are spread over a dome (a spherical cap) on a golden-angle
 *    spiral, the same pattern a sunflower uses to pack its seeds.
 * 3. A few rounds of relaxation push apart any heads that overlap, using
 *    each flower's real head size.
 * 4. The shape (tall, loose, front-facing) stretches, jitters or tilts the
 *    dome, and every stem is routed through one tying point. In a box or a
 *    basket the stems stop short inside it instead.
 *
 * Pure and deterministic: the same bouquet always gives the same layout,
 * and `seed` picks a different layout of the same flowers.
 */

export type Vec3 = { x: number; y: number; z: number };

export type Placement = {
  flower: string;
  main: ColourKey;
  detail: ColourKey;
  /** Where the head sits (for spike flowers, the top of the spike). */
  head: Vec3;
  /** Unit vector the head faces. */
  facing: Vec3;
  /** Stem control points, bottom to top, ending at `head`. */
  stem: Vec3[];
  radius: number;
};

export type Arrangement = {
  placements: Placement[];
  /** Where the wrap's top edge sits. */
  rim: { y: number; radius: number };
  /** Bounding box of the whole bouquet, for framing a camera. */
  bounds: { top: number; bottom: number; halfWidth: number };
};

export const BIND_Y = -2.9;
export const BASE_Y = -4.1;
/** How deep a flower box or basket is, below the rim. */
export const CONTAINER_DEPTH: Partial<Record<WrapId, number>> = { box: 1.5, basket: 1.25 };
/** How far a basket's handle rises above the tallest flower. */
export const HANDLE_RISE = 0.45;
const DEG = Math.PI / 180;

const SHAPE: Record<ShapeId, { cap: number; sx: number; sy: number; cy: number; tilt: number; jitter: number }> = {
  dome: { cap: 62, sx: 1, sy: 1, cy: -1.6, tilt: 0, jitter: 0 },
  tall: { cap: 48, sx: 0.78, sy: 1.35, cy: -2.1, tilt: 0, jitter: 0 },
  loose: { cap: 70, sx: 1.05, sy: 0.9, cy: -1.5, tilt: 0, jitter: 0.22 },
  front: { cap: 64, sx: 1, sy: 1, cy: -1.75, tilt: 32, jitter: 0 },
};

/** How much room a flower's head takes, from its spec. */
function partsRadius(parts: readonly FlowerSpec["head"][number][]): number {
  let r = 0.15;
  for (const p of parts) {
    if (p.kind === "petals") r = Math.max(r, p.length * Math.sin(Math.min(p.tilt, 90) * DEG) + p.wire);
    else if (p.kind === "cluster") r = Math.max(r, p.length * p.spread + p.budRadius);
    else if (p.kind === "bud" || p.kind === "coil") r = Math.max(r, p.radius);
    else if (p.kind === "stamens") r = Math.max(r, p.spread);
    else if (p.kind === "posy") r = Math.max(r, p.radius + p.floret.length * 0.6);
  }
  return r;
}

/** Spikes stand in the middle, foliage fans out round the edge, flowers go everywhere else. */
export function roleOf(spec: FlowerSpec): "spike" | "foliage" | "flower" {
  if (spec.role === "foliage") return "foliage";
  if (spec.role === "spike" || (spec.florets && spec.florets.stalk === 0)) return "spike";
  return "flower";
}

/** How much room a flower's head takes, from its spec. */
export function headRadius(spec: FlowerSpec): number {
  const role = roleOf(spec);
  if (role !== "flower") return 0.3;
  const head = partsRadius(spec.head) * spec.headScale;
  const f = spec.florets;
  if (!f) return head;
  // a spray: little flowers out on side stalks, round the main one
  const reach = f.stalk * Math.sin(f.angle * DEG) + partsRadius(f.parts) * f.size[0];
  return Math.max(head, reach * 0.85);
}

const isFiller = (s: FlowerSpec) =>
  s.head.some((p) => p.kind === "cluster") || (roleOf(s) === "flower" && headRadius(s) < 0.42);

type Stem = { flower: string; main: ColourKey; detail: ColourKey; spec: FlowerSpec };

function interleave(b: Bouquet): Stem[] {
  const groups = b.stems
    .map((g) => ({ g, spec: getFlower(g.flower) }))
    .filter((x): x is { g: (typeof b.stems)[number]; spec: FlowerSpec } => !!x.spec);
  const spikes: Stem[] = [];
  const others: Stem[] = [];
  const foliage: Stem[] = [];
  const longest = Math.max(0, ...groups.map((x) => x.g.count));
  for (let i = 0; i < longest; i++) {
    for (const { g, spec } of groups) {
      if (i >= g.count) continue;
      const stem = { flower: g.flower, main: g.main as ColourKey, detail: g.detail as ColourKey, spec };
      const role = roleOf(spec);
      (role === "spike" ? spikes : role === "foliage" ? foliage : others).push(stem);
    }
  }
  // the spiral fills from the middle out, so foliage put last ends up round the edge
  return [...spikes, ...others, ...foliage];
}

const len = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const norm = (v: Vec3): Vec3 => {
  const l = len(v) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
};

/** Keep a direction inside the cap: no more than `cap` radians from straight up. */
function clampToCap(d: Vec3, cap: number): Vec3 {
  const polar = Math.acos(Math.max(-1, Math.min(1, d.y)));
  if (polar <= cap) return d;
  const az = Math.atan2(d.z, d.x);
  return { x: Math.sin(cap) * Math.cos(az), y: Math.cos(cap), z: Math.sin(cap) * Math.sin(az) };
}

export function arrange(b: Bouquet): Arrangement {
  const stems = interleave(b);
  const n = stems.length;
  const shape = SHAPE[b.shape];
  const cap = shape.cap * DEG;
  const rand = seeded(b.seed * 7919);

  if (n === 0) {
    return {
      placements: [],
      rim: { y: -1.1, radius: 1.2 },
      bounds: { top: -0.5, bottom: BASE_Y - 0.2, halfWidth: 2 },
    };
  }

  const radii = stems.map((s) => headRadius(s.spec));
  // The dome must be big enough to hold every head side by side.
  const area = radii.reduce((a, r) => a + Math.PI * r * r, 0) * 1.2;
  const R = Math.max(1.3, Math.sqrt(area / (2 * Math.PI * (1 - Math.cos(cap)))));

  // Golden-angle spiral over the cap.
  const turn0 = rand() * Math.PI * 2;
  let dirs: Vec3[] = stems.map((_, i) => {
    const polar = cap * Math.sqrt((i + 0.5) / n);
    const az = turn0 + i * 137.508 * DEG;
    return { x: Math.sin(polar) * Math.cos(az), y: Math.cos(polar), z: Math.sin(polar) * Math.sin(az) };
  });

  // Relax: push overlapping heads apart along the dome.
  for (let iter = 0; iter < 40; iter++) {
    let moved = false;
    const pts = dirs.map((d) => ({ x: d.x * R, y: d.y * R, z: d.z * R }));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const need = (radii[i] + radii[j]) * 0.92;
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const dz = pts[i].z - pts[j].z;
        const dist = Math.hypot(dx, dy, dz) || 1e-6;
        if (dist >= need) continue;
        const push = ((need - dist) / dist) * 0.5;
        pts[i].x += dx * push;
        pts[i].y += dy * push;
        pts[i].z += dz * push;
        pts[j].x -= dx * push;
        pts[j].y -= dy * push;
        pts[j].z -= dz * push;
        moved = true;
      }
    }
    dirs = pts.map((p) => clampToCap(norm(p), cap));
    if (!moved) break;
  }

  const placements: Placement[] = stems.map((s, i) => {
    let d = dirs[i];
    if (shape.jitter) {
      const polar = Math.acos(d.y) * (1 + (rand() - 0.5) * shape.jitter);
      const az = Math.atan2(d.z, d.x) + (rand() - 0.5) * shape.jitter * 2;
      d = { x: Math.sin(polar) * Math.cos(az), y: Math.cos(polar), z: Math.sin(polar) * Math.sin(az) };
    }
    if (shape.tilt) {
      const t = shape.tilt * DEG;
      d = { x: d.x, y: d.y * Math.cos(t) - d.z * Math.sin(t), z: d.y * Math.sin(t) + d.z * Math.cos(t) };
    }
    const reach = R * (isFiller(s.spec) ? 0.93 : 1) * (shape.jitter ? 0.92 + rand() * 0.16 : 1);
    const head: Vec3 = { x: d.x * reach * shape.sx, y: shape.cy + d.y * reach * shape.sy, z: d.z * reach * shape.sx };
    if (shape.tilt) head.y -= head.z * 0.35; // back row stands taller
    const facing = norm({ x: d.x * shape.sx, y: d.y * shape.sy, z: d.z * shape.sx });

    // a spike's flowers run down its stem, so its tip stands well above the dome;
    // greenery reaches a little past the flowers, not far out like a stick
    const role = roleOf(s.spec);
    const out = role === "spike" ? 1.1 : role === "foliage" ? 0.45 : 0;
    const top = { x: head.x + facing.x * out, y: head.y + facing.y * out, z: head.z + facing.z * out };
    const base = { x: (rand() - 0.5) * 0.14, y: BASE_Y, z: (rand() - 0.5) * 0.14 };
    const bind = { x: base.x * 0.5, y: BIND_Y, z: base.z * 0.5 };
    const mid = { x: top.x * 0.3, y: BIND_Y + (top.y - BIND_Y) * 0.45, z: top.z * 0.3 };

    return {
      flower: s.flower,
      main: s.main,
      detail: s.detail,
      head: top,
      facing,
      stem: [base, bind, mid, top],
      radius: radii[i],
    };
  });

  const heads = placements.map((p) => p.head);
  const radial = heads.map((h) => Math.hypot(h.x, h.z));
  // the wrap fits the flowers; sprigs of greenery are meant to spill out past it
  const flowers = stems.map((st, i) => (roleOf(st.spec) === "foliage" ? -1 : i)).filter((i) => i >= 0);
  const fit = flowers.length ? flowers : heads.map((_, i) => i);
  const rimY = Math.max(-2.3, Math.min(-0.4, Math.min(...fit.map((i) => heads[i].y)) - 0.3));
  const rimRadius = Math.max(0.7, Math.max(...fit.map((i) => radial[i])) * 0.8);
  const maxR = Math.max(...fit.map((i) => radii[i]));
  let top = Math.max(...heads.map((h, i) => h.y + (fit.includes(i) ? radii[i] : 0)));
  let bottom = BASE_Y - 0.2;

  // greenery reaches past the wrap, so its stem must stay inside until the rim, then lean out
  const isFoliage = stems.map((st) => roleOf(st.spec) === "foliage");
  placements.forEach((p, i) => {
    if (!isFoliage[i]) return;
    const t = p.stem.at(-1)!;
    p.stem = [p.stem[0], p.stem[1], { x: t.x * 0.4, y: rimY - 0.1, z: t.z * 0.4 }, t];
  });

  const depth = CONTAINER_DEPTH[b.wrap.style];
  if (isContainer(b.wrap.style) && depth) {
    // in a box or basket each stem drops straight down and stops inside it
    const floor = rimY - depth + 0.2;
    placements.forEach((p, i) => {
      const t = p.stem.at(-1)!;
      const lean = isFoliage[i] ? 0.4 : 0.8;
      p.stem = [
        { x: t.x * 0.3, y: floor, z: t.z * 0.3 },
        { x: t.x * lean, y: rimY - 0.15, z: t.z * lean },
        t,
      ];
    });
    bottom = rimY - depth - 0.15;
    if (b.wrap.style === "basket") top += HANDLE_RISE + 0.1;
  }

  return {
    placements,
    rim: { y: rimY, radius: rimRadius },
    bounds: {
      top,
      bottom,
      // frame the flowers; sprigs spilling past the edge may be cropped a little
      halfWidth: Math.max(rimRadius * 1.25, Math.max(...fit.map((i) => radial[i])) + maxR, Math.max(...radial) * 0.9),
    },
  };
}
