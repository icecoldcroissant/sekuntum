"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import Link from "next/link";
import { useRef } from "react";
import { CATALOG } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import type { FlowerSpec } from "@/flowers/schema";
import { Flower } from "@/three/Flower";
import { look as lookPref } from "@/lib/prefs";
import { QualityCanvas } from "@/three/QualityCanvas";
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
  const look = lookPref.use();

  return (
    <div ref={root} className={styles.root}>
      <ul className={styles.grid}>
        {CATALOG.map((f, i) => (
          <li key={f.id}>
            <Link
              href={`/flowers/${f.id}`}
              className={`paper ${styles.card}`}
              style={{ "--tilt": `${[-1.2, 0.8, -0.4, 1.1, -0.9][i % 5]}deg` } as React.CSSProperties}
            >
              <span className={`tape ${["", "mint", "butter", "blue"][i % 4]}`} />
              <View className={styles.view}>
                <PerspectiveCamera makeDefault position={[0, 1.25, 4.1]} rotation={[-0.3, 0, 0]} fov={30} />
                <Stage shadows={false} />
                <group position={[0, cardLift(f), 0]}>
                  <Spin speed={reduceMotion ? 0 : 0.3 + i * 0.03}>
                    <Flower
                      spec={f}
                      look={look}
                      main={hexOf(f.defaults.main as ColourKey)}
                      detail={hexOf(f.defaults.detail as ColourKey)}
                      seed={i + 3}
                    />
                  </Spin>
                </group>
              </View>
              <div className={styles.label}>
                <p className={`type ${styles.labelHead}`}>
                  <span>happiest herbarium</span>
                  <span>no. {String(i + 1).padStart(2, "0")}</span>
                </p>
                <h2 className={`hand ${styles.name}`}>{f.name}</h2>
                <p className={`type ${styles.genus}`}>{f.genus}</p>
                <p className={styles.meaning}>{f.meaning}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <QualityCanvas className={styles.canvas} eventSource={root} frameloop={reduceMotion ? "demand" : "always"}>
        <View.Port />
      </QualityCanvas>
    </div>
  );
}
