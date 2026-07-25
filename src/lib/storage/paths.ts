import type { MediaKind } from "@/lib/db/database.types";

/**
 * Canonical Storage object-key builders. Keeping every path in one place means
 * the on-disk layout is a deliberate contract, not an accident of call sites —
 * which is what makes prefix-based export, deletion, and lifecycle rules work.
 *
 * Originals:   families/<familyId>/books/<bookId>/media/<mediaId>.<ext>
 * Derivatives: families/<familyId>/books/<bookId>/derivatives/<mediaId>/<variant>.<ext>
 */

export const MEDIA_BUCKET = "media";
export const DERIVATIVES_BUCKET = "derivatives";

function bookPrefix(familyId: string, bookId: string): string {
  return `families/${familyId}/books/${bookId}`;
}

export function mediaObjectKey(params: {
  familyId: string;
  bookId: string;
  mediaId: string;
  ext: string;
}): string {
  const ext = params.ext.replace(/^\./, "").toLowerCase();
  return `${bookPrefix(params.familyId, params.bookId)}/media/${params.mediaId}.${ext}`;
}

export function derivativeObjectKey(params: {
  familyId: string;
  bookId: string;
  mediaId: string;
  variant: string; // e.g. "thumb", "poster", "waveform", "720p"
  ext: string;
}): string {
  const ext = params.ext.replace(/^\./, "").toLowerCase();
  return `${bookPrefix(params.familyId, params.bookId)}/derivatives/${params.mediaId}/${params.variant}.${ext}`;
}

/** Prefix for everything a book owns — used by bulk export / delete. */
export function bookMediaPrefix(familyId: string, bookId: string): string {
  return `${bookPrefix(familyId, bookId)}/`;
}

/** Map a MIME type to our coarse media kind. */
export function kindFromMime(mime: string): MediaKind {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "document";
}

/** Accepted upload MIME types per kind (extend as needed). */
export const ACCEPTED_MIME: Record<MediaKind, string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"],
  video: ["video/mp4", "video/quicktime", "video/webm"],
  audio: ["audio/mpeg", "audio/wav", "audio/mp4", "audio/webm", "audio/ogg"],
  document: ["application/pdf"],
};
