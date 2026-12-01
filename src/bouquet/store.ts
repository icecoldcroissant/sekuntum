"use client";

import { useSyncExternalStore } from "react";
import type { Json } from "@/lib/database.types";
import { getSession, subscribeSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { readBouquet, type Bouquet } from "./schema";

/*
 * Saved bouquets.
 *
 * Signed out, they live in this browser. Signed in, they live in Supabase,
 * private to your account (row-level security), and follow you to every
 * device. The studio only ever talks to `store`, which switches between the
 * two as you sign in and out.
 */

export type SavedBouquet = {
  id: string;
  bouquet: Bouquet;
  createdAt: string;
  /** When it was given to her, if it has been. */
  givenOn: string | null;
};

export type StoreMode = "browser" | "account";

export interface BouquetStore {
  list(): readonly SavedBouquet[];
  subscribe(onChange: () => void): () => void;
  /** Saves and returns the entry's id (the account store assigns new ones). */
  save(entry: SavedBouquet): Promise<string>;
  remove(id: string): Promise<void>;
  setGiven(id: string, givenOn: string | null): Promise<void>;
}

const EMPTY: readonly SavedBouquet[] = [];
const KEY = "happiest:saved-bouquets";

function emitter() {
  const listeners = new Set<() => void>();
  return {
    add(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    emit() {
      listeners.forEach((l) => l());
    },
  };
}

/* ---------- this browser ---------- */

function readLocal(): SavedBouquet[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((e) => {
      const bouquet = readBouquet(e?.bouquet);
      if (!bouquet || typeof e.id !== "string") return [];
      return [
        {
          id: e.id,
          bouquet,
          createdAt: typeof e.createdAt === "string" ? e.createdAt : new Date(0).toISOString(),
          givenOn: typeof e.givenOn === "string" ? e.givenOn : null,
        },
      ];
    });
  } catch {
    return [];
  }
}

function createLocalStore(): BouquetStore & { clear(): void } {
  let cache: readonly SavedBouquet[] | null = null;
  const events = emitter();
  const current = () => (cache ??= readLocal());
  const write = (next: SavedBouquet[]) => {
    cache = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage full or blocked: keep the in-memory copy for this visit
    }
    events.emit();
  };
  let listening = false;

  return {
    list: () => (typeof window === "undefined" ? EMPTY : current()),
    subscribe(onChange) {
      if (!listening && typeof window !== "undefined") {
        listening = true;
        window.addEventListener("storage", (e) => {
          if (e.key === KEY) {
            cache = null;
            events.emit();
          }
        });
      }
      return events.add(onChange);
    },
    async save(entry) {
      write([entry, ...current().filter((s) => s.id !== entry.id)]);
      return entry.id;
    },
    async remove(id) {
      write(current().filter((s) => s.id !== id));
    },
    async setGiven(id, givenOn) {
      write(current().map((s) => (s.id === id ? { ...s, givenOn } : s)));
    },
    clear() {
      write([]);
    },
  };
}

/* ---------- your account (Supabase) ---------- */

const asJson = (b: Bouquet) => b as unknown as NonNullable<Json>;
const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

