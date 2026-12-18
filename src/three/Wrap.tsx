"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BIND_Y, CONTAINER_DEPTH } from "@/bouquet/arrange";
import type { WrapId } from "@/bouquet/schema";
import { NATURE } from "@/flowers/palette";
import { petalLoop, seeded, veinLine } from "./geometry";
import type { Look } from "./Flower";
import { freshLeaf, petalMaterial } from "./fresh";
import { pipeCleaner } from "./pipeCleaner";

/*
 * The wrapping. Paper wraps are cones or fans of curved sheets gathered at
 * the bottom; boxes and baskets hold the flowers instead. Paper uses flat
 * shading so each fold and crinkle catches the light like a real crease.
 */

const BOTTOM_Y = -3.2;
const DEG = Math.PI / 180;
const KRAFT = "#d4b083";
const WICKER = "#b98a52";

function memo<T>(map: Map<string, T>, key: string, make: () => T): T {
  let v = map.get(key);
  if (!v) {
    v = make();
    map.set(key, v);
  }
  return v;
}

const materials = new Map<string, THREE.Material>();
const paper = (hex: string, rough = 0.82) =>
  memo(materials, `paper:${hex}:${rough}`, () => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, side: THREE.DoubleSide, flatShading: true }));
const satin = (hex: string) =>
  memo(materials, `satin:${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, metalness: 0.05 }));
const coated = (hex: string) =>
  memo(materials, `coated:${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, side: THREE.DoubleSide }));

/** Clear film: mostly see-through, with glints where it crinkles. */
const cellophane = () =>
  memo(materials, "cellophane", () =>
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.06,
      metalness: 0.1,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
      flatShading: true,
    }),
  );

const textures = new Map<string, THREE.Texture>();

/** Florist's net: the colour only where the threads are. */
function netTexture() {
  return memo(textures, "net", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "#fff";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(64, 64);
    g.moveTo(64, 0);
    g.lineTo(0, 64);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(14, 9);
    return t;
  });
}
const mesh = (hex: string) =>
  memo(materials, `mesh:${hex}`, () =>
    new THREE.MeshStandardMaterial({ color: hex, roughness: 0.7, alphaMap: netTexture(), alphaTest: 0.5, side: THREE.DoubleSide }),
  );

/** Woven wicker: horizontal weavers over upright stakes. */
function weaveTexture() {
  return memo(textures, "weave", () => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 32;
    const g = c.getContext("2d")!;
    g.fillStyle = "#6e4a26";
    g.fillRect(0, 0, 64, 32);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 16 + (row % 2) * 8;
        const grad = g.createLinearGradient(0, row * 16, 0, row * 16 + 16);
        grad.addColorStop(0, "#c99a62");
        grad.addColorStop(0.5, "#e2bb86");
        grad.addColorStop(1, "#a8763f");
        g.fillStyle = grad;
        g.fillRect(x + 1, row * 16 + 1, 14, 14);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 5);
    return t;
  });
}
const wicker = () =>
  memo(materials, "wicker", () => new THREE.MeshStandardMaterial({ map: weaveTexture(), roughness: 0.85, side: THREE.DoubleSide }));

type Sheet = {
  /** Bottom and top heights. The top edge rises `peak` higher in the middle, like a corner of a square sheet. */
  y0: number;
  y1: number;
  peak: number;
  /** Radius at the bottom and at the top edge. */
  r0: number;
  r1: number;
  /** Which way the sheet faces (0 = front) and how far round it reaches, in degrees. */
  theta: number;
  span: number;
  /** Extra outward bend near the top. */
  flare?: number;
  /** Waves along the top edge. */
  ruffle?: number;
  /** Random creases. */
  crinkle?: number;
  seed?: number;
};

/** One curved sheet of wrapping, gathered toward the bottom. */
function sheet(o: Sheet): THREE.BufferGeometry {
  const cols = 14;
  const rows = 9;
  const rand = seeded(o.seed ?? 1);
  const pos: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const a = (o.theta + (u - 0.5) * o.span) * DEG;
      const top = o.y1 + o.peak * Math.pow(1 - Math.abs(2 * u - 1), 1.15);
      const y = o.y0 + (top - o.y0) * v;
      let r = o.r0 + (o.r1 - o.r0) * v + (o.flare ?? 0) * v * v * v;
      if (o.ruffle) r += o.ruffle * Math.sin(u * o.span * 0.16) * v * v;
      if (o.crinkle) r += (rand() - 0.5) * o.crinkle * (0.3 + v);
      pos.push(r * Math.sin(a), y, r * Math.cos(a));
      uv.push(u, v);
    }
  }
  const index: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + cols + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A ring of sheets evenly round the bouquet, or round part of it (`arc` degrees, centred on `offset`). */
