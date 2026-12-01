"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/*
 * The project URL and publishable key are meant to be public: they ship to
 * every browser, and row-level security in the database decides what each
 * signed-in person can read or change. Environment variables override them.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://gmzyeqfpwdpsgpzxkxwe.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_za8hQkHXQOesJc5xsfZ4wQ_Ikx9BdVj";

let client: SupabaseClient<Database> | null = null;

export function supabase(): SupabaseClient<Database> {
  client ??= createClient<Database>(URL, KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // Implicit flow: a magic link opened in another browser or the mail app still signs in.
      flowType: "implicit",
    },
  });
  return client;
}
