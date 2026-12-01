"use client";

import { useSyncExternalStore } from "react";

/*
 * Tiny sounds, made on the fly with the Web Audio API: no audio files.
 * A soft pop for picking things up, paper rustle for wrapping, a scissor
 * snip, and a little chime for saving. Off switch remembered per browser.
 */

const KEY = "happiest:sound";
let ctx: AudioContext | null = null;
let muted = false;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    muted = localStorage.getItem(KEY) === "off";
  } catch {}
}

function audio(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function envelope(c: AudioContext, peak: number, attack: number, release: number) {
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  g.connect(c.destination);
  return g;
}

function tone(type: OscillatorType, from: number, to: number, length: number, peak = 0.12, delay = 0) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  o.type = type;
  const t = c.currentTime + delay;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + length + 0.02);
}

function noise(length: number, freq: number, peak: number) {
  const c = audio();
  if (!c) return;
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * length), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 0.7;
  src.connect(filter).connect(envelope(c, peak, 0.02, length));
  src.start();
}

export const sound = {
  pop: () => tone("sine", 520, 880, 0.09, 0.14),
  drop: () => tone("sine", 700, 330, 0.12, 0.12),
  rustle: () => noise(0.22, 2600, 0.18),
  snip: () => {
    tone("square", 2400, 1800, 0.018, 0.04);
    tone("square", 2600, 2000, 0.018, 0.04, 0.07);
  },
  chime: () => {
    tone("triangle", 1047, 1047, 0.25, 0.08);
    tone("triangle", 1319, 1319, 0.25, 0.08, 0.08);
    tone("triangle", 1568, 1568, 0.35, 0.08, 0.16);
  },
};

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(KEY, next ? "off" : "on");
  } catch {}
  listeners.forEach((l) => l());
}

export function useMuted(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => muted,
    () => false,
  );
}
