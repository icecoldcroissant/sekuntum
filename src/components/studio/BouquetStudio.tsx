"use client";

import { useEffect, useRef, useState } from "react";
import { floristLines, listText, pipeCleanerLines } from "@/bouquet/parts";
import { DEFAULT_BOUQUET, PRESETS } from "@/bouquet/presets";
import { MAX_STEMS, readBouquet, SHAPES, signature, totalStems, WRAPS, type Bouquet } from "@/bouquet/schema";
import { newId, store, useSavedBouquets, type SavedBouquet } from "@/bouquet/store";
import { summarise } from "@/bouquet/summary";
import { PALETTES, surprise, type PaletteId } from "@/bouquet/surprise";
import { CATALOG, getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import { useReducedMotion } from "../useReducedMotion";
import { SavedBouquets } from "./SavedBouquets";
import { StudioStage } from "./StudioStage";
import styles from "./Studio.module.css";
import { PaletteStrip, Swatch } from "./Swatches";

const DRAFT_KEY = "happiest:draft";

function loadDraft(): { bouquet: Bouquet; savedId: string | null } {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    const bouquet = readBouquet(raw?.bouquet);
    if (bouquet) return { bouquet, savedId: typeof raw.savedId === "string" ? raw.savedId : null };
  } catch {}
  return { bouquet: DEFAULT_BOUQUET, savedId: null };
}

