import "server-only";

import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/db/database.types";

/**
 * Anon-key, cookie-aware Supabase client for Server Components / Actions.
 *
 * In the MVP this reads nothing meaningful because RLS is default-deny for the
 * anon role (data access uses the admin client after code validation). It is
 * scaffolded here so that introducing Supabase Auth later is a drop-in: the
 * moment real users + RLS policies exist, this client starts returning
 * per-user data with no call-site changes.
 */
export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.supabaseUrl,
    publicEnv.supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options: CookieOptions }[],
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component render pass where cookies are
            // read-only. Safe to ignore — middleware refreshes the session.
          }
        },
      },
    },
  );
}
