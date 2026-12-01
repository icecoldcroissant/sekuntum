"use client";

import type { ThreeElements } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { pipeCleaner } from "./pipeCleaner";

/** Tobi in 3D: a pipe-cleaner octopus, four red arms and four black. */
const RED = "#A3172E";
const INK = "#231C20";

const geo = {
  head: new THREE.SphereGeometry(0.3, 28, 20),
  eye: new THREE.SphereGeometry(0.06, 14, 10),
  shine: new THREE.SphereGeometry(0.022, 10, 8),
  cheek: new THREE.SphereGeometry(0.05, 12, 8),
};
const shine = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 });
const cheek = new THREE.MeshStandardMaterial({ color: "#F7A9C2", roughness: 0.9 });

export function Tobi3D(props: ThreeElements["group"]) {
  const arms = useMemo(
    () =>
      Array.from({ length: 8 }, (_, k) => {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.18 * c, -0.05, 0.18 * s),
          new THREE.Vector3(0.36 * c, -0.2, 0.36 * s),
          new THREE.Vector3(0.5 * c, -0.32, 0.5 * s),
          new THREE.Vector3(0.58 * c - 0.08 * s, -0.26, 0.58 * s + 0.08 * c),
          new THREE.Vector3(0.52 * c - 0.12 * s, -0.18, 0.52 * s + 0.12 * c),
        ]);
        return { geometry: new THREE.TubeGeometry(curve, 28, 0.045, 8, false), colour: k % 2 ? INK : RED };
      }),
    [],
  );

  return (
    <group {...props}>
      <mesh geometry={geo.head} material={pipeCleaner(RED)} position={[0, 0.14, 0]} scale={[1, 1.15, 1]} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh geometry={geo.eye} material={pipeCleaner(INK)} position={[side * 0.11, 0.2, 0.26]} />
          <mesh geometry={geo.shine} material={shine} position={[side * 0.11 + 0.02, 0.225, 0.315]} />
          <mesh geometry={geo.cheek} material={cheek} position={[side * 0.19, 0.1, 0.23]} scale={[1, 0.55, 0.5]} />
        </group>
      ))}
      {arms.map((arm, k) => (
        <mesh key={k} geometry={arm.geometry} material={pipeCleaner(arm.colour)} />
      ))}
    </group>
  );
}
