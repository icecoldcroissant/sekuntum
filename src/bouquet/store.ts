"use client";

import { useSyncExternalStore } from "react";
import { readBouquet, type Bouquet } from "./schema";

/*
 * Saved bouquets. For now they live in this browser; a Supabase store with
 * the same interface replaces this once the project is connected, so the
 * studio never needs to know which one it's talking to.
 */

export type SavedBouquet = {
  id: string;
  bouquet: Bouquet;
  createdAt: string;
  /** When it was given to her, if it has been. */
  givenOn: string | null;
};

export interface BouquetStore {
  list(): readonly SavedBouquet[];
  subscribe(onChange: () => void): () => void;
  save(entry: SavedBouquet): Promise<void>;
  remove(id: string): Promise<void>;
  setGiven(id: string, givenOn: string | null): Promise<void>;
}

const KEY = "happiest:saved-bouquets";
const EMPTY: readonly SavedBouquet[] = [];

function readAll(): SavedBouquet[] {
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

function createLocalStore(): BouquetStore {
  let cache: readonly SavedBouquet[] | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const write = (next: SavedBouquet[]) => {
    cache = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage full or blocked: keep the in-memory copy for this visit
    }
    emit();
  };
  const current = () => (cache ??= readAll());

  return {
    list: () => (typeof window === "undefined" ? EMPTY : current()),
    subscribe(onChange) {
      listeners.add(onChange);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          onChange();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(onChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    async save(entry) {
      const rest = current().filter((s) => s.id !== entry.id);
      write([entry, ...rest]);
    },
    async remove(id) {
      write(current().filter((s) => s.id !== id));
    },
    async setGiven(id, givenOn) {
      write(current().map((s) => (s.id === id ? { ...s, givenOn } : s)));
    },
  };
}

export const store: BouquetStore = createLocalStore();

export function useSavedBouquets(): readonly SavedBouquet[] {
  return useSyncExternalStore(store.subscribe, store.list, () => EMPTY);
}

export function newId(): string {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
