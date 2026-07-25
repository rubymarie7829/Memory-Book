/**
 * Centralized, validated environment access.
 *
 * Client-safe values (NEXT_PUBLIC_*) are read eagerly. Server-only secrets are
 * read lazily through functions so importing this module in a client bundle
 * never touches them (and a misconfigured deploy fails loudly, not silently).
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** Safe to use in the browser. */
export const publicEnv = {
  supabaseUrl: required(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ),
  supabaseAnonKey: required(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ),
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

/** Server-only. Throws if called from a client bundle-reachable path. */
export function serverEnv() {
  return {
    supabaseServiceRoleKey: required(
      "SUPABASE_SERVICE_ROLE_KEY",
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    accessSessionSecret: required(
      "ACCESS_SESSION_SECRET",
      process.env.ACCESS_SESSION_SECRET,
    ),
  };
}
