"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useRef, useState } from "react";
import * as THREE from "three";
import type { Arrangement } from "@/bouquet/arrange";
import type { Bouquet } from "@/bouquet/schema";
import type { Look } from "@/lib/prefs";
import { BouquetModel } from "@/three/BouquetModel";
import { QualityCanvas } from "@/three/QualityCanvas";
import { Stage } from "@/three/Stage";

type Bounds = Arrangement["bounds"];
type Controls = { target: THREE.Vector3; update: () => void };

/** Glides the camera to fit the whole bouquet whenever it changes size. */
function Framer({ bounds }: { bounds: Bounds | null }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  const invalidate = useThree((s) => s.invalidate);
  const goal = useRef<{ key: string; target: THREE.Vector3; distance: number; done: boolean } | null>(null);

  useFrame((_, dt) => {
    if (!bounds || !controls) return;
    const key = `${bounds.top.toFixed(2)}:${bounds.halfWidth.toFixed(2)}:${aspect.toFixed(2)}`;
    if (goal.current?.key !== key) {
      const f = Math.tan((camera.fov * Math.PI) / 360);
      const halfH = (bounds.top - bounds.bottom) / 2 + 0.35;
      // on small, squarish screens leave room around the bouquet for the buttons on the mat
      const room = aspect < 1.3 ? 1.16 : 1.04;
      const distance = Math.max(halfH / f, (bounds.halfWidth + 0.45) / (f * aspect)) * room;
      goal.current = { key, target: new THREE.Vector3(0, (bounds.top + bounds.bottom) / 2, 0), distance, done: false };
    }
    const g = goal.current;
    if (g.done) return; // once framed, leave the camera to the person
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    controls.target.lerp(g.target, k);
    const dir = camera.position.clone().sub(controls.target).normalize();
    const now = camera.position.distanceTo(controls.target);
    camera.position.copy(controls.target).addScaledVector(dir, now + (g.distance - now) * k);
    controls.update();
    g.done = controls.target.distanceTo(g.target) < 0.01 && Math.abs(now - g.distance) < g.distance * 0.005;
    // the canvas only draws when asked, so keep asking until the camera arrives
    if (!g.done) invalidate();
  });
  return null;
}

export function StudioStage({ bouquet, turning, look }: { bouquet: Bouquet; turning: boolean; look: Look }) {
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const onArranged = useCallback((a: Arrangement) => setBounds(a.bounds), []);

  return (
    <QualityCanvas
      camera={{ position: [0, 1.4, 10], fov: 34 }}
      // draw continuously only while turning; otherwise just when something changes
      frameloop={turning ? "always" : "demand"}
      gl={{ preserveDrawingBuffer: true }}
    >
      <Stage floor={-4.32} />
      <BouquetModel bouquet={bouquet} look={look} onArranged={onArranged} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={3.5}
        maxDistance={18}
        autoRotate={turning}
        autoRotateSpeed={0.9}
        maxPolarAngle={Math.PI * 0.66}
      />
      <Framer bounds={bounds} />
    </QualityCanvas>
  );
}
