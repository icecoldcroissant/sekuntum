"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { COLOUR_KEYS, type ColourKey } from "@/flowers/palette";
import type { Json } from "@/lib/database.types";
import { getSession, subscribeSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/*
 * Her profile: what she likes, what to steer clear of, and the dates that
 * matter. Signed out it lives in this browser; signed in, in your account
 * (one private row in her_profiles). Changes save on their own a moment
 * after you stop typing.
 */

const colour = z.enum(COLOUR_KEYS as [ColourKey, ...ColourKey[]]);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const Occasion = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1).max(40),
  date: z.string().regex(DAY),
  yearly: z.boolean().default(true),
});

export const HerProfile = z.object({
  name: z.string().max(40).default(""),
  /** Favourite colours. Surprise me's "Her colours" uses these when set. */
  colours: z.array(colour).max(15).default([]),
  /** Favourite flowers, by catalogue id. */
  flowers: z.array(z.string().max(40)).max(20).default([]),
  avoidFlowers: z.array(z.string().max(40)).max(20).default([]),
  avoidColours: z.array(colour).max(15).default([]),
  /** Her style in a few words: "cute and minimalist". */
  style: z.string().max(120).default(""),
  notes: z.string().max(500).default(""),
  occasions: z.array(Occasion).max(24).default([]),
});
export type HerProfile = z.infer<typeof HerProfile>;

export const EMPTY_PROFILE: HerProfile = HerProfile.parse({});

/** Reads a stored profile, keeping whatever is still valid. */
export function readProfile(raw: unknown): HerProfile {
  const whole = HerProfile.safeParse(raw ?? {});
  if (whole.success) return whole.data;
  // something in it is off: keep the fields that still read
  const out: Record<string, unknown> = {};
  if (raw && typeof raw === "object") {
    for (const [k, field] of Object.entries(HerProfile.shape)) {
      const v = (field as z.ZodType).safeParse((raw as Record<string, unknown>)[k]);
      if (v.success) out[k] = v.data;
    }
  }
  return HerProfile.parse(out);
}

export const isEmptyProfile = (p: HerProfile) => JSON.stringify(p) === JSON.stringify(EMPTY_PROFILE);

/* ---------- the store ---------- */

const KEY = "happiest:her";
type Status = "idle" | "loading" | "saving" | "saved" | "error";

let profile: HerProfile = EMPTY_PROFILE;
let status: Status = "idle";
let user: string | null | undefined;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readLocal(): HerProfile {
  try {
    return readProfile(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return EMPTY_PROFILE;
  }
}

function writeLocal(p: HerProfile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // storage blocked: keep it for this visit
  }
}

async function loadAccount(id: string) {
  status = "loading";
  emit();
  const { data, error } = await supabase().from("her_profiles").select("profile").eq("user_id", id).maybeSingle();
  if (user !== id) return;
  if (error) {
    status = "error";
    return emit();
  }
  const fromAccount = data ? readProfile(data.profile) : EMPTY_PROFILE;
  const fromBrowser = readLocal();
  // first sign-in after filling it in here: bring it along
  if (!data && !isEmptyProfile(fromBrowser)) {
    profile = fromBrowser;
    status = "saving";
    emit();
    await push(id, fromBrowser);
    return;
  }
  profile = fromAccount;
  status = "idle";
  emit();
}

async function push(id: string, p: HerProfile) {
  const { error } = await supabase()
    .from("her_profiles")
    .upsert({ user_id: id, profile: p as unknown as NonNullable<Json> });
  if (user !== id) return;
  status = error ? "error" : "saved";
  emit();
}

function sync() {
  const next = getSession().session?.user.id ?? null;
  if (next === user) return;
  user = next;
  if (timer) clearTimeout(timer);
  if (next) void loadAccount(next);
  else {
    profile = readLocal();
    status = "idle";
    emit();
  }
}

let wired = false;
function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  subscribeSession(sync);
  sync();
}

function subscribe(l: () => void) {
  wire();
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Change her profile. Saves to this browser at once, to your account half a second later. */
export function updateProfile(change: Partial<HerProfile> | ((p: HerProfile) => HerProfile)) {
  wire();
  profile = readProfile(typeof change === "function" ? change(profile) : { ...profile, ...change });
  if (!user) {
    writeLocal(profile);
    status = "saved";
    emit();
    return;
  }
  status = "saving";
  emit();
  if (timer) clearTimeout(timer);
  const id = user;
  const snapshot = profile;
  timer = setTimeout(() => void push(id, snapshot), 500);
}

export function useHerProfile(): HerProfile {
  return useSyncExternalStore(subscribe, () => profile, () => EMPTY_PROFILE);
}

export function useProfileStatus(): Status {
  return useSyncExternalStore(subscribe, () => status, () => "idle" as Status);
}

export function newOccasionId(): string {
  return `o${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
