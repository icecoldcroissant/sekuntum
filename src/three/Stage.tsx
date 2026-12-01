"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";

/**
 * Soft studio light for the flowers. The environment is built from
 * light panels on the fly (no image download), which is what gives the
 * fuzzy sheen its glow.
 */
export function Stage({ floor = -3.05, shadows = true }: { floor?: number; shadows?: boolean }) {
  return (
    <>
      <hemisphereLight args={["#fff8f6", "#d9c2c9", 0.9]} />
      <directionalLight position={[3, 6, 4]} intensity={1.1} color="#fff4ec" />
      <directionalLight position={[-4, 2, -3]} intensity={0.35} color="#f3d9e4" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[6, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.2} position={[-4, 1, 0]} rotation={[0, Math.PI / 2, 0]} scale={[4, 4, 1]} color="#ffe3ec" />
        <Lightformer form="rect" intensity={0.8} position={[4, 0, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[4, 4, 1]} color="#fff1e0" />
      </Environment>
      {shadows && (
        <ContactShadows position={[0, floor, 0]} opacity={0.32} scale={6} blur={2.6} far={4} color="#7a3a52" frames={1} />
      )}
    </>
  );
}
