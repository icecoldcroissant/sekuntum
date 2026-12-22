"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePhotoUrl } from "@/bouquet/photos";
import { useSavedBouquets, useStoreStatus, type SavedBouquet } from "@/bouquet/store";
import { summarise } from "@/bouquet/summary";
import { CATALOG } from "@/flowers/catalog";
import { COLOUR_KEYS, FLOWER_COLOURS, hexOf, type ColourKey } from "@/flowers/palette";
import { daysBetween, dayText, nextOccurrence, upcoming, whenText, yearsText, type Occasion } from "@/her/occasions";
import { newOccasionId, updateProfile, useHerProfile, useProfileStatus, type HerProfile } from "@/her/profile";
import { sound } from "@/lib/sound";
import { BouquetSticker } from "../ui/BouquetSticker";
import { FlowerSticker } from "../ui/FlowerSticker";
import { StickyNote } from "../ui/StickyNote";
import { ComingUp, useToday } from "./ComingUp";
import { GivenSheet } from "./GivenSheet";
import styles from "./Her.module.css";

type State = "none" | "fav" | "avoid";
const BADGE: Record<State, string> = { none: "", fav: "♥", avoid: "✕" };
const SAY: Record<State, string> = { none: "", fav: ", a favourite", avoid: ", not for her" };

/** Tap once for a favourite, again for "not for her", again to clear. */
function cycle<T extends string>(fav: readonly T[], avoid: readonly T[], id: T): { fav: T[]; avoid: T[] } {
  if (fav.includes(id)) return { fav: fav.filter((x) => x !== id), avoid: [...avoid, id] };
  if (avoid.includes(id)) return { fav: [...fav], avoid: avoid.filter((x) => x !== id) };
  return { fav: [...fav, id], avoid: [...avoid] };
}
const stateOf = (fav: readonly string[], avoid: readonly string[], id: string): State =>
  fav.includes(id) ? "fav" : avoid.includes(id) ? "avoid" : "none";

const prettyDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function HerPage() {
  const profile = useHerProfile();
  const status = useProfileStatus();
  const store = useStoreStatus();
  const saved = useSavedBouquets();
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const editingEntry = saved.find((s) => s.id === editing) ?? null;

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2800);
    return () => clearTimeout(t);
  }, [note]);

  const signedIn = store.mode === "account";
  const statusText =
    status === "loading"
      ? "Fetching her profile…"
      : status === "saving"
        ? "Saving…"
        : status === "error"
          ? "Couldn't save just now. It will try again when you change something."
          : signedIn
            ? "Saved to your account."
            : "Saved in this browser. Sign in to keep it on every device.";

  return (
    <main className={`wrap ${styles.page}`}>
      <header className={styles.top}>
        <h1 className={styles.title}>all about {profile.name.trim() || "her"}</h1>
        <p className={`hand ${styles.titleNote}`}>what she loves, the days that matter, every bouquet she got</p>
      </header>

      <ComingUp />

      <div className={styles.grid}>
        <div className={styles.col}>
          <Profile profile={profile} statusText={statusText} />
        </div>
        <div className={styles.col}>
          <Dates profile={profile} onNote={setNote} />
        </div>
        <History saved={saved} onEdit={setEditing} />
      </div>

      {editingEntry && <GivenSheet entry={editingEntry} onClose={() => setEditing(null)} onNote={setNote} />}
      <StickyNote message={note} />
    </main>
  );
}

/* ---------- what she likes ---------- */

