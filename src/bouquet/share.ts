"use client";

import type { Json } from "@/lib/database.types";
import { getSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { packBouquet, unpackBouquet } from "./pack";
import { readBouquet, type Bouquet } from "./schema";

/*
 * Links for the florist.
 *
 * Signed in: the bouquet is copied to Supabase and the link is short,
 * /b/<id>. Signed out: the whole bouquet rides in the link itself,
 * /b/x#<data>, so it still works without an account.
 */

export type ShareLink = { url: string; short: boolean };

const cache = new Map<string, ShareLink>();

export async function createShareLink(b: Bouquet): Promise<ShareLink> {
  const origin = window.location.origin;
  const signedIn = !!getSession().session;
  const key = `${signedIn}:${JSON.stringify(b)}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let link: ShareLink | null = null;
  if (signedIn) {
    const { data, error } = await supabase()
      .from("shared_bouquets")
      .insert({ bouquet: b as unknown as NonNullable<Json> })
      .select("id")
      .single();
    if (!error && data) link = { url: `${origin}/b/${data.id}`, short: true };
  }
  // no account, or the database is unreachable: carry the bouquet in the link
  link ??= { url: `${origin}/b/x#${await packBouquet(b)}`, short: false };
  cache.set(key, link);
  return link;
}

export async function loadSharedBouquet(id: string, hash: string): Promise<Bouquet | null> {
  if (id === "x") return unpackBouquet(hash.replace(/^#/, ""));
  if (!/^[0-9a-f]{12}$/.test(id)) return null;
  const { data, error } = await supabase().rpc("get_shared_bouquet", { share_id: id });
  if (error) throw new Error(error.message);
  return readBouquet(data);
}
