"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import Link from "next/link";
import { useRef } from "react";
import { CATALOG } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import type { FlowerSpec } from "@/flowers/schema";
import { Flower } from "@/three/Flower";
import { Stage } from "@/three/Stage";
import { Spin } from "./Spin";
import styles from "./Catalogue.module.css";
import { useReducedMotion } from "./useReducedMotion";

/** Spike flowers carry their colour down the stem, so frame them lower. */
function cardLift(f: FlowerSpec) {
  return f.florets ? -0.25 + (1 - f.florets.from) * f.stem.length * 0.5 : -0.25;
}

/**
 * Every card draws a live 3D flower, but the page has a single WebGL canvas:
 * drei's <View> cuts it into windows that follow each card as you scroll.
 */
export function Catalogue() {
  const root = useRef<HTMLDivElement>(null!);
  const reduceMotion = useReducedMotion();

  return (
    <div ref={root} className={styles.root}>
      <ul className={styles.grid}>
        {CATALOG.map((f, i) => (
          <li key={f.id}>
            <Link href={`/flowers/${f.id}`} className={styles.card}>
              <View className={styles.view}>
                <PerspectiveCamera makeDefault position={[0, 1.25, 4.1]} rotation={[-0.3, 0, 0]} fov={30} />
                <Stage shadows={false} />
                <group position={[0, cardLift(f), 0]}>
                  <Spin speed={reduceMotion ? 0 : 0.3 + i * 0.03}>
                    <Flower
                      spec={f}
                      main={hexOf(f.defaults.main as ColourKey)}
                      detail={hexOf(f.defaults.detail as ColourKey)}
                      seed={i + 3}
                    />
                  </Spin>
                </group>
              </View>
              <div className={styles.text}>
                <div className={styles.nameRow}>
                  <h2 className={styles.name}>{f.name}</h2>
                  <span className={styles.genus}>{f.genus}</span>
                </div>
                <p className={styles.meaning}>{f.meaning}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <Canvas
        className={styles.canvas}
        eventSource={root}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <View.Port />
      </Canvas>
    </div>
  );
}
