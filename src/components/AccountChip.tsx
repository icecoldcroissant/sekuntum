"use client";

import { useState } from "react";
import { sendMagicLink, signOut, useSession } from "@/lib/session";
import styles from "./AccountChip.module.css";

export function AccountChip() {
  const { ready, session } = useSession();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  if (!ready) return null;

  if (session) {
    return (
      <div className={styles.chip}>
        <span className={`type ${styles.who}`} title={session.user.email ?? ""}>
          signed in as {session.user.email?.split("@")[0]}
        </span>
        <button type="button" className="tag small kraft" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter your email address");
    setError("");
    setState("sending");
    const problem = await sendMagicLink(email.trim());
    if (problem) {
      setError(problem);
      setState("idle");
    } else setState("sent");
  };

  return (
    <div className={styles.wrapper}>
      <button type="button" className="tag small red" aria-expanded={open} onClick={() => setOpen(!open)}>
        Sign in
      </button>
      {open && (
        <div className={`paper ${styles.card}`}>
          <span className="tape butter" />
          {state === "sent" ? (
            <p className="hand" style={{ fontSize: 24, lineHeight: 1.15 }}>
              Check your inbox for a sign-in link, then open it here.
            </p>
          ) : (
            <form onSubmit={submit} noValidate className={styles.form}>
              <label htmlFor="signin-email" className="type">
                your email
              </label>
              <input
                id="signin-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="you@example.com"
                aria-invalid={!!error}
                aria-describedby={error ? "signin-error" : undefined}
              />
              {error && (
                <p id="signin-error" className={styles.error}>
                  {error}
                </p>
              )}
              <button type="submit" className="tag red" disabled={state === "sending"}>
                {state === "sending" ? "Sending…" : "Email me a link"}
              </button>
              <p className={styles.note}>No password. Your saved bouquets follow you to every device.</p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
