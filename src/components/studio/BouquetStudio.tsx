"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { floristLines, listText, pipeCleanerLines } from "@/bouquet/parts";
import { DEFAULT_BOUQUET, PRESETS } from "@/bouquet/presets";
import {
  MAX_STEMS,
  readBouquet,
  SHAPES,
  signature,
  totalStems,
  WRAPS,
  wrapSlots,
  type Bouquet,
  type Brief,
  type ShapeId,
  type WrapId,
} from "@/bouquet/schema";
import { recentMains } from "@/bouquet/given";
import { newId, store, useSavedBouquets, type SavedBouquet } from "@/bouquet/store";
import { summarise } from "@/bouquet/summary";
import { PALETTES, surprise, type PaletteId } from "@/bouquet/surprise";
import { getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import { useHerProfile } from "@/her/profile";
import { look as lookPref } from "@/lib/prefs";
import { sound } from "@/lib/sound";
import { CARD_PHOTO } from "@/share/card";
import { ComingUp } from "../her/ComingUp";
import { CuttingMat } from "../ui/CuttingMat";
import { FlowerSticker } from "../ui/FlowerSticker";
import { StickyNote } from "../ui/StickyNote";
import { TobiPeek, type TobiMood } from "../ui/TobiPeek";
import { useReducedMotion } from "../useReducedMotion";
import { LookSwitch, QualityPicker } from "../ViewSettings";
import briefStyles from "./Brief.module.css";
import { BriefCard } from "./BriefCard";
import { Buckets, DRAG_TYPE } from "./Buckets";
import { SavedBouquets } from "./SavedBouquets";
import { SendSheet } from "./SendSheet";
import { StudioStage, type Snapshot } from "./StudioStage";
import styles from "./Studio.module.css";
import { PaletteStrip, Swatch } from "./Swatches";

const DRAFT_KEY = "happiest:draft";
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function loadDraft(): { bouquet: Bouquet; savedId: string | null } {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    const bouquet = readBouquet(raw?.bouquet);
    if (bouquet) return { bouquet, savedId: typeof raw.savedId === "string" ? raw.savedId : null };
  } catch {}
  return { bouquet: DEFAULT_BOUQUET, savedId: null };
}

const SHAPE_ICONS: Record<ShapeId, string> = {
  dome: "M4 20 Q16 2 28 20 Z",
  tall: "M10 22 Q16 0 22 22 Z",
  loose: "M3 21 Q8 6 14 14 Q18 2 24 12 Q29 8 29 21 Z",
  front: "M4 22 Q4 6 16 4 Q28 6 28 22 Q16 16 4 22 Z",
};
const WRAP_ICONS: Record<WrapId, string> = {
  cone: "M5 6 L27 6 L18 28 L14 28 Z M10 6 L15 28 M22 6 L17 28",
  korean: "M4 9 L10 3 L13 11 L16 2 L19 11 L22 3 L28 9 L18 28 L14 28 Z",
  simple: "M6 6 L26 6 L18 28 L14 28 Z",
  kraft: "M5 7 Q9 4 12 8 Q16 3 20 8 Q24 4 27 7 L18 28 L14 28 Z M11 13 L14 19 M21 12 L19 17",
  mesh: "M5 6 L27 6 L18 28 L14 28 Z M9 6 L20 20 M15 6 L22 15 M23 6 L12 20 M17 6 L10 15",
  cellophane: "M4 4 L12 10 L16 2 L20 10 L28 4 L18 28 L14 28 Z M10 14 L13 20",
  box: "M6 12 L6 25 Q16 29 26 25 L26 12 M6 12 Q16 16 26 12 Q16 8 6 12 M6 18 Q16 22 26 18",
  basket: "M5 15 L27 15 L24 27 L8 27 Z M8 15 Q16 0 24 15 M6 20 L26 20",
  none: "M16 6 L16 28 M12 18 Q16 12 20 18 Q16 24 12 18",
};

