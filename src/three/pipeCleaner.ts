import * as THREE from "three";

/*
 * The pipe-cleaner look.
 *
 * Real pipe cleaners are a twisted wire core with fibres sticking out.
 * We fake that with two things:
 *  1. A procedural normal map: fine random fibre noise plus a faint spiral
 *     from the twisted core, tiled along every tube's length.
 *  2. MeshPhysicalMaterial's sheen, the same model used for velvet, which
 *     gives fuzzy fibres their soft bright edges.
 */

let fuzzNormal: THREE.DataTexture | null = null;

function makeFuzzNormal(size = 128): THREE.DataTexture {
  const height = new Float32Array(size * size);
  let s = 1234567;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // u runs along the tube, v around it: diagonal stripes read as a twist
      const spiral = Math.sin((u * 6 + v) * Math.PI * 2) * 0.5 + 0.5;
      height[y * size + x] = 0.35 * spiral + 0.65 * rand();
    }
  }
  const data = new Uint8Array(size * size * 4);
  const strength = 2.2;
  const at = (x: number, y: number) =>
    height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 2);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const materials = new Map<string, THREE.MeshPhysicalMaterial>();

/** One shared material per colour. */
export function pipeCleaner(hex: string): THREE.MeshPhysicalMaterial {
  let m = materials.get(hex);
  if (m) return m;
  fuzzNormal ??= makeFuzzNormal();
  const base = new THREE.Color(hex);
  const sheen = base.clone().lerp(new THREE.Color("#ffffff"), 0.55);
  m = new THREE.MeshPhysicalMaterial({
    color: base,
    roughness: 0.92,
    metalness: 0,
    normalMap: fuzzNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    sheen: 1,
    sheenRoughness: 0.45,
    sheenColor: sheen,
  });
  materials.set(hex, m);
  return m;
}
