"use server";

import { randomUUID } from "node:crypto";

import { createAdminClient } from "@/lib/supabase/admin";
import { hasAccess } from "@/lib/auth/session";
import { getBookById } from "@/lib/db/queries";
import { requestUploadSchema, confirmUploadSchema, attachMediaSchema } from "@/lib/validation/media";
import {
  MEDIA_BUCKET,
  mediaObjectKey,
  kindFromMime,
  ACCEPTED_MIME,
} from "@/lib/storage/paths";

/**
 * Direct-to-Storage upload in three server-mediated steps so large files never
 * pass through a Server Action body:
 *
 *   1. requestUpload  -> creates the media_assets row + a signed upload URL
 *   2. (client PUTs bytes straight to Storage using that URL)
 *   3. confirmUpload  -> records dimensions/duration once known
 *
 * attachMedia then links the asset to a section or timeline event.
 */

export type RequestUploadResult =
  | { ok: true; mediaId: string; path: string; token: string; bucket: string }
  | { ok: false; error: string };

export async function requestUpload(
  bookId: string,
  input: unknown,
): Promise<RequestUploadResult> {
  if (!(await hasAccess(bookId, "editor"))) {
    return { ok: false, error: "Not authorized." };
  }
  const parsed = requestUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid file details." };
  const { fileName, mimeType, sizeBytes } = parsed.data;

  const kind = kindFromMime(mimeType);
  if (!ACCEPTED_MIME[kind].includes(mimeType)) {
    return { ok: false, error: `Unsupported file type: ${mimeType}` };
  }

  const book = await getBookById(bookId);
  if (!book) return { ok: false, error: "Book not found." };

  const mediaId = randomUUID();
  const ext = fileName.split(".").pop() ?? "bin";
  const path = mediaObjectKey({ familyId: book.family_id, bookId, mediaId, ext });

  const db = createAdminClient();

  // Signed upload URL — the client uploads directly to Storage with this.
  const { data: signed, error: signErr } = await db.storage
    .from(MEDIA_BUCKET)
    .createSignedUploadUrl(path);
  if (signErr || !signed) return { ok: false, error: "Could not start upload." };

  // Record metadata now (status implied by presence of bytes later).
  const { error: insertErr } = await db.from("media_assets").insert({
    id: mediaId,
    book_id: bookId,
    kind,
    storage_bucket: MEDIA_BUCKET,
    storage_path: path,
    file_name: fileName,
    mime_type: mimeType,
    size_bytes: sizeBytes,
  });
  if (insertErr) return { ok: false, error: "Could not register media." };

  return { ok: true, mediaId, path, token: signed.token, bucket: MEDIA_BUCKET };
}

export type SimpleResult = { ok: true } | { ok: false; error: string };

export async function confirmUpload(bookId: string, input: unknown): Promise<SimpleResult> {
  if (!(await hasAccess(bookId, "editor"))) return { ok: false, error: "Not authorized." };
  const parsed = confirmUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  const d = parsed.data;

  const db = createAdminClient();
  const { error } = await db
    .from("media_assets")
    .update({
      width: d.width ?? null,
      height: d.height ?? null,
      duration_seconds: d.durationSeconds ?? null,
      caption: d.caption ?? null,
      alt_text: d.altText ?? null,
    })
    .eq("id", d.mediaId)
    .eq("book_id", bookId);
  if (error) return { ok: false, error: "Could not save media details." };
  return { ok: true };
}

export async function attachMedia(bookId: string, input: unknown): Promise<SimpleResult> {
  if (!(await hasAccess(bookId, "editor"))) return { ok: false, error: "Not authorized." };
  const parsed = attachMediaSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  const d = parsed.data;

  const db = createAdminClient();
  const { error } = await db.from("media_attachments").insert({
    media_id: d.mediaId,
    owner_type: d.ownerType,
    owner_id: d.ownerId,
    position: d.position,
  });
  if (error) return { ok: false, error: "Could not attach media." };
  return { ok: true };
}