export default function BouquetStudio() {
  const [initial] = useState(loadDraft);
  const [bouquet, setBouquet] = useState<Bouquet>(initial.bouquet);
  const [savedId, setSavedId] = useState<string | null>(initial.savedId);
  const [history, setHistory] = useState<Bouquet[]>([]);
  const [picker, setPicker] = useState<string | null>(null);
  const [mode, setMode] = useState<"pipe" | "florist">("pipe");
  const [palette, setPalette] = useState<PaletteId>("her");
  const [addFlower, setAddFlower] = useState(CATALOG[0].id);
  const [toast, setToast] = useState("");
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
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  /** Every change goes through here so it can be undone. */
  const change = (next: Bouquet | ((b: Bouquet) => Bouquet)) => {
    setHistory((h) => [...h.slice(-39), bouquet]);
    setBouquet(typeof next === "function" ? next(bouquet) : next);
  };
  const setStem = (i: number, patch: Partial<Bouquet["stems"][number]>) =>
    change((b) => ({ ...b, stems: b.stems.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));

  /** Typing in a text box is one undo step, not one per letter. */
  const typed = (patch: Partial<Bouquet>) => {
    if (typingSnapshot.current) {
      const snap = typingSnapshot.current;
      setHistory((h) => [...h.slice(-39), snap]);
      typingSnapshot.current = null;
    }
    setBouquet((b) => ({ ...b, ...patch }));
  };

  const undo = () => {
    const prev = history.at(-1);
    if (!prev) return setToast("Nothing to undo");
    setHistory((h) => h.slice(0, -1));
    setBouquet(prev);
  };

  const stems = totalStems(bouquet);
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
    await store.save(entry);
    setBouquet(entry.bouquet);
    setSavedId(entry.id);
    setToast(existing ? "Changes saved" : "Bouquet saved");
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
    setToast("New idea ready. Tweak it, or press Surprise me again.");
  };

  const copyList = () => {
    const text = listText(bouquet, mode);
    navigator.clipboard?.writeText(text).then(
      () => setToast("List copied"),
      () => setToast("Copying is blocked here. Select the list and copy it."),
    );
  };

  const lines = mode === "pipe" ? pipeCleanerLines(bouquet) : floristLines(bouquet);
  const wrapColours = (
    [
      ["paper", "Paper"],
      ["inner", "Inner layer"],
      ["ribbon", "Ribbon"],
    ] as const
  ).filter(([k]) => (k === "ribbon" ? true : k === "inner" ? bouquet.wrap.style === "cone" : bouquet.wrap.style !== "none"));

  return (
    <>
      <header className={`wrap ${styles.top}`}>
        <div>
          <h1 className={styles.title}>The studio</h1>
          <p className={styles.lede}>Pick flowers and colours, then wrap it up. Everything saves as you go.</p>
        </div>
        <div className={styles.topActions}>
          <button type="button" className="pill primary" onClick={surpriseMe}>
            Surprise me
          </button>
          <label className={styles.inline}>
            <span className="sr-only">Colours for Surprise me</span>
            <select value={palette} onChange={(e) => setPalette(e.target.value as PaletteId)}>
              {Object.entries(PALETTES).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="pill" onClick={undo}>
            Undo
          </button>
        </div>
      </header>

      <nav className={`wrap ${styles.presets}`} aria-label="Starting points">
        <span>Start from</span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`pill ${styles.chip}`}
            onClick={() => {
              setPicker(null);
              setSavedId(null);
              change({ ...p.bouquet, tobi: bouquet.tobi, card: bouquet.card });
            }}
          >
            {p.label}
          </button>
        ))}
      </nav>

      <main className={`wrap ${styles.work}`}>
        <div className={styles.stageWrap}>
          <div className={styles.stage}>
            <StudioStage bouquet={bouquet} turning={turning} />
            {stems === 0 && <p className={styles.empty}>Add a flower to start your bouquet</p>}
          </div>
          <div className={styles.bar}>
            <button type="button" className="pill" aria-pressed={turning} onClick={() => setTurning(!turning)}>
              Turning
            </button>
            <button
              type="button"
              className="pill"
              onClick={() => change((b) => ({ ...b, seed: 1 + Math.floor(Math.random() * 1_000_000) }))}
            >
              Rearrange
            </button>
            <span className={styles.count}>
              {stems} {stems === 1 ? "stem" : "stems"}
            </span>
          </div>
        </div>

        <div className={styles.panel}>
          <section className={styles.sec}>
            <label className={styles.label} htmlFor="bouquet-name">
              Bouquet name
            </label>
            <input
              id="bouquet-name"
              type="text"
              maxLength={80}
              placeholder="Pink lilies for Saturday"
              value={bouquet.name}
              onFocus={() => (typingSnapshot.current = bouquet)}
              onChange={(e) => typed({ name: e.target.value })}
            />
          </section>

          <section className={styles.sec}>
            <h2>Flowers</h2>
            {bouquet.stems.length === 0 && <p className={styles.note}>No flowers yet. Add one below or pick a starting point.</p>}
            <ul className={styles.stems}>
              {bouquet.stems.map((s, i) => {
                const spec = getFlower(s.flower)!;
                const mainKey = `stem-${i}-main`;
                const detailKey = `stem-${i}-detail`;
                return (
                  <li key={i} className={styles.stemRow}>
                    <select
                      aria-label="Flower"
                      value={s.flower}
                      onChange={(e) => setStem(i, { flower: e.target.value })}
                    >
                      {CATALOG.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                    <div className={styles.duo}>
                      <Swatch
                        colour={s.main as ColourKey}
                        label="Colour"
                        open={picker === mainKey}
                        onClick={() => setPicker(picker === mainKey ? null : mainKey)}
                      />
                      <Swatch
                        small
                        colour={s.detail as ColourKey}
                        label={spec.detailLabel}
                        open={picker === detailKey}
                        onClick={() => setPicker(picker === detailKey ? null : detailKey)}
                      />
                    </div>
                    <div className={styles.stepper}>
                      <button
                        type="button"
                        aria-label={`One fewer ${spec.name.toLowerCase()}`}
                        onClick={() => setStem(i, { count: Math.max(1, s.count - 1) })}
                      >
                        −
                      </button>
                      <b aria-live="polite">{s.count}</b>
                      <button
                        type="button"
                        aria-label={`One more ${spec.name.toLowerCase()}`}
                        onClick={() => {
                          if (stems >= MAX_STEMS) return setToast(`That's ${MAX_STEMS} stems, the most a bouquet can hold`);
                          setStem(i, { count: Math.min(24, s.count + 1) });
                        }}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={`Remove ${spec.plural}`}
                      onClick={() => {
                        setPicker(null);
                        change((b) => ({ ...b, stems: b.stems.filter((_, k) => k !== i) }));
                      }}
                    >
                      ×
                    </button>
                    {picker === mainKey && (
                      <PaletteStrip
                        label={`${spec.name} colour`}
                        value={s.main as ColourKey}
                        onPick={(k) => {
                          setPicker(null);
                          setStem(i, { main: k });
                        }}
                      />
                    )}
                    {picker === detailKey && (
                      <PaletteStrip
                        label={`${spec.name}: ${spec.detailLabel.toLowerCase()}`}
                        value={s.detail as ColourKey}
                        onPick={(k) => {
                          setPicker(null);
                          setStem(i, { detail: k });
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
            <div className={styles.addRow}>
              <select aria-label="Flower to add" value={addFlower} onChange={(e) => setAddFlower(e.target.value)}>
                {CATALOG.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="pill"
                onClick={() => {
                  const spec = getFlower(addFlower)!;
                  if (bouquet.stems.length >= 20) return setToast("That's as many kinds as a bouquet can hold");
                  change((b) => ({
                    ...b,
                    stems: [...b.stems, { flower: spec.id, main: spec.defaults.main, detail: spec.defaults.detail, count: 2 }],
                  }));
                }}
              >
                Add flower
              </button>
            </div>
          </section>

          <section className={styles.sec}>
            <h2>Shape</h2>
            <div className={styles.seg}>
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="pill"
                  aria-pressed={bouquet.shape === s.id}
                  onClick={() => change((b) => ({ ...b, shape: s.id }))}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </section>

          <section className={styles.sec}>
            <h2>Wrap</h2>
            <div className={styles.seg}>
              {WRAPS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className="pill"
                  aria-pressed={bouquet.wrap.style === w.id}
                  onClick={() => change((b) => ({ ...b, wrap: { ...b.wrap, style: w.id } }))}
                >
                  {w.label}
                </button>
              ))}
            </div>
            <div className={styles.wrapColours}>
              {wrapColours.map(([k, label]) => (
                <div key={k} className={styles.wrapColour}>
                  <Swatch
                    small
                    colour={bouquet.wrap[k] as ColourKey}
                    label={label}
                    open={picker === `wrap-${k}`}
                    onClick={() => setPicker(picker === `wrap-${k}` ? null : `wrap-${k}`)}
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
            {wrapColours.map(
              ([k, label]) =>
                picker === `wrap-${k}` && (
                  <PaletteStrip
                    key={k}
                    label={`${label} colour`}
                    value={bouquet.wrap[k] as ColourKey}
                    onPick={(c) => {
                      setPicker(null);
                      change((b) => ({ ...b, wrap: { ...b.wrap, [k]: c } }));
                    }}
                  />
                ),
            )}
          </section>

          <section className={styles.sec}>
            <h2>Extras</h2>
            <label className={styles.slider}>
              <span>
                Leaves around the edge <b>{bouquet.greenery}</b>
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
              <input type="checkbox" checked={bouquet.tobi} onChange={(e) => change((b) => ({ ...b, tobi: e.target.checked }))} />
              Little Tobi tucked in at the front
            </label>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={!!bouquet.card}
                onChange={(e) => change((b) => ({ ...b, card: e.target.checked ? { message: "" } : null }))}
              />
              Message card
            </label>
            {bouquet.card && (
              <input
                type="text"
                aria-label="Card message"
                maxLength={60}
                placeholder="For you, with love"
                value={bouquet.card.message}
                onFocus={() => (typingSnapshot.current = bouquet)}
                onChange={(e) => typed({ card: { message: e.target.value } })}
              />
            )}
          </section>

          <section className={styles.sec}>
            <h2>What you need</h2>
            <div className={styles.seg}>
              <button type="button" className="pill" aria-pressed={mode === "pipe"} onClick={() => setMode("pipe")}>
                Pipe cleaners
              </button>
              <button type="button" className="pill" aria-pressed={mode === "florist"} onClick={() => setMode("florist")}>
                Real flowers
              </button>
            </div>
            <ul className={styles.parts}>
              {lines.length === 0 && <li>Nothing yet</li>}
              {lines.map((l, i) => (
                <li key={i}>
                  <span className={styles.dot} style={{ background: l.colour ? hexOf(l.colour) : "#ffffff" }} />
                  <span className={styles.num}>{l.count ?? ""}</span>
                  <span>{l.text}</span>
                </li>
              ))}
            </ul>
            <p className={styles.note}>
              {mode === "pipe"
                ? "Rough count of 30 cm pipe cleaners. Buy a few extra. Paper and ribbon are separate."
                : "Copy the list to send to a florist."}
            </p>
            <div className={styles.bar}>
              <button type="button" className="pill" onClick={copyList}>
                Copy list
              </button>
              <button type="button" className="pill primary" onClick={save}>
                {isSaved ? "Save changes" : "Save bouquet"}
              </button>
              {isSaved && (
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    setSavedId(null);
                    setToast("This is now a new, unsaved copy");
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
        onToast={setToast}
        onOpen={(s) => {
          setPicker(null);
          setSavedId(s.id);
          change(s.bouquet);
          window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
          setToast(`Opened ${s.bouquet.name || "bouquet"}`);
        }}
      />

      <div className={`${styles.toast} ${toast ? styles.show : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
