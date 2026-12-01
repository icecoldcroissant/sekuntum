"use client";

import { useEffect, useRef, useState } from "react";
import { floristLines, listText, pipeCleanerLines } from "@/bouquet/parts";
import { DEFAULT_BOUQUET, PRESETS } from "@/bouquet/presets";
import { MAX_STEMS, readBouquet, SHAPES, signature, totalStems, WRAPS, type Bouquet, type ShapeId, type WrapId } from "@/bouquet/schema";
import { newId, store, useSavedBouquets, type SavedBouquet } from "@/bouquet/store";
import { summarise } from "@/bouquet/summary";
import { PALETTES, surprise, type PaletteId } from "@/bouquet/surprise";
import { getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import { sound } from "@/lib/sound";
import { CuttingMat } from "../ui/CuttingMat";
import { FlowerSticker } from "../ui/FlowerSticker";
import { StickyNote } from "../ui/StickyNote";
import { TobiPeek, type TobiMood } from "../ui/TobiPeek";
import { useReducedMotion } from "../useReducedMotion";
import { Buckets, DRAG_TYPE } from "./Buckets";
import { SavedBouquets } from "./SavedBouquets";
import { StudioStage } from "./StudioStage";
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
  simple: "M6 6 L26 6 L18 28 L14 28 Z",
  none: "M16 6 L16 28 M12 18 Q16 12 20 18 Q16 24 12 18",
};

export default function BouquetStudio() {
  const [initial] = useState(loadDraft);
  const [bouquet, setBouquet] = useState<Bouquet>(initial.bouquet);
  const [savedId, setSavedId] = useState<string | null>(initial.savedId);
  const [history, setHistory] = useState<Bouquet[]>([]);
  const [picker, setPicker] = useState<string | null>(null);
  const [mode, setMode] = useState<"pipe" | "florist">("pipe");
  const [palette, setPalette] = useState<PaletteId>("her");
  const [note, setNote] = useState("");
  const [tobi, setTobi] = useState<{ say: string; mood: TobiMood }>({ say: "tap a bucket to add a flower", mood: "happy" });
  const [dragging, setDragging] = useState(false);
  const reduceMotion = useReducedMotion();
  const [turningChoice, setTurning] = useState<boolean | null>(null);
  const turning = turningChoice ?? !reduceMotion;
  const saved = useSavedBouquets();
  const typingSnapshot = useRef<Bouquet | null>(null);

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
      givenOn: existing?.givenOn ?? null,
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
    });
    setPicker(null);
    setSavedId(null);
    change(next);
    sound.rustle();
    sound.pop();
    react(pick(["how about this?", "ta-da!", "ooh, a new idea", "she's never had this one"]), "wow");
  };

  const copyList = () => {
    const text = listText(bouquet, mode);
    navigator.clipboard?.writeText(text).then(
      () => setNote("List copied"),
      () => setNote("Copying is blocked here. Select the list and copy it."),
    );
  };

  const lines = mode === "pipe" ? pipeCleanerLines(bouquet) : floristLines(bouquet);
  const wrapColours = (
    [
      ["paper", "Paper", "roll"],
      ["inner", "Inner layer", "roll"],
      ["ribbon", "Ribbon", "spool"],
    ] as const
  ).filter(([k]) => (k === "ribbon" ? true : k === "inner" ? bouquet.wrap.style === "cone" : bouquet.wrap.style !== "none"));

  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <header className={`wrap ${styles.top}`}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>the workbench</h1>
          <p className={`hand ${styles.titleNote}`}>pick, twist, wrap, give</p>
        </div>
        <div className={styles.topActions}>
          <button type="button" className="tag red" onClick={surpriseMe}>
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
          <button type="button" className="tag" onClick={undo}>
            Undo
          </button>
        </div>
      </header>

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

      <main className={`wrap ${styles.work}`}>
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
            <TobiPeek say={tobi.say} mood={tobi.mood} />
            <CuttingMat className={styles.mat}>
              <StudioStage bouquet={bouquet} turning={turning} />
              {stems === 0 && <p className={`hand ${styles.empty}`}>an empty mat. tap a bucket below!</p>}
              {dragging && <p className={`hand ${styles.dropHint}`}>drop it here!</p>}
            </CuttingMat>
            <div className={styles.stageBar}>
              <button type="button" className="tag small" aria-pressed={turning} onClick={() => setTurning(!turning)}>
                Turning
              </button>
              <button
                type="button"
                className="tag small kraft"
                onClick={() => {
                  change((b) => ({ ...b, seed: 1 + Math.floor(Math.random() * 1_000_000) }));
                  sound.rustle();
                }}
              >
                Rearrange
              </button>
              <span className={`type ${styles.stemCount}`}>
                {stems} {stems === 1 ? "stem" : "stems"}
              </span>
            </div>
          </div>
          <Buckets counts={counts} onAdd={addFlower} />
        </div>

        <div className={styles.right}>
          <section className={`paper lined ${styles.card} tilt-r`} aria-labelledby="hand-title">
            <span className="tape" />
            <h2 id="hand-title" className="torn blush">
              in your hand
            </h2>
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

          <section className={`paper kraft ${styles.card} tilt-l`} aria-labelledby="wrap-title">
            <span className="tape tr butter" />
            <h2 id="wrap-title" className="torn">
              shape and wrap
            </h2>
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

          <section className={`paper blush ${styles.card} tilt-r`} aria-labelledby="extras-title">
            <span className="tape tl mint" />
            <h2 id="extras-title" className="torn">
              little extras
            </h2>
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

          <section className={styles.receipt} aria-labelledby="receipt-title">
            <p className={`type ${styles.receiptHead}`} id="receipt-title">
              happiest · workbench
              <br />
              {today}
            </p>
            <div className={styles.options} role="group" aria-label="List type">
              <button type="button" className="tag small" aria-pressed={mode === "pipe"} onClick={() => setMode("pipe")}>
                Pipe cleaners
              </button>
              <button type="button" className="tag small" aria-pressed={mode === "florist"} onClick={() => setMode("florist")}>
                Real flowers
              </button>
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
              <span>{mode === "pipe" ? "pipe cleaners" : "stems"}</span>
              <span>{mode === "pipe" ? lines.reduce((n, l) => n + (l.count ?? 0), 0) : stems}</span>
            </p>
            <p className={`type ${styles.receiptNote}`}>
              {mode === "pipe" ? "30 cm pipe cleaners. buy a few extra." : "send this list to a florist."}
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
      </main>

      <SavedBouquets
        saved={saved}
        openId={savedId}
        onNote={setNote}
        onGiven={(given) => {
          if (given) {
            sound.chime();
            react("yay! she got flowers!", "wow");
          }
          setNote(given ? "Marked as given today" : "Unmarked");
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

      <div className={styles.mobileBar}>
        <button type="button" className="tag red small" onClick={surpriseMe}>
          Surprise
        </button>
        <button type="button" className="tag small" onClick={undo}>
          Undo
        </button>
        <button type="button" className="tag small kraft" onClick={save}>
          {isSaved ? "Save changes" : "Save"}
        </button>
      </div>

      <StickyNote message={note} />
    </>
  );

  function addFlowerAt(i: number) {
    const s = bouquet.stems[i];
    if (stems >= MAX_STEMS) return setNote(`${MAX_STEMS} stems is as many as a bouquet can hold`);
    setStem(i, { count: Math.min(24, s.count + 1) });
    sound.pop();
  }
}
