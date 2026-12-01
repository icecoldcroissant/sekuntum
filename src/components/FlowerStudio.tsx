"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CATALOG, getFlower } from "@/flowers/catalog";
import { COLOUR_KEYS, FLOWER_COLOURS, hexOf, type ColourKey } from "@/flowers/palette";
import { Flower } from "@/three/Flower";
import { Stage } from "@/three/Stage";
import styles from "./FlowerStudio.module.css";
import { useReducedMotion } from "./useReducedMotion";

export function FlowerStudio({ id }: { id: string }) {
  const spec = getFlower(id)!;
  const [main, setMain] = useState<ColourKey>(spec.defaults.main as ColourKey);
  const [detail, setDetail] = useState<ColourKey>(spec.defaults.detail as ColourKey);
  const [exploded, setExploded] = useState(false);
  const reduceMotion = useReducedMotion();
  const [turningChoice, setTurning] = useState<boolean | null>(null);
  const turning = turningChoice ?? !reduceMotion;
  const [wobble, setWobble] = useState(spec.wobble);
  const [seed, setSeed] = useState(7);

  const index = CATALOG.findIndex((f) => f.id === id);
  const prev = CATALOG[(index - 1 + CATALOG.length) % CATALOG.length];
  const next = CATALOG[(index + 1) % CATALOG.length];

  const materials = useMemo(() => {
    const counts = new Map<ColourKey, number>();
    const add = (k: ColourKey, n: number) => n > 0 && counts.set(k, (counts.get(k) ?? 0) + n);
    add(main, spec.pipeCleaners.main);
    add(detail, spec.pipeCleaners.detail);
    add("green", spec.pipeCleaners.green);
    return [...counts.entries()].map(([k, n]) => ({ key: k, n: Math.ceil(n) }));
  }, [main, detail, spec]);

  const specJson = useMemo(() => JSON.stringify(spec, null, 2), [spec]);

  return (
    <main className={`wrap ${styles.page}`}>
      <div className={styles.stage}>
        <Canvas camera={{ position: [0, 1.7, 5.4], fov: 34 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <Stage floor={-3.02} />
          <Flower
            spec={spec}
            main={hexOf(main)}
            detail={hexOf(detail)}
            exploded={exploded ? 1 : 0}
            wobble={wobble}
            seed={seed}
          />
          <OrbitControls
            target={[0, exploded ? 0 : -0.55, 0]}
            enablePan={false}
            minDistance={3}
            maxDistance={11}
            autoRotate={turning}
            autoRotateSpeed={1.2}
            maxPolarAngle={Math.PI * 0.62}
          />
        </Canvas>
        <p className={styles.hint}>Drag to turn · scroll or pinch to zoom</p>
      </div>

      <section className={styles.panel} aria-label={`${spec.name} controls`}>
        <Link href="/flowers" className={styles.back}>
          ← All flowers
        </Link>
        <div className={styles.titleRow}>
          <h1 className={styles.name}>{spec.name}</h1>
          <span className={styles.genus}>{spec.genus}</span>
        </div>
        <p className={styles.meaning}>{spec.meaning}</p>

        <Swatches label="Colour" value={main} onChange={setMain} />
        <Swatches label={spec.detailLabel} value={detail} onChange={setDetail} />

        <div className={styles.row}>
          <button type="button" className="pill" aria-pressed={exploded} onClick={() => setExploded((v) => !v)}>
            Show how it&apos;s made
          </button>
          <button type="button" className="pill" aria-pressed={turning} onClick={() => setTurning(!turning)}>
            Turning
          </button>
          <button type="button" className="pill" onClick={() => setSeed((s) => s + 1)}>
            Twist it again
          </button>
        </div>

        <label className={styles.slider}>
          <span>
            Handmade wobble <b>{Math.round(wobble * 100)}%</b>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={wobble}
            onChange={(e) => setWobble(Number(e.target.value))}
          />
        </label>

        <div className={styles.block}>
          <h2 className={styles.h2}>To make one</h2>
          <ul className={styles.materials}>
            {materials.map((m) => (
              <li key={m.key}>
                <span className={styles.dot} style={{ background: hexOf(m.key) }} />
                <b>{m.n}</b> {FLOWER_COLOURS[m.key].name.toLowerCase()} pipe cleaner{m.n === 1 ? "" : "s"}
              </li>
            ))}
          </ul>
          <p className={styles.note}>Rough count of 30 cm pipe cleaners. Buy a few extra.</p>
        </div>

        <details className={styles.spec}>
          <summary>The data behind this flower</summary>
          <pre>{specJson}</pre>
        </details>

        <nav className={styles.pager} aria-label="Other flowers">
          <Link href={`/flowers/${prev.id}`}>← {prev.name}</Link>
          <Link href={`/flowers/${next.id}`}>{next.name} →</Link>
        </nav>
      </section>
    </main>
  );
}

function Swatches({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ColourKey;
  onChange: (k: ColourKey) => void;
}) {
  return (
    <fieldset className={styles.swatches}>
      <legend>
        {label}: <b>{FLOWER_COLOURS[value].name}</b>
      </legend>
      <div className={styles.swatchRow}>
        {COLOUR_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={styles.swatch}
            style={{ background: hexOf(k) }}
            aria-label={FLOWER_COLOURS[k].name}
            aria-pressed={k === value}
            title={FLOWER_COLOURS[k].name}
            onClick={() => onChange(k)}
          />
        ))}
      </div>
    </fieldset>
  );
}
