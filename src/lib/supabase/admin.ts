import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { publicEnv, serverEnv } from "@/lib/env";
import type { Database } from "@/lib/db/database.types";

/**
 * Service-role Supabase client. **Server-only** — it bypasses RLS.
 *
 * This is the MVP workhorse: because participants authenticate with access
 * codes (not Supabase Auth), the server validates the code/session in
 * application code and then performs the query with this privileged client.
 *
 * NEVER import this from a Client Component. The `server-only` guard turns any
 * such import into a build error.
 */
let cached: SupabaseClient<Database> | null = null;

export function createAdminClient(): SupabaseClient<Database> {
  if (cached) return cached;
  const { supabaseServiceRoleKey } = serverEnv();
  cached = createClient<Database>(publicEnv.supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return cached;
}
