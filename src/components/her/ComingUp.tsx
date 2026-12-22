"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { today } from "@/bouquet/given";
import { dayText, upcoming, whenText, yearsText } from "@/her/occasions";
import { useHerProfile } from "@/her/profile";
import styles from "./Her.module.css";

const noop = () => () => {};

/** Today's date on this device; null while the page is still being drawn on the server. */
export function useToday(): string | null {
  return useSyncExternalStore(noop, () => today(), () => null);
}

/** A note about the next date that matters, if one is within three weeks. */
export function ComingUp({ className = "", link = true }: { className?: string; link?: boolean }) {
  const profile = useHerProfile();
  const day = useToday();
  if (!day) return null;
  const next = upcoming(profile.occasions, day, 21)[0];
  if (!next) return null;
  const who = profile.name.trim();
  const label = who ? next.occasion.label.replace(/\bher\b/i, `${who}'s`) : next.occasion.label;
  const years = yearsText(next);
  const late = next.orderBy < day;
  return (
    <aside className={`${styles.nudge} ${className}`} aria-label="Coming up">
      <span className="tape butter" />
      <p>
        <b>{label}</b> is {whenText(next.days)}, {dayText(next.date)}
        {years ? ` (${years})` : ""}.{" "}
        {next.days === 0
          ? "Today's the day."
          : late
            ? "That's close: call the florist today."
            : `Order by ${dayText(next.orderBy)}.`}
      </p>
      {link && (
        <Link href="/studio" className="tag red small">
          Design it
        </Link>
      )}
    </aside>
  );
}
