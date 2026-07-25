"use client";

import { createBrowserClient } from "@supabase/ssr";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/db/database.types";

/**
 * Browser Supabase client. Scaffolded for future use (Realtime subscriptions,
 * Supabase Auth login flows). In the MVP the browser never queries data
 * directly — RLS is default-deny for anon — so components should call Server
 * Actions / Route Handlers instead.
 */
export function createBrowserSupabase() {
  return createBrowserClient<Database>(
    publicEnv.supabaseUrl,
    publicEnv.supabaseAnonKey,
  );
}