/** On phones the workbench is split into tabs under the mat. */
type Tab = "flowers" | "hand" | "wrap" | "extras" | "list";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "flowers", label: "Flowers", icon: "M12 4c2 2 2 5 0 7-2-2-2-5 0-7zM12 11c3-1 6 0 7 3-3 1-6 0-7-3zM12 11c-3-1-6 0-7 3 3 1 6 0 7-3zM12 11v9" },
  { id: "hand", label: "In hand", icon: "M7 21l3-9M12 21V11M17 21l-3-9M9 7a3 3 0 106 0 3 3 0 10-6 0" },
  { id: "wrap", label: "Wrap", icon: "M5 6h14l-5 15h-4zM9 6l3 15M15 6l-3 15" },
  { id: "extras", label: "Extras", icon: "M12 3l2.4 5.2 5.6.6-4.2 3.8 1.2 5.5L12 15.3 7 18.1l1.2-5.5L4 8.8l5.6-.6z" },
  { id: "list", label: "Florist", icon: "M21 3L3 10.5l7 2.5 2.5 7L21 3zM10 13l5-5" },
];

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3";
const DICE = "M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01";
const TURN = "M21 12a9 9 0 11-3-6.7M21 4v5h-5";
const SHUFFLE = "M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5";
const SAVE = "M12 21s-8-4.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 6.5-8 11-8 11z";

