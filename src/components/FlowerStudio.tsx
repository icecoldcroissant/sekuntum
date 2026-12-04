"use client";

import { OrbitControls } from "@react-three/drei";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CATALOG, getFlower } from "@/flowers/catalog";
import { FLOWER_COLOURS, hexOf, type ColourKey } from "@/flowers/palette";
import { look as lookPref } from "@/lib/prefs";
import { sound } from "@/lib/sound";
import { Flower } from "@/three/Flower";
import { QualityCanvas } from "@/three/QualityCanvas";
import { Stage } from "@/three/Stage";
import { PaletteStrip } from "./studio/Swatches";
import { CuttingMat } from "./ui/CuttingMat";
import { FlowerSticker } from "./ui/FlowerSticker";
import { TobiPeek, type TobiMood } from "./ui/TobiPeek";
import { LookSwitch, QualityPicker } from "./ViewSettings";
import styles from "./FlowerStudio.module.css";
import { useReducedMotion } from "./useReducedMotion";

const HER_FAVOURITES = new Set(["lily", "peony", "stock"]);

export function FlowerStudio({ id }: { id: string }) {
  const spec = getFlower(id)!;
  const look = lookPref.use();
  const [main, setMain] = useState<ColourKey>(spec.defaults.main as ColourKey);
  const [detail, setDetail] = useState<ColourKey>(spec.defaults.detail as ColourKey);
  const [exploded, setExploded] = useState(false);
  const reduceMotion = useReducedMotion();
  const [turningChoice, setTurning] = useState<boolean | null>(null);
  const turning = turningChoice ?? !reduceMotion;
  const [wobble, setWobble] = useState(spec.wobble);
  const [seed, setSeed] = useState(7);
  const [tobi, setTobi] = useState<{ say: string; mood: TobiMood }>({
    say: HER_FAVOURITES.has(spec.id) ? "one of her favourites!" : "drag to spin it round",
    mood: HER_FAVOURITES.has(spec.id) ? "wow" : "happy",
  });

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
  const totalCleaners = materials.reduce((n, m) => n + m.n, 0);

  const specJson = useMemo(() => JSON.stringify(spec, null, 2), [spec]);

  return (
    <main className={`wrap ${styles.page}`}>
      <div className={styles.stageCol}>
        <div className={styles.stageCard}>
          <TobiPeek say={tobi.say} mood={tobi.mood} side="left" />
          <CuttingMat className={styles.mat}>
            <QualityCanvas camera={{ position: [0, 1.7, 5.4], fov: 34 }} frameloop={turning ? "always" : "demand"}>
              <Stage floor={-3.02} />
              <Flower
                spec={spec}
                look={look}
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
            </QualityCanvas>
            <p className={`type ${styles.hint}`}>drag to turn · pinch to zoom</p>
          </CuttingMat>
        </div>
      </div>

      <section className={styles.panel} aria-label={`${spec.name} controls`}>
        <Link href="/flowers" className={`hand ${styles.back}`}>
          ← back to the flower shelf
        </Link>

        <div className={`paper ${styles.titleCard}`}>
          <span className="tape tr" />
          <p className={`type ${styles.labelHead}`}>
            <span>happiest herbarium</span>
            <span>no. {String(index + 1).padStart(2, "0")}</span>
          </p>
          <div className={styles.titleRow}>
            <FlowerSticker spec={spec} main={hexOf(main)} detail={hexOf(detail)} size={70} />
            <div>
              <h1 className={`hand ${styles.name}`}>{spec.name}</h1>
              <p className={`type ${styles.genus}`}>{spec.genus}</p>
            </div>
          </div>
          <p className={styles.meaning}>{spec.meaning}</p>
        </div>

        <div className={`paper kraft ${styles.card} tilt-r`}>
          <span className="tape mint" />
          <h2 className="torn">pick the colours</h2>
          <PaletteStrip
            label={`colour: ${FLOWER_COLOURS[main].name.toLowerCase()}`}
            value={main}
            onPick={(k) => {
              setMain(k);
              sound.pop();
              setTobi({ say: `ooh, ${FLOWER_COLOURS[k].name.toLowerCase()}!`, mood: "wow" });
            }}
          />
          <PaletteStrip
            label={`${spec.detailLabel.toLowerCase()}: ${FLOWER_COLOURS[detail].name.toLowerCase()}`}
            value={detail}
            onPick={(k) => {
              setDetail(k);
              sound.pop();
            }}
          />
        </div>

        <div className={`paper blush ${styles.card} tilt-l`}>
          <span className="tape tl butter" />
          <h2 className="torn">play with it</h2>
          <div className={styles.row}>
            <LookSwitch />
            <QualityPicker />
          </div>
          <div className={styles.row}>
            <button
              type="button"
              className="tag small"
              aria-pressed={exploded}
              onClick={() => {
                setExploded((v) => !v);
                sound.rustle();
                setTobi(exploded ? { say: "all back together", mood: "happy" } : { say: "look at all the bits!", mood: "wow" });
              }}
            >
              Show how it&apos;s made
            </button>
            <button type="button" className="tag small" aria-pressed={turning} onClick={() => setTurning(!turning)}>
              Turning
            </button>
            <button
              type="button"
              className="tag small kraft"
              onClick={() => {
                setSeed((s) => s + 1);
                sound.snip();
                setTobi({ say: "twisty twist!", mood: "wink" });
              }}
            >
              Twist it again
            </button>
          </div>
          <label className={styles.slider}>
            <span>
              handmade wobble <b className="type">{Math.round(wobble * 100)}%</b>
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
        </div>

        <section className={styles.receipt} aria-labelledby="make-title">
          <p className={`type ${styles.receiptHead}`} id="make-title">
            {look === "fresh" ? "ask the florist for" : `to make one ${spec.name.toLowerCase()}`}
          </p>
          {look === "fresh" ? (
            <ul className={`type ${styles.materials}`}>
              <li>
                <span>
                  <i style={{ background: hexOf(main) }} />
                  {FLOWER_COLOURS[main].name.toLowerCase()} {spec.name.toLowerCase()}
                  {detail !== main ? ` with ${FLOWER_COLOURS[detail].name.toLowerCase()} ${spec.detailLabel.toLowerCase()}` : ""}
                </span>
                <span>1 stem</span>
              </li>
            </ul>
          ) : (
            <ul className={`type ${styles.materials}`}>
              {materials.map((m) => (
                <li key={m.key}>
                  <span>
                    <i style={{ background: hexOf(m.key) }} />
                    {FLOWER_COLOURS[m.key].name.toLowerCase()} pipe cleaner{m.n === 1 ? "" : "s"}
                  </span>
                  <span>{m.n}</span>
                </li>
              ))}
            </ul>
          )}
          {look === "pipe" && (
            <p className={`type ${styles.total}`}>
              <span>total</span>
              <span>{totalCleaners}</span>
            </p>
          )}
          <p className={`type ${styles.note}`}>
            {look === "fresh" ? "colours vary a little by season and florist." : "rough count of 30 cm pipe cleaners. buy a few extra."}
          </p>
        </section>

        <details className={`paper grid ${styles.spec}`}>
          <summary className="type">the data behind this flower</summary>
          <pre>{specJson}</pre>
        </details>

        <nav className={styles.pager} aria-label="Other flowers">
          <Link href={`/flowers/${prev.id}`} className="tag small kraft">
            ← {prev.name}
          </Link>
          <Link href={`/flowers/${next.id}`} className="tag small kraft">
            {next.name} →
          </Link>
        </nav>
      </section>
    </main>
  );
}
