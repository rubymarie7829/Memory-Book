"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { redeemCodeSchema } from "@/lib/validation/access";
import { hashAccessCode, hashesEqual } from "@/lib/auth/access-codes";
import { grantAccess } from "@/lib/auth/session";
import type { AccessRole } from "@/lib/db/database.types";

export type RedeemResult =
  | { ok: true; role: AccessRole }
  | { ok: false; error: string };

/**
 * Validate an access code for a specific book and, on success, grant the
 * matching role into the session cookie.
 *
 * Security notes:
 *   - Lookup is scoped to (book_id, code_hash), so brute force can only target
 *     one book at a time.
 *   - The hash is a keyed HMAC; we still compare in constant time.
 *   - Callers should rate-limit by IP/book (left as a deployment concern —
 *     e.g. Vercel middleware or an edge KV counter — but the single-book scope
 *     already bounds the blast radius).
 */
export async function redeemCode(
  _prev: RedeemResult | null,
  formData: FormData,
): Promise<RedeemResult> {
  const parsed = redeemCodeSchema.safeParse({
    bookId: formData.get("bookId"),
    code: formData.get("code"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid code." };
  }

  const { bookId, code } = parsed.data;
  const candidate = hashAccessCode(code);

  const db = createAdminClient();
  const { data, error } = await db
    .from("access_codes")
    .select("role, code_hash")
    .eq("book_id", bookId)
    .is("revoked_at", null);

  if (error || !data || data.length === 0) {
    return { ok: false, error: "That code doesn't match this MemoryBook." };
  }

  const match = data.find((row) => hashesEqual(row.code_hash, candidate));
  if (!match) {
    return { ok: false, error: "That code doesn't match this MemoryBook." };
  }

  await grantAccess(bookId, match.role);
  return { ok: true, role: match.role };
}
