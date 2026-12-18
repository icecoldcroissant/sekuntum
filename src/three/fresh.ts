import * as THREE from "three";

/*
 * The fresh-flower look.
 *
 * Where the pipe-cleaner look bends a fuzzy wire into the outline of a petal,
 * the fresh look fills the petal in: a curved surface that can cup inward,
 * recurve at the tip and ruffle at the edge. Colour is baked into the surface
 * (deeper at the base, a stripe down the middle for lilies, a tinted throat),
 * so one shared material draws every petal in the scene.
 */

export type PetalShape = "round" | "lance" | "heart" | "strap" | "fan";

export type FreshHints = {
  shape: PetalShape;
  /** How much the edges fold toward the centre of the flower. */
  cup: number;
  /** Waviness along the edge. */
  ruffle: number;
  /** Width multiplier against the pipe-cleaner petal. */
  wide: number;
  /** How far the top corners roll back outward (rose petals). */
  roll: number;
  /** Little teeth along the tip (carnations, gerberas). */
  fringe: number;
};

export const DEFAULT_HINTS: FreshHints = { shape: "round", cup: 0.2, ruffle: 0, wide: 1.15, roll: 0, fringe: 0 };

const cache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
}
const r = (n: number) => Math.round(n * 1000) / 1000;
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Half-width of a petal at `u` (0 = base, 1 = tip), as a fraction of its widest. */
function profile(shape: PetalShape, u: number): number {
  switch (shape) {
    case "lance":
      // narrow claw, widest just under halfway, long pointed tip
      return Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.8) * (1 - 0.3 * u);
    case "heart": {
      // broad and rounded, with a small notch at the tip
      const body = Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.7))));
      return body * (1 - 0.06 * smoothstep(0.88, 1, u));
    }
    case "strap":
      // parallel sides and a rounded tip (gerbera, daisy rays)
      return Math.sqrt(smoothstep(0, 0.16, u)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.8) / 0.2, 2)));
    case "fan":
      // a narrow claw opening into a broad, square-ended tip (carnations)
      return 0.12 + 0.88 * Math.pow(smoothstep(0, 0.95, u), 0.75);
    default:
      // rounded tip: a soft spoon shape
      return Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.72)))) * (0.35 + 0.65 * smoothstep(0, 0.4, u));
  }
}

type PetalColours = {
  main: string;
  /** A stripe up the middle (lily markings). */
  stripe?: string | null;
  /** A tint at the base of the petal. */
  throat?: string | null;
  /** A coloured rim (picotee lisianthus). */
  edge?: string | null;
};

/**
 * One petal as a filled surface. It grows along +y, its width runs along x,
 * and `curl` bends the tip toward +z (outward once the petal is tilted),
 * matching the pipe-cleaner petal so the same layouts work for both looks.
 */
