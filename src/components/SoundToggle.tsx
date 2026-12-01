"use client";

import { setMuted, sound, useMuted } from "@/lib/sound";

export function SoundToggle() {
  const muted = useMuted();
  return (
    <button
      type="button"
      className="tag small"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted);
        if (muted) setTimeout(sound.pop, 30);
      }}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9v6h4l5 4V5L8 9H4z" />
        {muted ? <path d="M17 9l4 6M21 9l-4 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
      </svg>
      <span className="hide-sm">{muted ? "sound off" : "sound on"}</span>
    </button>
  );
}
