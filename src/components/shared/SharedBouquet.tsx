"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { briefRows, briefText } from "@/bouquet/brief";
import { flowerGroups } from "@/bouquet/parts";
import { totalStems, type Bouquet } from "@/bouquet/schema";
import { loadSharedBouquet } from "@/bouquet/share";
import { getFlower } from "@/flowers/catalog";
import { hexOf } from "@/flowers/palette";
import { StudioStage } from "../studio/StudioStage";
import { CuttingMat } from "../ui/CuttingMat";
import { FlowerSticker } from "../ui/FlowerSticker";
import { StickyNote } from "../ui/StickyNote";
import { QualityPicker } from "../ViewSettings";
import { useReducedMotion } from "../useReducedMotion";
import styles from "./Shared.module.css";

type State = { status: "loading" } | { status: "missing" } | { status: "error"; message: string } | { status: "ready"; bouquet: Bouquet };

export default function SharedBouquet() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<State>({ status: "loading" });
  const [note, setNote] = useState("");
  const reduceMotion = useReducedMotion();
  const [turningChoice, setTurning] = useState<boolean | null>(null);
  const turning = turningChoice ?? !reduceMotion;

  useEffect(() => {
    let cancelled = false;
    loadSharedBouquet(id, window.location.hash).then(
      (bouquet) => !cancelled && setState(bouquet ? { status: "ready", bouquet } : { status: "missing" }),
      (e: Error) => !cancelled && setState({ status: "error", message: e.message }),
    );
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2600);
    return () => clearTimeout(t);
  }, [note]);

  if (state.status !== "ready") {
    return (
      <main className={`wrap ${styles.empty}`}>
        <div className={`paper ${styles.emptyCard}`}>
          <span className="tape" />
          <p className="hand">
            {state.status === "loading"
              ? "Unwrapping the order…"
              : state.status === "missing"
                ? "This bouquet link doesn't open. It may have been copied only partly; ask for the link again."
                : `Couldn't load this bouquet: ${state.message}`}
          </p>
        </div>
      </main>
    );
  }

  const b = state.bouquet;
  const groups = flowerGroups(b);

  return (
    <main className={`wrap ${styles.page}`}>
      <div className={styles.stageCol}>
        <CuttingMat className={styles.mat}>
          <StudioStage bouquet={b} turning={turning} look="fresh" />
          <p className={`type ${styles.hint}`}>drag to turn · pinch to zoom</p>
        </CuttingMat>
        <div className={styles.tools}>
          <button type="button" className="tag small" aria-pressed={turning} onClick={() => setTurning(!turning)}>
            Turning
          </button>
          <QualityPicker />
        </div>
      </div>

      <section className={styles.order} aria-labelledby="order-title">
        <p className="torn blush">a bouquet order</p>
        <h1 id="order-title" className={styles.title}>
          {b.name.trim() || "A bouquet for her"}
        </h1>
        <p className={styles.sub}>{totalStems(b)} stems</p>

        <ol className={styles.flowers}>
          {groups.map((g) => {
            const spec = getFlower(g.flower)!;
            return (
              <li key={g.n}>
                <span className={styles.num}>{g.n}</span>
                <FlowerSticker spec={spec} main={hexOf(g.main)} detail={hexOf(g.detail)} size={52} />
                <span className={styles.flowerText}>{g.text}</span>
                <b className={styles.count}>× {g.count}</b>
              </li>
            );
          })}
        </ol>

        <dl className={styles.details}>
          {briefRows(b).map((r) => (
            <div key={r.label} className={r.label === "Swaps" && !b.brief.swapOk ? styles.important : undefined}>
              <dt className="type">{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>

        <div className={styles.actions}>
          <button
            type="button"
            className="tag red"
            onClick={() =>
              navigator.clipboard?.writeText(briefText(b, window.location.href)).then(
                () => setNote("Order copied"),
                () => setNote("Copying is blocked here"),
              )
            }
          >
            Copy the order as text
          </button>
        </div>
        <p className={`hand ${styles.made}`}>
          designed with <Link href="/">happiest</Link>
        </p>
      </section>
      <StickyNote message={note} />
    </main>
  );
}