export function freshPetal(
  length: number,
  width: number,
  curl: number,
  hints: FreshHints,
  colours: PetalColours,
  /** Fewer triangles for tiny petals (hydrangea florets). */
  coarse = false,
): THREE.BufferGeometry {
  const key = `fp:${r(length)}:${r(width)}:${r(curl)}:${hints.shape}:${r(hints.cup)}:${r(hints.ruffle)}:${r(hints.wide)}:${r(hints.roll)}:${r(hints.fringe)}:${colours.main}:${colours.stripe ?? ""}:${colours.throat ?? ""}:${colours.edge ?? ""}:${coarse ? 1 : 0}`;
  return cached(key, () => {
    const nu = coarse ? 6 : hints.fringe > 0 ? 22 : 20;
    const nv = coarse ? 4 : hints.fringe > 0 ? 24 : 14;
    const w = width * hints.wide;
    const positions: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const main = new THREE.Color(colours.main);
    const stripe = colours.stripe ? new THREE.Color(colours.stripe) : null;
    const throat = colours.throat ? new THREE.Color(colours.throat) : null;
    const edge = colours.edge ? new THREE.Color(colours.edge) : null;
    const white = new THREE.Color("#ffffff");
    // the base of a petal is a deeper, richer version of its colour, not a greyer one
    const deep = main.clone().offsetHSL(0, 0.12, -0.16);
    const c = new THREE.Color();

    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const half = w * profile(hints.shape, u);
      for (let j = 0; j <= nv; j++) {
        const v = (j / nv) * 2 - 1;
        const x = v * half;
        let y = length * u;
        // fringe: the tip is cut into small teeth
        if (hints.fringe > 0) y -= length * hints.fringe * Math.pow(Math.abs(Math.sin(v * 7.5)), 1.5) * smoothstep(0.82, 1, u);
        let z = curl * u * u;
        // cup: the edges fold in toward the flower's centre (-z)
        z -= hints.cup * half * v * v;
        // roll: toward the tip the edges turn back outward, the way a rose petal's corners do
        if (hints.roll > 0) z += hints.roll * half * Math.pow(Math.abs(v), 2.5) * smoothstep(0.5, 1, u) * 0.95;
        // a soft groove down the midrib
        z -= 0.012 * (1 - v * v) * smoothstep(0, 0.3, u);
        // ruffle: waves that grow toward the edge and the tip
        if (hints.ruffle > 0) {
          z += hints.ruffle * w * 0.2 * Math.sin(u * 7 + v * 1.8) * Math.pow(Math.abs(v), 2.5) * smoothstep(0.2, 0.9, u);
        }
        positions.push(x, y, z);
        uvs.push((v + 1) / 2, u);

        c.copy(main);
        // deeper at the base, where petals sit in each other's shade
        c.lerp(deep, 0.75 * (1 - smoothstep(0, 0.5, u)));
        if (throat) c.lerp(throat, 0.55 * (1 - smoothstep(0.05, 0.32, u)));
        if (stripe) {
          const s = Math.exp(-Math.pow(v / 0.3, 2)) * smoothstep(0.06, 0.25, u) * (1 - smoothstep(0.62, 0.95, u));
          c.lerp(stripe, 0.92 * s);
        }
        if (edge) c.lerp(edge, 0.9 * smoothstep(0.55, 0.95, Math.max(Math.abs(v), u * 0.92)) * smoothstep(0.25, 0.6, u));
        // edges catch the light and look thinner
        c.lerp(white, 0.1 * Math.pow(Math.abs(v), 4) * smoothstep(0.3, 1, u));
        colors.push(c.r, c.g, c.b);
      }
    }

    const index: number[] = [];
    const row = nv + 1;
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * row + j;
        const b = a + row;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  });
}

/** A leaf: a pointed surface folded along a paler midrib. */
export function freshLeaf(length: number, width: number, curl: number, hex: string, rib: string) {
  return cached(`fl:${r(length)}:${r(width)}:${r(curl)}:${hex}:${rib}`, () => {
    const g = freshPetal(length, width, curl, { ...DEFAULT_HINTS, shape: "lance", cup: -0.25, ruffle: 0.04, wide: 1.25 }, { main: hex }).clone();
    // recolour: a narrow pale midrib instead of a petal's shading
    const pos = g.getAttribute("position");
    const col = g.getAttribute("color");
    const base = new THREE.Color(hex);
    const vein = new THREE.Color(rib);
    const c = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const u = pos.getY(k) / length;
      const x = Math.abs(pos.getX(k));
      c.copy(base).multiplyScalar(0.8 + 0.2 * smoothstep(0, 0.5, u));
      c.lerp(vein, 0.7 * Math.exp(-Math.pow(x / 0.012, 2)) * (1 - smoothstep(0.7, 1, u)));
      col.setXYZ(k, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    return g;
  });
}

/** The material every fresh petal and leaf shares; colour lives in the geometry. */
let petalMat: THREE.MeshPhysicalMaterial | null = null;
export function petalMaterial(): THREE.MeshPhysicalMaterial {
  petalMat ??= new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.48,
    metalness: 0,
    specularIntensity: 0.45,
    sheen: 0.4,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color("#ffffff"),
  });
  return petalMat;
}

const smooths = new Map<string, THREE.MeshPhysicalMaterial>();
/** Plain smooth plant material for stems, centres and stamens. */
export function smooth(hex: string): THREE.MeshPhysicalMaterial {
  let m = smooths.get(hex);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.55, metalness: 0, sheen: 0.25, sheenColor: new THREE.Color("#ffffff") });
    smooths.set(hex, m);
  }
  return m;
}
