"use client";

import { useEffect, useRef, useState } from "react";
import { briefText } from "@/bouquet/brief";
import type { Bouquet } from "@/bouquet/schema";
import { createShareLink, type ShareLink } from "@/bouquet/share";
import { sound } from "@/lib/sound";
import { drawBriefCard, type Badge } from "@/share/card";
import { jpegToPdf } from "@/share/pdf";
import styles from "./Brief.module.css";

type Shot = { image: HTMLCanvasElement; badges: Badge[] } | null;
type Ready = { card: HTMLCanvasElement; file: File; url: string; link: ShareLink | null; text: string };

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "bouquet";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the image"))), type, quality));

/**
 * Everything for the florist in one place: the picture card, a link that
 * opens the bouquet in 3D, a PDF, and the message text. All of it is
 * prepared as soon as the sheet opens, so the share button can open the
 * phone's share sheet straight away (browsers only allow that right after a tap).
 */
export function SendSheet({
  bouquet,
  takePhoto,
  onClose,
  onNote,
}: {
  bouquet: Bouquet;
  takePhoto: () => Promise<Shot>;
  onClose: () => void;
  onNote: (message: string) => void;
}) {
  const [ready, setReady] = useState<Ready | null>(null);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const name = slug(bouquet.name || "bouquet");

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    (async () => {
      try {
        const [shot, link] = await Promise.all([takePhoto(), createShareLink(bouquet).catch(() => null)]);
        const card = await drawBriefCard(bouquet, shot?.image ?? null, shot?.badges ?? [], link?.url ?? null);
        const blob = await toBlob(card, "image/png");
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setReady({
          card,
          file: new File([blob], `${name}-flower-order.png`, { type: "image/png" }),
          url: objectUrl,
          link,
          text: briefText(bouquet, link?.url),
        });
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // prepared once per opening; the bouquet can't change while the sheet is up
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    closeRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const copy = (text: string, done: string) =>
    navigator.clipboard?.writeText(text).then(
      () => {
        sound.pop();
        onNote(done);
      },
      () => onNote("Copying is blocked here. Long-press to copy instead."),
    );

  const shareWhatsApp = () => {
    if (!ready) return;
    const data = { files: [ready.file], text: ready.text, title: bouquet.name || "Flower order" };
    if (navigator.canShare?.(data)) {
      // the phone's share sheet: pick WhatsApp and the florist's chat
      navigator.share(data).then(
        () => sound.chime(),
        (e: Error) => e.name !== "AbortError" && onNote("Couldn't open sharing. Save the image and send it yourself."),
      );
      return;
    }
    // computers: save the picture, then open WhatsApp with the message ready
    download(ready.file, ready.file.name);
    window.open(`https://wa.me/?text=${encodeURIComponent(ready.text)}`, "_blank", "noopener");
    onNote("Picture saved. Attach it in the WhatsApp chat.");
  };

  const savePdf = async () => {
    if (!ready) return;
    const jpeg = new Uint8Array(await (await toBlob(ready.card, "image/jpeg", 0.92)).arrayBuffer());
    const pdf = new Blob([jpegToPdf(jpeg, ready.card.width, ready.card.height) as BlobPart], { type: "application/pdf" });
    const file = new File([pdf], `${name}-flower-order.pdf`, { type: "application/pdf" });
    if (navigator.canShare?.({ files: [file] }) && window.matchMedia("(pointer: coarse)").matches) {
      navigator.share({ files: [file], title: "Flower order" }).catch(() => download(pdf, file.name));
    } else download(pdf, file.name);
    onNote("PDF ready");
  };

  return (
    <div className={styles.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`paper ${styles.sheet}`} role="dialog" aria-modal="true" aria-labelledby="send-title">
        <div className={styles.side}>
          <div className={styles.sheetHead}>
            <h2 id="send-title">send to the florist</h2>
            <button ref={closeRef} type="button" className={styles.close} aria-label="Close" onClick={onClose}>
              ×
            </button>
          </div>
          <p className={styles.hint}>
            One picture with the bouquet and the full list, plus a link where the florist can turn it round in 3D.
          </p>
          <div className={styles.actions}>
            <button type="button" className={`tag ${styles.whatsapp}`} disabled={!ready} onClick={shareWhatsApp}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
                <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.4-3c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.1.7a2.7 2.7 0 001.8-1.3 2.2 2.2 0 00.2-1.3c-.1-.1-.3-.2-.5-.3z" />
              </svg>
              Share to WhatsApp
            </button>
            <button type="button" className="tag" disabled={!ready?.link} onClick={() => ready?.link && copy(ready.link.url, "Link copied")}>
              Copy the 3D link
            </button>
            <button type="button" className="tag kraft" disabled={!ready} onClick={savePdf}>
              Save as PDF
            </button>
            <button type="button" className="tag" disabled={!ready} onClick={() => ready && copy(ready.text, "Message copied")}>
              Copy the message
            </button>
            <button type="button" className="tag" disabled={!ready} onClick={() => ready && download(ready.file, ready.file.name)}>
              Save the picture
            </button>
          </div>
          {ready?.link && (
            <>
              <p className={`type ${styles.linkBox}`}>{ready.link.url}</p>
              {!ready.link.short && (
                <p className={styles.small}>This link carries the whole bouquet, so it&apos;s long. Sign in at the top for a short one.</p>
              )}
            </>
          )}
        </div>
        <div className={styles.preview}>
          {ready ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ready.url} alt={`The flower order card for ${bouquet.name || "this bouquet"}`} />
          ) : (
            <p className={`hand ${styles.preparing}`}>{error ? `Couldn't make the card: ${error}` : "Tobi is writing it all down…"}</p>
          )}
        </div>
      </div>
    </div>
  );
}
