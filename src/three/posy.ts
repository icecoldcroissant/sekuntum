import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PosyPart } from "@/flowers/schema";
import { DEFAULT_HINTS, freshPetal } from "./fresh";
import { petalCurve, seeded } from "./geometry";

/*
 * A ball of tiny flowers (hydrangea). Forty-odd florets of four petals each
 * would be a couple of hundred separate meshes, so the whole ball is baked
 * into one geometry per colour: one draw call however many florets it has.
 */

const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const cache = new Map<string, PosyGeometry>();

export type PosyGeometry = {
  /** Fresh look: every petal, colours baked in. Pipe look: the main-colour loops. */
  main: THREE.BufferGeometry;
  /** Pipe look only: loops in the alternate colour. */
  alt: THREE.BufferGeometry | null;
  /** The little dot in each floret. */
  centres: THREE.BufferGeometry | null;
};

type Floret = { matrix: THREE.Matrix4; alt: boolean };

function florets(part: PosyPart): Floret[] {
  const rand = seeded(part.count * 131 + Math.round(part.radius * 1000));
  const cap = part.cap * DEG;
  const out: Floret[] = [];
  for (let i = 0; i < part.count; i++) {
    const polar = cap * Math.sqrt((i + 0.5) / part.count);
    const az = i * 137.508 * DEG + (rand() - 0.5) * 0.3;
    const dir = new THREE.Vector3(Math.sin(polar) * Math.cos(az), Math.cos(polar), Math.sin(polar) * Math.sin(az));
    // the ball sits on top of the stem: its bottom edge, not its centre, is at the stem tip
    const at = new THREE.Vector3(dir.x * part.radius, (dir.y + 0.35) * part.radius * part.squash, dir.z * part.radius);
    const normal = new THREE.Vector3(dir.x, dir.y / part.squash, dir.z).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, normal);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, rand() * Math.PI * 2));
    const s = 0.85 + rand() * 0.3;
    out.push({
      matrix: new THREE.Matrix4().compose(at, q, new THREE.Vector3(s, s, s)),
      alt: part.altEvery > 0 && !!part.altColour && i % part.altEvery === 0,
    });
  }
  return out;
}

function petalMatrices(part: PosyPart): THREE.Matrix4[] {
  const f = part.floret;
  return Array.from({ length: f.count }, (_, k) => {
    const turn = new THREE.Matrix4().makeRotationY((f.twist + (k * 360) / f.count) * DEG);
    return turn.multiply(new THREE.Matrix4().makeRotationX(f.tilt * DEG));
  });
}

export function posyGeometry(part: PosyPart, look: "fresh" | "pipe", colours: { main: string; alt: string }): PosyGeometry {
  const key = `${look}:${JSON.stringify(part)}:${look === "fresh" ? `${colours.main}:${colours.alt}` : ""}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const placed = florets(part);
  const petals = petalMatrices(part);
  const f = part.floret;
  const pieces = { main: [] as THREE.BufferGeometry[], alt: [] as THREE.BufferGeometry[], centres: [] as THREE.BufferGeometry[] };

  let shapeMain: THREE.BufferGeometry;
  let shapeAlt: THREE.BufferGeometry;
  if (look === "fresh") {
    const hints = { ...DEFAULT_HINTS, ...f.fresh };
    shapeMain = freshPetal(f.length, f.width, f.curl, hints, { main: colours.main }, true);
    shapeAlt = freshPetal(f.length, f.width, f.curl, hints, { main: colours.alt }, true);
  } else {
    // a lighter tube than a full-size petal: these loops are tiny
    shapeMain = shapeAlt = new THREE.TubeGeometry(petalCurve(f.length, f.width, f.curl), 20, f.wire, 5, true);
  }
  const dot = part.centre ? new THREE.SphereGeometry(f.length * 0.16, 8, 6) : null;

  for (const fl of placed) {
    for (const pm of petals) {
      const g = (fl.alt ? shapeAlt : shapeMain).clone().applyMatrix4(fl.matrix.clone().multiply(pm));
      (look === "pipe" && fl.alt ? pieces.alt : pieces.main).push(g);
    }
    if (dot) pieces.centres.push(dot.clone().applyMatrix4(fl.matrix));
  }

  const merge = (list: THREE.BufferGeometry[]) => {
    if (list.length === 0) return null;
    const g = mergeGeometries(list, false);
    list.forEach((x) => x.dispose());
    return g;
  };
  const out: PosyGeometry = {
    main: merge(pieces.main) ?? new THREE.BufferGeometry(),
    alt: merge(pieces.alt),
    centres: merge(pieces.centres),
  };
  if (look === "pipe") shapeMain.dispose();
  dot?.dispose();
  cache.set(key, out);
  return out;
}

/** How far a posy reaches from the stem tip, for spacing heads in a bouquet. */
export function posyRadius(part: PosyPart): number {
  return part.radius + part.floret.length * 0.6;
}