function fan(count: number, offset: number, o: Omit<Sheet, "theta" | "seed">, seed: number, arc = 360): THREE.BufferGeometry[] {
  const step = arc === 360 ? 360 / count : arc / Math.max(1, count - 1);
  const start = arc === 360 ? offset : offset - arc / 2;
  return Array.from({ length: count }, (_, k) => sheet({ ...o, theta: start + k * step, seed: seed + k * 17 }));
}

type Layer = { geometry: THREE.BufferGeometry; y?: number; material: THREE.Material; order?: number };

export function Wrap({
  style,
  rim,
  top,
  paper: paperHex,
  inner: innerHex,
  ribbon: ribbonHex,
}: {
  style: WrapId;
  rim: { y: number; radius: number };
  /** The top of the whole bouquet, for the basket's handle. */
  top: number;
  paper: string;
  inner: string;
  ribbon: string;
}) {
  const built = useMemo(() => {
    const h = rim.y - BOTTOM_Y;
    const cy = (rim.y + BOTTOM_Y) / 2;
    const R = rim.radius;
    const layers: Layer[] = [];
    let outer = R * 1.12;
    const base = { y0: BOTTOM_Y, r0: 0.3 };
    const add = (gs: THREE.BufferGeometry[], material: THREE.Material, order?: number) =>
      gs.forEach((geometry) => layers.push({ geometry, material, order }));

    switch (style) {
      case "cone":
        outer = R * 1.05;
        layers.push({ geometry: new THREE.CylinderGeometry(outer, 0.3, h, 10, 1, true), y: cy, material: paper(innerHex) });
        layers.push({
          geometry: new THREE.CylinderGeometry(R * 1.2, 0.34, h * 0.92, 7, 1, true, 0.6, 4.2),
          y: cy - h * 0.04,
          material: paper(paperHex),
        });
        break;
      case "simple":
        layers.push({ geometry: new THREE.CylinderGeometry(outer, 0.32, h, 9, 1, true), y: cy, material: paper(paperHex) });
        break;
      case "korean":
        // tall sheets fanned out round the back, shorter ones all round, corners up
        add(fan(5, 180, { ...base, y1: rim.y + 0.3, peak: 1.0, r1: R * 1.12, span: 72, flare: 0.3, crinkle: 0.02 }, 3, 220), paper(innerHex, 0.9));
        add(fan(6, 30, { ...base, y1: rim.y - 0.4, peak: 0.5, r1: R * 1.3, span: 80, flare: 0.5, crinkle: 0.02 }, 41), paper(paperHex, 0.9));
        outer = R * 1.28;
        break;
      case "kraft":
        // tissue peeking over a crumpled kraft cone
        add(fan(4, 45, { ...base, y1: rim.y + 0.1, peak: 0.45, r1: R * 1.1, span: 110, flare: 0.2, crinkle: 0.03 }, 7), paper(innerHex, 0.95));
        add(fan(3, 0, { ...base, y1: rim.y - 0.15, peak: 0.35, r1: R * 1.25, flare: 0.25, crinkle: 0.07, span: 150 }, 23), paper(KRAFT, 0.95));
        outer = R * 1.25;
        break;
      case "mesh":
        layers.push({ geometry: new THREE.CylinderGeometry(R * 1.06, 0.3, h, 10, 1, true), y: cy, material: paper(innerHex) });
        add(fan(4, 30, { ...base, y1: rim.y + 0.05, peak: 0.55, r1: R * 1.3, span: 120, flare: 0.4, ruffle: 0.09 }, 11), mesh(paperHex));
        outer = R * 1.3;
        break;
      case "cellophane":
        // big clear sheets with their corners standing up
        add(fan(4, 45, { ...base, y1: rim.y + 0.1, peak: 1.05, r1: R * 1.3, flare: 0.25, crinkle: 0.09, span: 110 }, 5), cellophane(), 2);
        outer = R * 1.3;
        break;
      case "box": {
        const depth = CONTAINER_DEPTH.box!;
        const r = R * 1.05;
        layers.push({ geometry: new THREE.CylinderGeometry(r, r * 0.98, depth, 48, 1, true), y: rim.y - depth / 2, material: coated(paperHex) });
        // a lip of card round the top, and moss hiding the foam inside
        layers.push({ geometry: new THREE.TorusGeometry(r, 0.03, 8, 48).rotateX(Math.PI / 2), y: rim.y, material: coated(paperHex) });
        layers.push({ geometry: new THREE.CircleGeometry(r * 0.99, 40).rotateX(-Math.PI / 2), y: rim.y - 0.12, material: coated("#5f7b45") });
        outer = r;
        break;
      }
      case "basket": {
        const depth = CONTAINER_DEPTH.basket!;
        const r = R * 1.1;
        layers.push({ geometry: new THREE.CylinderGeometry(r, r * 0.82, depth, 40, 1, true), y: rim.y - depth / 2, material: wicker() });
        layers.push({ geometry: new THREE.TorusGeometry(r, 0.07, 8, 40).rotateX(Math.PI / 2), y: rim.y, material: paper(WICKER, 0.9) });
        layers.push({ geometry: new THREE.CircleGeometry(r * 0.98, 40).rotateX(-Math.PI / 2), y: rim.y - 0.12, material: coated("#5f7b45") });
        // the handle arches from side to side, well clear of the flowers
        const apex = top - 0.18;
        const handle = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-r, rim.y - 0.05, 0),
          new THREE.Vector3(-r * 0.98, rim.y + (apex - rim.y) * 0.55, 0),
          new THREE.Vector3(-r * 0.6, apex - 0.12, 0),
          new THREE.Vector3(0, apex, 0),
          new THREE.Vector3(r * 0.6, apex - 0.12, 0),
          new THREE.Vector3(r * 0.98, rim.y + (apex - rim.y) * 0.55, 0),
          new THREE.Vector3(r, rim.y - 0.05, 0),
        ]);
        layers.push({ geometry: new THREE.TubeGeometry(handle, 60, 0.06, 8, false), material: paper(WICKER, 0.9) });
        outer = r;
        break;
      }
    }

    // the ribbon: round the stems where they're tied, or round the box
    let ribbon: { geometry: THREE.BufferGeometry; y: number; radius: number };
    if (style === "box") {
      const r = R * 1.05 + 0.012;
      const y = rim.y - CONTAINER_DEPTH.box! * 0.42;
      ribbon = { geometry: new THREE.CylinderGeometry(r, r, 0.16, 48, 1, true), y, radius: r };
    } else if (style === "basket") {
      const r = R * 1.1 + 0.05;
      ribbon = { geometry: new THREE.TorusGeometry(r, 0.045, 8, 48).rotateX(Math.PI / 2), y: rim.y - 0.1, radius: r };
    } else {
      const radius = style === "none" ? 0.2 : 0.3 + (outer - 0.3) * ((BIND_Y - BOTTOM_Y) / h) + 0.05;
      ribbon = { geometry: new THREE.TorusGeometry(radius, 0.07, 10, 40).rotateX(Math.PI / 2), y: BIND_Y, radius };
    }
    return { layers, ribbon };
  }, [style, rim.y, rim.radius, top, paperHex, innerHex]);

  useEffect(
    () => () => {
      built.layers.forEach((l) => l.geometry.dispose());
      built.ribbon.geometry.dispose();
    },
    [built],
  );

  const bowLoop = petalLoop(0.55, 0.22, 0, 0.05);
  const tails = useMemo(
    () =>
      [-1, 1].map(
        (sx) =>
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(sx * 0.15, -0.4, 0.08),
              new THREE.Vector3(sx * 0.3, -0.9, 0.06),
            ]),
            20,
            0.05,
            8,
            false,
          ),
      ),
    [],
  );
  useEffect(() => () => tails.forEach((t) => t.dispose()), [tails]);

  const container = style === "box" || style === "basket";
  const bowScale = container ? 0.8 : 1;

  return (
    <group>
      {built.layers.map((l, i) => (
        <mesh key={i} geometry={l.geometry} position={[0, l.y ?? 0, 0]} material={l.material} renderOrder={l.order ?? 0} />
      ))}
      <mesh geometry={built.ribbon.geometry} position={[0, built.ribbon.y, 0]} material={satin(ribbonHex)} />
      <group position={[0, built.ribbon.y, built.ribbon.radius + 0.03]} scale={bowScale}>
        {[-1, 1].map((sx) => (
          <mesh key={sx} geometry={bowLoop} rotation={[0, 0, sx * 1.25]} material={satin(ribbonHex)} />
        ))}
        {tails.map((t, i) => (
          <mesh key={i} geometry={t} material={satin(ribbonHex)} />
        ))}
        <mesh material={satin(ribbonHex)}>
          <sphereGeometry args={[0.1, 16, 12]} />
        </mesh>
      </group>
    </group>
  );
}

/** Leaves fanned out around the rim. */
export function Greenery({ count, rim, look = "pipe" }: { count: number; rim: { y: number; radius: number }; look?: Look }) {
  const leaf = petalLoop(1, 0.2, -0.25, 0.035);
  const vein = veinLine(1, -0.25, 0.02);
  return (
    <group>
      {Array.from({ length: count }, (_, k) => {
        const a = (k * 360) / count + 12;
        return (
          <group
            key={k}
            position={[rim.radius * 0.85 * Math.cos(a * DEG), rim.y + 0.15, rim.radius * 0.85 * Math.sin(a * DEG)]}
            rotation={[0, -a * DEG + Math.PI / 2, 0]}
          >
            <group rotation={[48 * DEG, 0, 0]}>
              {look === "fresh" ? (
                <mesh geometry={freshLeaf(1, 0.2, -0.25, "#6f9f45", "#b9d48f")} material={petalMaterial()} />
              ) : (
                <>
                  <mesh geometry={leaf} material={pipeCleaner(NATURE.leaf)} />
                  <mesh geometry={vein} material={pipeCleaner(NATURE.stem)} />
                </>
              )}
            </group>
          </group>
        );
      })}
    </group>
  );
}
