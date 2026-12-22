"use client";

import { useEffect, useState } from "react";
import { getSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/*
 * Photos of the bouquets she actually got.
 *
 * Signed in, they go to the private `given-photos` bucket, in a folder named
 * after your user id, so only you can read them (signed links, an hour long).
 * Signed out, they're kept in this browser's IndexedDB as "local:<id>".
 * Either way they're shrunk to a sensible size first.
 */

const BUCKET = "given-photos";
const MAX_SIDE = 1400;
const LOCAL = "local:";

/** Shrinks a picture from the camera to a JPEG no wider or taller than 1400px. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read that picture"))), "image/jpeg", 0.84),
  );
}

/* ---------- this browser (IndexedDB) ---------- */

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("happiest-photos", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("photos");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = run(d.transaction("photos", mode).objectStore("photos"));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export const isLocalPhoto = (ref: string) => ref.startsWith(LOCAL);

export async function readLocalPhoto(ref: string): Promise<Blob | null> {
  return (await idb<Blob | undefined>("readonly", (s) => s.get(ref))) ?? null;
}

/* ---------- saving, showing, removing ---------- */

/** Stores a photo for a bouquet and returns where it went. */
export async function savePhoto(bouquetId: string, photo: Blob): Promise<string> {
  const user = getSession().session?.user.id;
  const stamp = Date.now().toString(36);
  if (!user) {
    const ref = `${LOCAL}${bouquetId}-${stamp}`;
    await idb("readwrite", (s) => s.put(photo, ref));
    return ref;
  }
  const path = `${user}/${bouquetId}-${stamp}.jpg`;
  const { error } = await supabase().storage.from(BUCKET).upload(path, photo, { contentType: "image/jpeg", upsert: true });
  if (error) throw new Error(error.message);
  return path;
}

export async function removePhoto(ref: string | null): Promise<void> {
  if (!ref) return;
  urls.delete(ref);
  if (isLocalPhoto(ref)) {
    await idb("readwrite", (s) => s.delete(ref));
    return;
  }
  await supabase().storage.from(BUCKET).remove([ref]);
}

/** Moves a photo kept in this browser into your account, once you've signed in. */
export async function uploadLocalPhoto(ref: string, bouquetId: string): Promise<string | null> {
  const blob = await readLocalPhoto(ref);
  if (!blob) return null;
  const path = await savePhoto(bouquetId, blob);
  await idb("readwrite", (s) => s.delete(ref));
  return path;
}

const urls = new Map<string, Promise<string | null>>();

/** A URL you can put in an <img>. Cached for the visit. */
export function photoUrl(ref: string): Promise<string | null> {
  let hit = urls.get(ref);
  if (!hit) {
    hit = isLocalPhoto(ref)
      ? readLocalPhoto(ref).then((b) => (b ? URL.createObjectURL(b) : null))
      : supabase()
          .storage.from(BUCKET)
          .createSignedUrl(ref, 60 * 60)
          .then(({ data }) => data?.signedUrl ?? null);
    urls.set(ref, hit);
    // signed links run out, so fetch a fresh one next time after 50 minutes
    if (!isLocalPhoto(ref)) setTimeout(() => urls.delete(ref), 50 * 60 * 1000);
  }
  return hit;
}

export function usePhotoUrl(ref: string | null): string | null {
  const [url, setUrl] = useState<{ ref: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!ref) return;
    let live = true;
    photoUrl(ref).then(
      (u) => live && setUrl({ ref, url: u }),
      () => live && setUrl({ ref, url: null }),
    );
    return () => {
      live = false;
    };
  }, [ref]);
  return ref && url?.ref === ref ? url.url : null;
}
