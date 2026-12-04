"use client";

import { useSyncExternalStore } from "react";

/*
 * Small settings remembered per browser: how flowers look (fresh or pipe
 * cleaner) and how sharp the 3D is drawn. Shared by every page through
 * useSyncExternalStore, so changing one updates them all.
 */

function pref<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  let value: T = fallback;
  let loaded = false;
  const listeners = new Set<() => void>();
  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const saved = localStorage.getItem(key) as T | null;
      if (saved && allowed.includes(saved)) value = saved;
    } catch {}
  };
  return {
    get: () => {
      load();
      return value;
    },
    set(next: T) {
      value = next;
      try {
        localStorage.setItem(key, next);
      } catch {}
      listeners.forEach((l) => l());
    },
    use(): T {
      return useSyncExternalStore(
        (l) => {
          listeners.add(l);
          return () => listeners.delete(l);
        },
        () => {
          load();
          return value;
        },
        () => fallback,
      );
    },
  };
}

export type Look = "fresh" | "pipe";
export const LOOKS: { id: Look; label: string; short: string }[] = [
  { id: "fresh", label: "Fresh", short: "Fresh" },
  { id: "pipe", label: "Pipe cleaner", short: "Pipe" },
];
export const look = pref<Look>("happiest:look", ["fresh", "pipe"], "fresh");

export type Quality = "auto" | "smooth" | "sharp" | "best";
export const QUALITIES: { id: Quality; label: string; note: string; maxDpr: number; antialias: boolean }[] = [
  { id: "auto", label: "Auto", note: "adjusts to your device", maxDpr: 2, antialias: true },
  { id: "smooth", label: "Smooth", note: "fastest, saves battery", maxDpr: 1, antialias: false },
  { id: "sharp", label: "Sharp", note: "crisp on most phones", maxDpr: 2, antialias: true },
  { id: "best", label: "Best", note: "full screen resolution", maxDpr: 3, antialias: true },
];
export const quality = pref<Quality>("happiest:quality", ["auto", "smooth", "sharp", "best"], "auto");
