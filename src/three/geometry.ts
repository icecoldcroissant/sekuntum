import * as THREE from "three";

/*
 * Every piece of a flower is a bent wire: a tube swept along a curve.
 * Geometry is cached by its shape, so 40 identical gerbera petals share
 * one buffer on the GPU.
 */

const cache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
}

const r = (n: number) => Math.round(n * 1000) / 1000;

/**
 * A petal: one wire bent into a closed loop. It starts at the head's centre,
 * runs up one side, round the tip and back down the other.
 * `curl` bends it toward +z (outward once the petal is tilted).
 */
export function petalCurve(length: number, width: number, curl: number): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const n = 12;
  const side = (t: number) => width * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 - 0.25 * t);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(new THREE.Vector3(-side(t), length * t, curl * t * t));
  }
  for (let i = n - 1; i >= 1; i--) {
    const t = i / n;
    pts.push(new THREE.Vector3(side(t), length * t, curl * t * t));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

export function petalLoop(length: number, width: number, curl: number, wire: number) {
  return cached(`petal:${r(length)}:${r(width)}:${r(curl)}:${r(wire)}`, () =>
    new THREE.TubeGeometry(petalCurve(length, width, curl), 48, wire, 8, true),
  );
}

/** The stripe running up the middle of a petal. */
export function veinLine(length: number, curl: number, wire: number) {
  return cached(`vein:${r(length)}:${r(curl)}:${r(wire)}`, () => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * 0.72;
      pts.push(new THREE.Vector3(0, length * t, curl * t * t));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, wire, 6, false);
  });
}

/** A stamen: a short wire arcing up and out from the centre. */
export function stamenWire(length: number, spread: number, wire: number) {
  return cached(`stamen:${r(length)}:${r(spread)}:${r(wire)}`, () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(spread * 0.35, length * 0.55, 0),
      new THREE.Vector3(spread, length, 0),
    ]);
    return new THREE.TubeGeometry(curve, 16, wire, 6, false);
  });
}

export function stamenTip(length: number, spread: number): THREE.Vector3 {
  return new THREE.Vector3(spread, length, 0);
}

/**
 * A short twig for sprays. `lean` tips it sideways (0 = straight up,
 * 1 = mostly sideways); it curves gently out from the centre.
 */
export function twigWire(length: number, lean: number, wire: number) {
  return cached(`twig:${r(length)}:${r(lean)}:${r(wire)}`, () => {
    const tip = twigTip(length, lean);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(tip.x * 0.3, tip.y * 0.55, 0),
      tip,
    ]);
    return new THREE.TubeGeometry(curve, 12, wire, 5, false);
  });
}

export function twigTip(length: number, lean: number): THREE.Vector3 {
  return new THREE.Vector3(lean * length, length * (1 - lean * 0.4), 0);
}

export function ball(radius: number) {
  return cached(`ball:${r(radius)}`, () => new THREE.SphereGeometry(radius, 24, 16));
}

export function coil(radius: number, wire: number) {
  return cached(`coil:${r(radius)}:${r(wire)}`, () => new THREE.TorusGeometry(radius, wire, 10, 40));
}

/** Stems are unique per flower, so they are not cached; the caller disposes them. */
export function stemCurve(length: number, bend: number): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -length, 0),
    new THREE.Vector3(bend * 0.6, -length * 0.66, 0),
    new THREE.Vector3(bend, -length * 0.33, bend * 0.2),
    new THREE.Vector3(0, 0, 0),
  ]);
}

/** Small deterministic random numbers, so a flower wobbles the same way every render. */
export function seeded(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
