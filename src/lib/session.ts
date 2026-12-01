"use client";

import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

/*
 * Who is signed in. One shared listener on Supabase auth, exposed to React
 * through useSyncExternalStore so every component sees the same answer.
 */

export type SessionState = { ready: boolean; session: Session | null };

let state: SessionState = { ready: false, session: null };
const listeners = new Set<() => void>();
let started = false;

function set(next: SessionState) {
  state = next;
  listeners.forEach((l) => l());
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const auth = supabase().auth;
  auth.getSession().then(
    ({ data }) => set({ ready: true, session: data.session }),
    () => set({ ready: true, session: null }),
  );
  auth.onAuthStateChange((_event, session) => set({ ready: true, session }));
}

export function subscribeSession(onChange: () => void) {
  start();
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function getSession(): SessionState {
  return state;
}

const SERVER: SessionState = { ready: false, session: null };

export function useSession(): SessionState {
  return useSyncExternalStore(subscribeSession, getSession, () => SERVER);
}

export async function sendMagicLink(email: string): Promise<string | null> {
  const { error } = await supabase().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
  });
  return error ? error.message : null;
}

export async function signOut(): Promise<void> {
  await supabase().auth.signOut();
}
