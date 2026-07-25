"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createBookSchema } from "@/lib/validation/book";
import {
  issueCodePair,
  hashAccessCode,
  codeHint,
} from "@/lib/auth/access-codes";
import { grantAccess } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env";

export type CreateBookResult =
  | {
      ok: true;
      bookId: string;
      editCode: string;
      viewCode: string;
      shareUrl: string;
    }
  | { ok: false; error: string };

/**
 * Create a new MemoryBook. In one transaction-like flow we:
 *   1. create the owning family (workspace),
 *   2. create the book,
 *   3. issue an edit + view code (store only their hashes),
 *   4. grant the creator editor access via the session cookie.
 *
 * The plaintext codes are returned ONCE so the UI can show them for the owner
 * to save; they are never stored or retrievable again.
 */
export async function createBook(
  _prev: CreateBookResult | null,
  formData: FormData,
): Promise<CreateBookResult> {
  const parsed = createBookSchema.safeParse({
    fullName: formData.get("fullName"),
    ownerEmail: formData.get("ownerEmail"),
    birthDate: formData.get("birthDate") ?? "",
    deathDate: formData.get("deathDate") ?? "",
    shortBio: formData.get("shortBio") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const input = parsed.data;
  const db = createAdminClient();

  // 1. family (workspace)
  const { data: family, error: familyErr } = await db
    .from("families")
    .insert({ name: `${input.fullName}'s family`, owner_email: input.ownerEmail })
    .select("id")
    .single();
  if (familyErr || !family) {
    return { ok: false, error: "Could not create workspace. Please try again." };
  }

  // 2. book
  const { data: book, error: bookErr } = await db
    .from("memory_books")
    .insert({
      family_id: family.id,
      full_name: input.fullName,
      birth_date: input.birthDate ?? null,
      death_date: input.deathDate ?? null,
      short_bio: input.shortBio ?? null,
    })
    .select("id, share_token")
    .single();
  if (bookErr || !book) {
    return { ok: false, error: "Could not create the MemoryBook. Please try again." };
  }

  // 3. access codes (store hashes only)
  const { editCode, viewCode } = issueCodePair();
  const { error: codesErr } = await db.from("access_codes").insert([
    { book_id: book.id, role: "editor", code_hash: hashAccessCode(editCode), code_hint: codeHint(editCode) },
    { book_id: book.id, role: "viewer", code_hash: hashAccessCode(viewCode), code_hint: codeHint(viewCode) },
  ]);
  if (codesErr) {
    return { ok: false, error: "Could not create access codes. Please try again." };
  }

  // 4. grant the creator editor access
  await grantAccess(book.id, "editor");

  return {
    ok: true,
    bookId: book.id,
    editCode,
    viewCode,
    shareUrl: `${publicEnv.siteUrl}/b/${book.share_token}`,
  };
}
