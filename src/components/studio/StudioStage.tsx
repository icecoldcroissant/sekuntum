"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { arrange, type Arrangement } from "@/bouquet/arrange";
import { flowerGroups, groupKey } from "@/bouquet/parts";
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

/** A front-on picture of the bouquet, with where each numbered flower sits in it. */
export type Snapshot = (width: number, height: number) => {
  image: HTMLCanvasElement;
  badges: { n: number; x: number; y: number }[];
};

/**
 * Renders the bouquet once from the front into a picture for the florist,
 * using the live canvas at a fixed size, then puts the canvas back.
 */
function Snapshotter({ bouquet, snapRef }: { bouquet: Bouquet; snapRef: MutableRefObject<Snapshot | null> }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    snapRef.current = (width, height) => {
      const { gl, scene, invalidate } = get();
      const { bounds, placements } = arrange(bouquet);
      const cam = new THREE.PerspectiveCamera(28, width / height, 0.1, 100);
      const f = Math.tan((cam.fov * Math.PI) / 360);
      const cy = (bounds.top + bounds.bottom) / 2;
      const halfH = (bounds.top - bounds.bottom) / 2 + 0.3;
      const distance = Math.max(halfH / f, (bounds.halfWidth + 0.4) / (f * cam.aspect)) * 1.06;
      // a little from above, the way you'd look at a bouquet on the counter
      cam.position.set(0, cy + distance * 0.16, distance);
      cam.lookAt(0, cy, 0);
      cam.updateMatrixWorld();

      const size = gl.getSize(new THREE.Vector2());
      const ratio = gl.getPixelRatio();
      gl.setPixelRatio(1);
      gl.setSize(width, height, false);
      gl.render(scene, cam);
      const image = document.createElement("canvas");
      image.width = width;
      image.height = height;
      image.getContext("2d")!.drawImage(gl.domElement, 0, 0);
      gl.setPixelRatio(ratio);
      gl.setSize(size.x, size.y, false);
      invalidate();

      // number each kind of flower on a head the camera can actually see
      const ray = new THREE.Raycaster();
      const visible = (head: THREE.Vector3, radius: number) => {
        const to = head.clone().sub(cam.position);
        const far = to.length();
        ray.set(cam.position, to.normalize());
        ray.far = far;
        const hit = ray.intersectObject(scene, true)[0];
        return !hit || hit.distance > far - radius * 1.1;
      };
      const candidates = new Map<string, { head: THREE.Vector3; radius: number }[]>();
      for (const p of placements) {
        const key = groupKey(p.flower, p.main, p.detail);
        const list = candidates.get(key) ?? [];
        list.push({ head: new THREE.Vector3(p.head.x, p.head.y, p.head.z), radius: p.radius });
        candidates.set(key, list);
      }
      const toPixels = (head: THREE.Vector3) => {
        const v = head.clone().project(cam);
        return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
      };
      const gap = width * 0.07;
      const badges: { n: number; x: number; y: number }[] = [];
      const free = (p: { x: number; y: number }) => badges.every((b) => Math.hypot(b.x - p.x, b.y - p.y) > gap);
      for (const g of flowerGroups(bouquet)) {
        const list = candidates.get(groupKey(g.flower, g.main, g.detail));
        if (!list) continue;
        // front-most first; prefer a head that's in view and not under another number
        list.sort((a, b) => b.head.z + b.head.y * 0.2 - (a.head.z + a.head.y * 0.2));
        const seen = list.filter((c) => visible(c.head, c.radius));
        const pool = seen.length ? seen : list;
        const base = pool.map((c) => toPixels(c.head)).find(free) ?? toPixels(pool[0].head);
        // still crowded: slide it up or down a little until it has room
        let spot = base;
        for (let k = 1; !free(spot) && k <= 6; k++) spot = { x: base.x, y: base.y + (k % 2 ? -1 : 1) * gap * Math.ceil(k / 2) * 0.8 };
        badges.push({ n: g.n, ...spot });
      }
      return { image, badges };
    };
    return () => {
      snapRef.current = null;
    };
  }, [bouquet, get, snapRef]);
  return null;
}

export function StudioStage({
  bouquet,
  turning,
  look,
  snapRef,
}: {
  bouquet: Bouquet;
  turning: boolean;
  look: Look;
  snapRef?: MutableRefObject<Snapshot | null>;
}) {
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
      {snapRef && <Snapshotter bouquet={bouquet} snapRef={snapRef} />}
    </QualityCanvas>
  );
}