export default function BouquetStudio() {
  const [initial] = useState(loadDraft);
  const [bouquet, setBouquet] = useState<Bouquet>(initial.bouquet);
  const [savedId, setSavedId] = useState<string | null>(initial.savedId);
  const [history, setHistory] = useState<Bouquet[]>([]);
  const [picker, setPicker] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("flowers");
  const look = lookPref.use();
  const [palette, setPalette] = useState<PaletteId>("her");
  const [note, setNote] = useState("");
  const [tobi, setTobi] = useState<{ say: string; mood: TobiMood }>({ say: "tap a bucket to add a flower", mood: "happy" });
  const [dragging, setDragging] = useState(false);
  const reduceMotion = useReducedMotion();
  const [turningChoice, setTurning] = useState<boolean | null>(null);
  const turning = turningChoice ?? !reduceMotion;
  const saved = useSavedBouquets();
  const her = useHerProfile();
  const typingSnapshot = useRef<Bouquet | null>(null);
  const workRef = useRef<HTMLElement>(null);
  const snapRef = useRef<Snapshot | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ bouquet, savedId }));
    } catch {}
  }, [bouquet, savedId]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2800);
    return () => clearTimeout(t);
  }, [note]);

  const react = (say: string, mood: TobiMood = "happy") => setTobi({ say, mood });

  /** Every change goes through here so it can be undone. */
  const change = (next: Bouquet | ((b: Bouquet) => Bouquet)) => {
    setHistory((h) => [...h.slice(-39), bouquet]);
    setBouquet(typeof next === "function" ? next(bouquet) : next);
  };
  const setStem = (i: number, patch: Partial<Bouquet["stems"][number]>) =>
    change((b) => ({ ...b, stems: b.stems.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));

  const typed = (patch: Partial<Bouquet>) => {
    if (typingSnapshot.current) {
      const snap = typingSnapshot.current;
      setHistory((h) => [...h.slice(-39), snap]);
      typingSnapshot.current = null;
    }
    setBouquet((b) => ({ ...b, ...patch }));
  };

  const setBrief = (patch: Partial<Brief>) => change((b) => ({ ...b, brief: { ...b.brief, ...patch } }));
  const typeBrief = (patch: Partial<Brief>) => typed({ brief: { ...bouquet.brief, ...patch } });

  /** The bouquet from the front, always as fresh flowers: that's what the florist makes. */
  const takePhoto = useCallback(async () => {
    if (lookPref.get() !== "fresh") {
      lookPref.set("fresh");
      await new Promise((r) => setTimeout(r, 700));
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return snapRef.current?.(CARD_PHOTO.width, CARD_PHOTO.height) ?? null;
  }, []);
  const closeSend = useCallback(() => setSending(false), []);

  const stems = totalStems(bouquet);
  const counts: Record<string, number> = {};
  for (const s of bouquet.stems) counts[s.flower] = (counts[s.flower] ?? 0) + s.count;

  const addFlower = (id: string) => {
    const spec = getFlower(id);
    if (!spec) return;
    if (stems >= MAX_STEMS) return setNote(`${MAX_STEMS} stems is as many as a bouquet can hold`);
    const at = bouquet.stems.findLastIndex((s) => s.flower === id && s.count < 24);
    if (at >= 0) setStem(at, { count: bouquet.stems[at].count + 1 });
    else if (bouquet.stems.length >= 20) return setNote("That's as many kinds as a bouquet can hold");
    else
      change((b) => ({
        ...b,
        stems: [...b.stems, { flower: id, main: spec.defaults.main, detail: spec.defaults.detail, count: 1 }],
      }));
    sound.pop();
    react(pick([`ooh, a ${spec.name.toLowerCase()}!`, "pretty!", "more please!", `one more ${spec.name.toLowerCase()}`]), "wow");
  };

  const addFlowerAt = (i: number) => {
    const s = bouquet.stems[i];
    if (stems >= MAX_STEMS) return setNote(`${MAX_STEMS} stems is as many as a bouquet can hold`);
    setStem(i, { count: Math.min(24, s.count + 1) });
    sound.pop();
  };

  const undo = () => {
    const prev = history.at(-1);
    if (!prev) return setNote("Nothing to undo");
    setHistory((h) => h.slice(0, -1));
    setBouquet(prev);
    sound.drop();
    react("oops, undone", "wink");
  };

  const isSaved = !!savedId && saved.some((s) => s.id === savedId);

  const save = async () => {
    const existing = saved.find((s) => s.id === savedId);
    const name = bouquet.name.trim() || summarise(bouquet) || "Untitled bouquet";
    const entry: SavedBouquet = {
      id: existing?.id ?? newId(),
      bouquet: { ...bouquet, name },
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      given: existing?.given ?? null,
    };
    try {
      const id = await store.save(entry);
      setBouquet(entry.bouquet);
      setSavedId(id);
      sound.chime();
      react(existing ? "changes tucked away" : "saved! she'll love it", "wink");
    } catch (e) {
      setNote(`Couldn't save: ${(e as Error).message}`);
    }
  };

  const surpriseMe = () => {
    const next = surprise({
      palette,
      seed: Math.floor(Math.random() * 2 ** 31),
      avoid: [...saved.map((s) => signature(s.bouquet)), signature(bouquet)],
      keep: { tobi: bouquet.tobi, card: bouquet.card },
      her,
      recent: recentMains(saved),
    });
    setPicker(null);
    setSavedId(null);
    change(next);
    sound.rustle();
    sound.pop();
    react(pick(["how about this?", "ta-da!", "ooh, a new idea", "she's never had this one"]), "wow");
  };

  const rearrange = () => {
    change((b) => ({ ...b, seed: 1 + Math.floor(Math.random() * 1_000_000) }));
    sound.rustle();
  };

  const listMode = look === "fresh" ? "florist" : "pipe";
  const copyList = () => {
    const text = listText(bouquet, listMode);
    navigator.clipboard?.writeText(text).then(
      () => setNote("List copied"),
      () => setNote("Copying is blocked here. Select the list and copy it."),
    );
  };

  /** On phones, show the chosen tab just under the mat. */
  const openTab = (t: Tab) => {
    setTab(t);
    setPicker(null);
    requestAnimationFrame(() => {
      const panel = document.getElementById(`panel-${t}`);
      if (!panel || !window.matchMedia("(max-width: 960px)").matches) return;
      const top = workRef.current?.getBoundingClientRect().top ?? 0;
      // only scroll once the mat is pinned; at the top of the page everything is already in view
      if (top < 0) panel.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    });
  };

  const lines = look === "pipe" ? pipeCleanerLines(bouquet) : floristLines(bouquet);
  const wrapColours: (readonly ["paper" | "inner" | "ribbon", string, "roll" | "spool"])[] = [
    ...wrapSlots(bouquet.wrap.style).map(([k, label]) => [k, label, "roll"] as const),
    ["ribbon", "Ribbon", "spool"] as const,
  ];

  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const panel = (t: Tab) => ({
    id: `panel-${t}`,
    role: "tabpanel" as const,
    "aria-labelledby": `tab-${t}`,
    className: `${styles.panel} ${tab === t ? styles.active : ""}`,
  });

  return (
    <>
      <header className={`wrap ${styles.top}`}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>the workbench</h1>
          <p className={`hand ${styles.titleNote}`}>pick, twist, wrap, give</p>
        </div>
        <div className={styles.topActions}>
          <button type="button" className={`tag red ${styles.wideOnly}`} onClick={surpriseMe}>
            Surprise me
          </button>
          <label className={styles.paletteSelect}>
            <span className="sr-only">Colours for Surprise me</span>
            <select value={palette} onChange={(e) => setPalette(e.target.value as PaletteId)}>
              {Object.entries(PALETTES).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={`tag ${styles.wideOnly}`} onClick={undo}>
            Undo
          </button>
        </div>
      </header>

      <div className="wrap">
        <ComingUp link={false} />
      </div>

      <nav className={`wrap ${styles.ideas}`} aria-label="Starting points">
        <span className="hand">start from</span>
        {PRESETS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            className={styles.idea}
            style={{ "--tilt": `${[-2, 1.5, -1, 2][i % 4]}deg` } as React.CSSProperties}
            onClick={() => {
              setPicker(null);
              setSavedId(null);
              change({ ...p.bouquet, tobi: bouquet.tobi, card: bouquet.card });
              sound.rustle();
              react(p.id === "favourites" ? "her favourites!" : "good choice", "wow");
            }}
          >
            {p.label}
          </button>
        ))}
      </nav>

      <main ref={workRef} className={`wrap ${styles.work}`}>
        <div className={styles.left}>
          <div
            className={`${styles.stageCard} ${dragging ? styles.dropping : ""}`}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
              if (!dragging) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              const id = e.dataTransfer.getData(DRAG_TYPE);
              setDragging(false);
              if (id) {
                e.preventDefault();
                addFlower(id);
              }
            }}
          >
            <TobiPeek say={tobi.say} mood={tobi.mood} className={styles.tobiAbove} />
            <CuttingMat className={styles.mat}>
              <StudioStage bouquet={bouquet} turning={turning} look={look} snapRef={snapRef} />
              {stems === 0 && <p className={`hand ${styles.empty}`}>an empty mat. tap a bucket below!</p>}
              {dragging && <p className={`hand ${styles.dropHint}`}>drop it here!</p>}
              <TobiPeek say={tobi.say} mood={tobi.mood} live={false} className={styles.tobiInMat} />
              <LookSwitch iconOnly className={`${styles.matLook} ${styles.phoneOnly}`} />
              <QualityPicker compact className={`${styles.matQuality} ${styles.phoneOnly}`} />
              <span className={`type ${styles.stemCount}`}>
                {stems} {stems === 1 ? "stem" : "stems"}
              </span>
            </CuttingMat>
            <div className={styles.stageBar} role="toolbar" aria-label="Workbench tools">
              <LookSwitch className={styles.wideOnly} />
              <QualityPicker compact className={styles.wideOnly} />
              <button type="button" className={`tag small ${styles.tool} ${styles.phoneOnly}`} onClick={undo} aria-label="Undo">
                <Icon d={UNDO} />
              </button>
              <button type="button" className={`tag small red ${styles.tool} ${styles.phoneOnly}`} onClick={surpriseMe} aria-label="Surprise me">
                <Icon d={DICE} />
              </button>
              <button type="button" className={`tag small ${styles.tool}`} aria-pressed={turning} onClick={() => setTurning(!turning)} aria-label="Turning">
                <Icon d={TURN} />
                <span className={styles.toolLabel}>Turning</span>
              </button>
              <button type="button" className={`tag small kraft ${styles.tool}`} onClick={rearrange} aria-label="Rearrange">
                <Icon d={SHUFFLE} />
                <span className={styles.toolLabel}>Rearrange</span>
              </button>
              <button type="button" className={`tag small red ${styles.tool} ${styles.phoneOnly} ${styles.saveTool}`} onClick={save}>
                <Icon d={SAVE} />
                {isSaved ? "Saved" : "Save"}
              </button>
            </div>
          </div>
          <div {...panel("flowers")}>
            <Buckets counts={counts} onAdd={addFlower} favourites={her.flowers} avoid={her.avoidFlowers} />
          </div>
        </div>

        <div className={styles.right}>
          <section {...panel("hand")} className={`${panel("hand").className} paper lined ${styles.card} tilt-r`}>
            <span className="tape" />
            <h2 className="torn blush">in your hand</h2>
            <label className="sr-only" htmlFor="bouquet-name">
              Bouquet name
            </label>
            <input
              id="bouquet-name"
              className={styles.nameInput}
              type="text"
              maxLength={80}
              placeholder="name this bouquet…"
              value={bouquet.name}
              onFocus={() => (typingSnapshot.current = bouquet)}
              onChange={(e) => typed({ name: e.target.value })}
            />
            {bouquet.stems.length === 0 && <p className={`hand ${styles.cardEmpty}`}>nothing in your hand yet</p>}
            <ul className={styles.stems}>
              {bouquet.stems.map((s, i) => {
                const spec = getFlower(s.flower)!;
                const mainKey = `stem-${i}-main`;
                const detailKey = `stem-${i}-detail`;
                return (
                  <li key={i} className={styles.stemRow}>
                    <FlowerSticker spec={spec} main={hexOf(s.main as ColourKey)} detail={hexOf(s.detail as ColourKey)} size={46} />
                    <span className={styles.stemName}>{spec.name}</span>
                    <div className={styles.duo}>
                      <Swatch
                        colour={s.main as ColourKey}
                        label={`${spec.name} colour`}
                        open={picker === mainKey}
                        onClick={() => setPicker(picker === mainKey ? null : mainKey)}
                      />
                      <Swatch
                        small
                        colour={s.detail as ColourKey}
                        label={`${spec.name} ${spec.detailLabel.toLowerCase()}`}
                        open={picker === detailKey}
                        onClick={() => setPicker(picker === detailKey ? null : detailKey)}
                      />
                    </div>
                    <div className={styles.stepper}>
                      <button
                        type="button"
                        aria-label={`One fewer ${spec.name.toLowerCase()}`}
                        onClick={() => {
                          if (s.count === 1) {
                            change((b) => ({ ...b, stems: b.stems.filter((_, k) => k !== i) }));
                            sound.snip();
                            react("bye bye", "wink");
                          } else setStem(i, { count: s.count - 1 });
                        }}
                      >
                        −
                      </button>
                      <b aria-live="polite">{s.count}</b>
                      <button type="button" aria-label={`One more ${spec.name.toLowerCase()}`} onClick={() => addFlowerAt(i)}>
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={`Remove the ${spec.plural}`}
                      onClick={() => {
                        setPicker(null);
                        change((b) => ({ ...b, stems: b.stems.filter((_, k) => k !== i) }));
                        sound.snip();
                        react("snip!", "wink");
                      }}
                    >
                      ×
                    </button>
                    {picker === mainKey && (
                      <PaletteStrip
                        label={`${spec.name.toLowerCase()} colour`}
                        value={s.main as ColourKey}
                        onPick={(k) => {
                          setPicker(null);
                          setStem(i, { main: k });
                          sound.pop();
                        }}
                      />
                    )}
                    {picker === detailKey && (
                      <PaletteStrip
                        label={`${spec.name.toLowerCase()}: ${spec.detailLabel.toLowerCase()}`}
                        value={s.detail as ColourKey}
                        onPick={(k) => {
                          setPicker(null);
                          setStem(i, { detail: k });
                          sound.pop();
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section {...panel("wrap")} className={`${panel("wrap").className} paper kraft ${styles.card} tilt-l`}>
            <span className="tape tr butter" />
            <h2 className="torn">shape and wrap</h2>
            <div className={styles.options} role="group" aria-label="Shape">
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="tag small"
                  aria-pressed={bouquet.shape === s.id}
                  onClick={() => {
                    change((b) => ({ ...b, shape: s.id }));
                    sound.rustle();
                    react(`ooh, ${s.label.toLowerCase()}`);
                  }}
                >
                  <svg viewBox="0 0 32 26" width="22" height="18" aria-hidden="true">
                    <path d={SHAPE_ICONS[s.id]} fill="currentColor" opacity="0.85" />
                  </svg>
                  {s.label}
                </button>
              ))}
            </div>
            <div className={styles.options} role="group" aria-label="Wrap">
              {WRAPS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className="tag small"
                  aria-pressed={bouquet.wrap.style === w.id}
                  onClick={() => {
                    change((b) => ({ ...b, wrap: { ...b.wrap, style: w.id } }));
                    sound.rustle();
                    react(w.id === "none" ? "just a ribbon, nice" : "*crinkle crinkle*");
                  }}
                >
                  <svg viewBox="0 0 32 32" width="18" height="18" aria-hidden="true">
                    <path d={WRAP_ICONS[w.id]} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
                  </svg>
                  {w.label}
                </button>
              ))}
            </div>
            <div className={styles.wrapColours}>
              {wrapColours.map(([k, label, kind]) => (
                <div key={k} className={styles.wrapColour}>
                  <Swatch
                    kind={kind}
                    colour={bouquet.wrap[k] as ColourKey}
                    label={label}
                    open={picker === `wrap-${k}`}
                    onClick={() => setPicker(picker === `wrap-${k}` ? null : `wrap-${k}`)}
                  />
                  <span className="type">{label.toLowerCase()}</span>
                </div>
              ))}
            </div>
            {wrapColours.map(
              ([k, label, kind]) =>
                picker === `wrap-${k}` && (
                  <PaletteStrip
                    key={k}
                    kind={kind}
                    label={`${label.toLowerCase()} colour`}
                    value={bouquet.wrap[k] as ColourKey}
                    onPick={(c) => {
                      setPicker(null);
                      change((b) => ({ ...b, wrap: { ...b.wrap, [k]: c } }));
                      sound.rustle();
                    }}
                  />
                ),
            )}
          </section>

          <section {...panel("extras")} className={`${panel("extras").className} paper blush ${styles.card} tilt-r`}>
            <span className="tape tl mint" />
            <h2 className="torn">little extras</h2>
            <label className={styles.slider}>
              <span>
                leaves around the edge <b className="type">{bouquet.greenery}</b>
              </span>
              <input
                type="range"
                min={0}
                max={14}
                step={1}
                value={bouquet.greenery}
                onPointerDown={() => (typingSnapshot.current = bouquet)}
                onKeyDown={() => (typingSnapshot.current ??= bouquet)}
                onChange={(e) => typed({ greenery: Number(e.target.value) })}
              />
            </label>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={bouquet.tobi}
                onChange={(e) => {
                  const on = e.target.checked;
                  change((b) => ({ ...b, tobi: on }));
                  sound.pop();
                  react(on ? "me?! hi hi!" : "okay, I'll watch from here", on ? "wow" : "wink");
                }}
              />
              <span>tuck little Tobi in at the front</span>
            </label>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={!!bouquet.card}
                onChange={(e) => {
                  const on = e.target.checked;
                  change((b) => ({ ...b, card: on ? { message: "" } : null }));
                  sound.snip();
                  if (on) react("aww, a card");
                }}
              />
              <span>add a message card</span>
            </label>
            {bouquet.card && (
              <div className={styles.notecard}>
                <label className="sr-only" htmlFor="card-message">
                  Card message
                </label>
                <input
                  id="card-message"
                  type="text"
                  maxLength={60}
                  placeholder="for you, with love"
                  value={bouquet.card.message}
                  onFocus={() => (typingSnapshot.current = bouquet)}
                  onChange={(e) => typed({ card: { message: e.target.value } })}
                />
              </div>
            )}
          </section>

          <div {...panel("list")} className={`${panel("list").className} ${briefStyles.listPanel}`}>
            <BriefCard
              bouquet={bouquet}
              onChange={setBrief}
              onTyping={typeBrief}
              onStartTyping={() => (typingSnapshot.current = bouquet)}
              onAddCard={() => {
                change((b) => ({ ...b, card: { message: "" } }));
                openTab("extras");
              }}
              onSend={() => {
                if (stems === 0) return setNote("Add some flowers first");
                sound.pop();
                setSending(true);
              }}
            />
            <section className={styles.receipt} aria-label="The list">
              <p className={`type ${styles.receiptHead}`}>
                happiest · workbench
                <br />
                {today}
              </p>
              <div className={styles.receiptSwitch}>
                <LookSwitch />
              </div>
              <ul className={`type ${styles.lines}`}>
                {lines.length === 0 && <li>nothing yet</li>}
                {lines.map((l, i) => (
                  <li key={i}>
                    <span className={styles.lineText}>
                      {l.colour && <i style={{ background: hexOf(l.colour) }} />}
                      {l.text}
                    </span>
                    <span className={styles.lineQty}>{l.count ?? ""}</span>
                  </li>
                ))}
              </ul>
              <p className={`type ${styles.total}`}>
                <span>{look === "pipe" ? "pipe cleaners" : "stems"}</span>
                <span>{look === "pipe" ? lines.reduce((n, l) => n + (l.count ?? 0), 0) : stems}</span>
              </p>
              <p className={`type ${styles.receiptNote}`}>
                {look === "pipe" ? "30 cm pipe cleaners. buy a few extra." : "send this list to the florist with the picture."}
              </p>
              <div className={styles.receiptActions}>
                <button type="button" className="tag small" onClick={copyList}>
                  Copy list
                </button>
                <button type="button" className="tag red" onClick={save}>
                  {isSaved ? "Save changes" : "Save bouquet"}
                </button>
                {isSaved && (
                  <button
                    type="button"
                    className="tag small kraft"
                    onClick={() => {
                      setSavedId(null);
                      setNote("This is now a new, unsaved copy");
                    }}
                  >
                    Save as new
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      <SavedBouquets
        saved={saved}
        openId={savedId}
        onNote={(message) => {
          setNote(message);
          if (message.startsWith("Given")) react("yay! she got flowers!", "wow");
        }}
        onOpen={(s) => {
          setPicker(null);
          setSavedId(s.id);
          change(s.bouquet);
          sound.rustle();
          window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
          react(`back to "${s.bouquet.name || "this one"}"`);
        }}
      />

      <nav className={styles.tabBar} role="tablist" aria-label="Workbench sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => openTab(t.id)}
          >
            <Icon d={t.icon} size={20} />
            <span>{t.label}</span>
            {t.id === "hand" && stems > 0 && <b className={styles.tabBadge}>{stems}</b>}
          </button>
        ))}
      </nav>

      {sending && <SendSheet bouquet={bouquet} takePhoto={takePhoto} onClose={closeSend} onNote={setNote} />}

      <StickyNote message={note} />
    </>
  );
}
