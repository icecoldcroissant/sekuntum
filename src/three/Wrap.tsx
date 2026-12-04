"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BIND_Y } from "@/bouquet/arrange";
import type { WrapId } from "@/bouquet/schema";
import { NATURE } from "@/flowers/palette";
import { petalLoop, veinLine } from "./geometry";
import type { Look } from "./Flower";
import { freshLeaf, petalMaterial } from "./fresh";
import { pipeCleaner } from "./pipeCleaner";

/*
 * The wrapping: folded paper cones, a satin ribbon with a bow, and a ring of
 * leaves around the rim. Paper uses flat shading so each fold catches the
 * light like a real crease.
 */

const BOTTOM_Y = -3.2;
const DEG = Math.PI / 180;

const papers = new Map<string, THREE.MeshStandardMaterial>();
function paper(hex: string) {
  let m = papers.get(hex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.82, side: THREE.DoubleSide, flatShading: true });
    papers.set(hex, m);
  }
  return m;
}

const satins = new Map<string, THREE.MeshStandardMaterial>();
function satin(hex: string) {
  let m = satins.get(hex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, metalness: 0.05 });
    satins.set(hex, m);
  }
  return m;
}

export function Wrap({
  style,
  rim,
  paper: paperHex,
  inner: innerHex,
  ribbon: ribbonHex,
}: {
  style: WrapId;
  rim: { y: number; radius: number };
  paper: string;
  inner: string;
  ribbon: string;
}) {
  const shapes = useMemo(() => {
    const h = rim.y - BOTTOM_Y;
    const cy = (rim.y + BOTTOM_Y) / 2;
    const top = style === "cone" ? rim.radius * 1.05 : rim.radius * 1.12;
    const layers: { geometry: THREE.BufferGeometry; y: number; colour: "paper" | "inner" }[] = [];
    if (style === "cone") {
      layers.push({ geometry: new THREE.CylinderGeometry(top, 0.3, h, 10, 1, true), y: cy, colour: "inner" });
      layers.push({
        geometry: new THREE.CylinderGeometry(rim.radius * 1.2, 0.34, h * 0.92, 7, 1, true, 0.6, 4.2),
        y: cy - h * 0.04,
        colour: "paper",
      });
    } else if (style === "simple") {
      layers.push({ geometry: new THREE.CylinderGeometry(top, 0.32, h, 9, 1, true), y: cy, colour: "paper" });
    }
    const ribbonRadius = style === "none" ? 0.2 : 0.3 + (top - 0.3) * ((BIND_Y - BOTTOM_Y) / h) + 0.05;
    const ribbon = new THREE.TorusGeometry(ribbonRadius, 0.07, 10, 40);
    return { layers, ribbon, ribbonRadius };
  }, [style, rim.y, rim.radius]);

  useEffect(
    () => () => {
      shapes.layers.forEach((l) => l.geometry.dispose());
      shapes.ribbon.dispose();
    },
    [shapes],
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

  return (
    <group>
      {shapes.layers.map((l, i) => (
        <mesh key={i} geometry={l.geometry} position={[0, l.y, 0]} material={paper(l.colour === "paper" ? paperHex : innerHex)} />
      ))}
      <mesh geometry={shapes.ribbon} position={[0, BIND_Y, 0]} rotation={[Math.PI / 2, 0, 0]} material={satin(ribbonHex)} />
      <group position={[0, BIND_Y, shapes.ribbonRadius + 0.03]}>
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