function createAccountStore(): BouquetStore & { load(): Promise<void>; reset(): void; loading(): boolean } {
  let rows: readonly SavedBouquet[] = EMPTY;
  let pending = false;
  const events = emitter();
  const set = (next: readonly SavedBouquet[]) => {
    rows = next;
    events.emit();
  };
  const fail = (error: { message: string } | null) => {
    if (error) throw new Error(error.message);
  };

  return {
    list: () => rows,
    subscribe: (onChange) => events.add(onChange),
    loading: () => pending,
    reset() {
      set(EMPTY);
    },
    async load() {
      pending = true;
      events.emit();
      const { data, error } = await supabase()
        .from("bouquets")
        .select("id, bouquet, created_at, given_on")
        .order("created_at", { ascending: false });
      pending = false;
      if (error) {
        events.emit();
        throw new Error(error.message);
      }
      set(
        (data ?? []).flatMap((r) => {
          const bouquet = readBouquet(r.bouquet);
          return bouquet ? [{ id: r.id, bouquet, createdAt: r.created_at, givenOn: r.given_on }] : [];
        }),
      );
    },
    async save(entry) {
      const db = supabase().from("bouquets");
      if (isUuid(entry.id) && rows.some((r) => r.id === entry.id)) {
        const { error } = await db.update({ bouquet: asJson(entry.bouquet), given_on: entry.givenOn }).eq("id", entry.id);
        fail(error);
        set(rows.map((r) => (r.id === entry.id ? entry : r)));
        return entry.id;
      }
      const { data, error } = await db
        .insert({ bouquet: asJson(entry.bouquet), given_on: entry.givenOn, created_at: entry.createdAt })
        .select("id, created_at")
        .single();
      fail(error);
      const saved = { ...entry, id: data!.id, createdAt: data!.created_at };
      set([saved, ...rows]);
      return saved.id;
    },
    async remove(id) {
      const { error } = await supabase().from("bouquets").delete().eq("id", id);
      fail(error);
      set(rows.filter((r) => r.id !== id));
    },
    async setGiven(id, givenOn) {
      const { error } = await supabase().from("bouquets").update({ given_on: givenOn }).eq("id", id);
      fail(error);
      set(rows.map((r) => (r.id === id ? { ...r, givenOn } : r)));
    },
  };
}

/* ---------- the one the app uses ---------- */

export const localStore = createLocalStore();
const accountStore = createAccountStore();

let mode: StoreMode = "browser";
let loadError: string | null = null;
let lastUser: string | null = null;
const modeEvents = emitter();

function sync() {
  const { session } = getSession();
  const user = session?.user.id ?? null;
  if (user === lastUser) return;
  lastUser = user;
  if (user) {
    mode = "account";
    loadError = null;
    accountStore.load().catch((e: Error) => {
      loadError = e.message;
      modeEvents.emit();
    });
  } else {
    mode = "browser";
    accountStore.reset();
  }
  modeEvents.emit();
}

let wired = false;
function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  subscribeSession(sync);
  sync();
}

const active = (): BouquetStore => (mode === "account" ? accountStore : localStore);

export const store: BouquetStore = {
  list: () => active().list(),
  subscribe(onChange) {
    wire();
    const a = modeEvents.add(onChange);
    const b = localStore.subscribe(onChange);
    const c = accountStore.subscribe(onChange);
    return () => {
      a();
      b();
      c();
    };
  },
  save: (entry) => active().save(entry),
  remove: (id) => active().remove(id),
  setGiven: (id, givenOn) => active().setGiven(id, givenOn),
};

export function useSavedBouquets(): readonly SavedBouquet[] {
  return useSyncExternalStore(store.subscribe, store.list, () => EMPTY);
}

type Status = { mode: StoreMode; loading: boolean; error: string | null; inBrowser: number };
let status: Status = { mode: "browser", loading: false, error: null, inBrowser: 0 };
function readStatus(): Status {
  const next = { mode, loading: accountStore.loading(), error: loadError, inBrowser: localStore.list().length };
  if (
    next.mode !== status.mode ||
    next.loading !== status.loading ||
    next.error !== status.error ||
    next.inBrowser !== status.inBrowser
  ) {
    status = next;
  }
  return status;
}

/** Where saves go right now, and how many bouquets are still only in this browser. */
export function useStoreStatus(): Status {
  return useSyncExternalStore(store.subscribe, readStatus, () => status);
}

/** Copy every bouquet saved in this browser into your account, then clear them here. */
export async function moveBrowserBouquetsToAccount(): Promise<number> {
  if (mode !== "account") throw new Error("Sign in first");
  const local = [...localStore.list()].reverse(); // oldest first, so the newest ends on top
  for (const entry of local) await accountStore.save({ ...entry, id: "new" });
  localStore.clear();
  return local.length;
}

export function newId(): string {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