function Profile({ profile, statusText }: { profile: HerProfile; statusText: string }) {
  return (
    <section className={`paper ${styles.card} tilt-l`} aria-labelledby="likes-title">
      <span className="tape" />
      <h2 id="likes-title" className="torn blush">
        what she likes
      </h2>
      <label className={styles.field}>
        <span className="type">what you call her</span>
        <input
          className={styles.line}
          type="text"
          maxLength={40}
          placeholder="her name, or sayang"
          value={profile.name}
          onChange={(e) => updateProfile({ name: e.target.value })}
        />
      </label>

      <p className={`hand ${styles.legend}`}>tap once for a favourite ♥, again for &ldquo;not for her&rdquo; ✕, again to clear</p>

      <fieldset className={styles.field}>
        <legend className="type">flowers</legend>
        <div className={styles.picks}>
          {CATALOG.map((f) => {
            const st = stateOf(profile.flowers, profile.avoidFlowers, f.id);
            return (
              <button
                key={f.id}
                type="button"
                className={styles.pick}
                data-state={st}
                aria-label={`${f.name}${SAY[st]}`}
                onClick={() => {
                  const next = cycle(profile.flowers, profile.avoidFlowers, f.id);
                  updateProfile({ flowers: next.fav, avoidFlowers: next.avoid });
                  sound.pop();
                }}
              >
                <FlowerSticker spec={f} main={hexOf(f.defaults.main as ColourKey)} detail={hexOf(f.defaults.detail as ColourKey)} size={44} />
                <span>{f.name}</span>
                {st !== "none" && (
                  <span className={styles.badge} aria-hidden="true">
                    {BADGE[st]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.field}>
        <legend className="type">colours</legend>
        <div className={styles.swatches}>
          {COLOUR_KEYS.map((c) => {
            const st = stateOf(profile.colours, profile.avoidColours, c);
            return (
              <button
                key={c}
                type="button"
                className={styles.swatch}
                data-state={st}
                style={{ background: hexOf(c) }}
                aria-label={`${FLOWER_COLOURS[c].name}${SAY[st]}`}
                title={FLOWER_COLOURS[c].name}
                onClick={() => {
                  const next = cycle(profile.colours, profile.avoidColours, c);
                  updateProfile({ colours: next.fav, avoidColours: next.avoid });
                  sound.pop();
                }}
              >
                {st === "fav" && (
                  <span className={styles.badge} aria-hidden="true">
                    ♥
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className={styles.field}>
        <span className="type">her style, in a few words</span>
        <input
          className={styles.line}
          type="text"
          maxLength={120}
          placeholder="soft and simple? bold and bright?"
          value={profile.style}
          onChange={(e) => updateProfile({ style: e.target.value })}
        />
      </label>
      <label className={styles.field}>
        <span className="type">anything else to remember</span>
        <textarea
          className={styles.box}
          rows={3}
          maxLength={500}
          placeholder="allergic to lilies' pollen? loves a handwritten card?"
          value={profile.notes}
          onChange={(e) => updateProfile({ notes: e.target.value })}
        />
      </label>
      <p className={styles.saving} role="status">
        {statusText}
      </p>
    </section>
  );
}

/* ---------- dates that matter ---------- */

const QUICK = ["Her birthday", "Our anniversary", "Valentine's", "Raya"];

function Dates({ profile, onNote }: { profile: HerProfile; onNote: (m: string) => void }) {
  const day = useToday();
  const [label, setLabel] = useState("");
  const [date, setDate] = useState("");
  const [yearly, setYearly] = useState(true);

  const coming = day ? upcoming(profile.occasions, day, 400) : [];
  const shown = new Set(coming.map((u) => u.occasion.id));
  const passed = profile.occasions.filter((o) => !shown.has(o.id));

  const add = () => {
    const text = label.trim();
    if (!text || !date) return onNote("Give it a name and a date");
    const o: Occasion = { id: newOccasionId(), label: text, date, yearly };
    updateProfile((p) => ({ ...p, occasions: [...p.occasions, o] }));
    setLabel("");
    setDate("");
    setYearly(true);
    sound.chime();
    onNote("Added");
  };
  const remove = (id: string) => updateProfile((p) => ({ ...p, occasions: p.occasions.filter((o) => o.id !== id) }));

  return (
    <section className={`paper kraft ${styles.card} tilt-r`} aria-labelledby="dates-title">
      <span className="tape tr butter" />
      <h2 id="dates-title" className="torn">
        days that matter
      </h2>
      {profile.occasions.length === 0 && <p className={`hand ${styles.empty}`}>No dates yet. Add her birthday first?</p>}
      <ul className={styles.dates}>
        {coming.map((u) => {
          const years = yearsText(u);
          return (
            <li key={u.occasion.id} className={`${styles.date1} ${u.days <= 14 ? styles.soon : ""}`}>
              <span className={styles.days} aria-hidden="true">
                <span>
                  {u.days}
                  <small>{u.days === 1 ? "day" : "days"}</small>
                </span>
              </span>
              <div>
                <h3>{u.occasion.label}</h3>
                <p>
                  {dayText(u.date)}, {whenText(u.days)}
                  {years ? ` · ${years}` : ""}
                  {u.days > 0 && day && u.orderBy >= day ? ` · order by ${dayText(u.orderBy)}` : ""}
                </p>
              </div>
              <button type="button" className="tag small" onClick={() => remove(u.occasion.id)} aria-label={`Remove ${u.occasion.label}`}>
                ×
              </button>
            </li>
          );
        })}
        {passed.map((o) => (
          <li key={o.id} className={styles.date1}>
            <span className={styles.days} aria-hidden="true">
              ✓
            </span>
            <div>
              <h3>{o.label}</h3>
              <p>{day && nextOccurrence(o, day) === null ? `was ${dayText(o.date)}, ${-daysBetween(day, o.date)} days ago` : dayText(o.date)}</p>
            </div>
            <button type="button" className="tag small" onClick={() => remove(o.id)} aria-label={`Remove ${o.label}`}>
              ×
            </button>
          </li>
        ))}
      </ul>

      <div className={styles.addDate}>
        <div className={styles.chips}>
          {QUICK.map((q) => (
            <button key={q} type="button" className="tag small" aria-pressed={label === q} onClick={() => setLabel(q)}>
              {q}
            </button>
          ))}
        </div>
        <div className={styles.row}>
          <label className={styles.field}>
            <span className="type">what</span>
            <input className={styles.line} type="text" maxLength={40} placeholder="her birthday" value={label} onChange={(e) => setLabel(e.target.value)} />
          </label>
          <label className={styles.field}>
            <span className="type">date{yearly ? " (the first one, for counting years)" : ""}</span>
            <input className={styles.date} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <label className={styles.toggle}>
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
          <span>every year</span>
        </label>
        <button type="button" className="tag red" onClick={add}>
          Add date
        </button>
      </div>
    </section>
  );
}

/* ---------- every bouquet she got ---------- */

function History({ saved, onEdit }: { saved: readonly SavedBouquet[]; onEdit: (id: string) => void }) {
  const given = saved.filter((s) => s.given).sort((a, b) => b.given!.on.localeCompare(a.given!.on));
  const spent = given.reduce((n, s) => n + (s.given!.price ?? 0), 0);
  const rated = given.filter((s) => s.given!.reaction);
  const avg = rated.length ? rated.reduce((n, s) => n + s.given!.reaction!, 0) / rated.length : null;

  return (
    <section className={`${styles.history} ${styles.card}`} aria-labelledby="history-title">
      <h2 id="history-title" className="torn">
        every bouquet she got
      </h2>
      {given.length > 0 && (
        <p className={`type ${styles.stats}`}>
          {given.length} given
          {spent > 0 ? ` · RM${spent.toLocaleString("en-MY")} in flowers` : ""}
          {avg ? ` · ${avg.toFixed(1)} hearts on average` : ""}
        </p>
      )}
      {given.length === 0 ? (
        <p className={`hand ${styles.empty}`}>
          Nothing here yet. After you give her a bouquet, tap &ldquo;Given it&rdquo; on its polaroid in the studio.
        </p>
      ) : (
        <ul className={styles.timeline}>
          {given.map((s, i) => (
            <Entry key={s.id} entry={s} tilt={[-1.2, 0.8, -0.5, 1.1][i % 4]} onEdit={() => onEdit(s.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Entry({ entry, tilt, onEdit }: { entry: SavedBouquet; tilt: number; onEdit: () => void }) {
  const g = entry.given!;
  const photo = usePhotoUrl(g.photo);
  const router = useRouter();
  const open = () => {
    try {
      localStorage.setItem("happiest:draft", JSON.stringify({ bouquet: entry.bouquet, savedId: entry.id }));
    } catch {}
    router.push("/studio");
  };
  return (
    <li className={styles.entry} style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <div className={styles.entryHead}>
        <h3>{g.occasion || entry.bouquet.name || "Flowers"}</h3>
        <span className="type">{prettyDay(g.on)}</span>
      </div>
      <div className={styles.pair}>
        <figure className={styles.frame} style={{ margin: 0 }}>
          <BouquetSticker bouquet={entry.bouquet} size={130} />
          <figcaption className="type">design</figcaption>
        </figure>
        <figure className={styles.frame} style={{ margin: 0 }}>
          {photo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- a private photo by signed link */}
              <img src={photo} alt={`The real bouquet, ${prettyDay(g.on)}`} />
              <figcaption className="type">the real one</figcaption>
            </>
          ) : (
            <button type="button" className={`${styles.addPhoto}`} onClick={onEdit} style={{ border: 0, background: "none" }}>
              + photo
            </button>
          )}
        </figure>
      </div>
      <p className={styles.small}>{summarise(entry.bouquet)}</p>
      <div className={`type ${styles.meta}`}>
        {g.reaction && <span aria-label={`${g.reaction} out of 5 hearts`}>{"♥".repeat(g.reaction)}</span>}
        {g.price !== null && <span>RM{g.price}</span>}
        {g.florist && <span>{g.florist}</span>}
      </div>
      {g.note && <p className={styles.quote}>&ldquo;{g.note}&rdquo;</p>}
      <div className={styles.entryActions}>
        <button type="button" className="tag small kraft" onClick={onEdit}>
          Edit
        </button>
        <button type="button" className="tag small" onClick={open}>
          Open in studio
        </button>
      </div>
    </li>
  );
}
