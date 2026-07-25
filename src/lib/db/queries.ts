import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type {
  MemoryBook,
  Section,
  TimelineEvent,
  MediaAsset,
  MediaAttachment,
  AttachmentOwner,
} from "@/lib/db/database.types";

/**
 * Read-side data access. Every function here uses the service-role client and
 * assumes the CALLER has already authorized the request (via the access
 * session). Keeping queries in one module means the schema is only referenced
 * from a single, reviewable place — the boundary a future ORM or API layer
 * would wrap.
 */

export async function getBookById(bookId: string): Promise<MemoryBook | null> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("memory_books")
    .select("*")
    .eq("id", bookId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getBookByShareToken(token: string): Promise<MemoryBook | null> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("memory_books")
    .select("*")
    .eq("share_token", token)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listSections(bookId: string): Promise<Section[]> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("sections")
    .select("*")
    .eq("book_id", bookId)
    .is("deleted_at", null)
    .order("position", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function listTimelineEvents(bookId: string): Promise<TimelineEvent[]> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("timeline_events")
    .select("*")
    .eq("book_id", bookId)
    .is("deleted_at", null)
    .order("event_date", { ascending: true, nullsFirst: false })
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getMediaAssets(ids: string[]): Promise<Map<string, MediaAsset>> {
  if (ids.length === 0) return new Map();
  const db = createAdminClient();
  const { data, error } = await db
    .from("media_assets")
    .select("*")
    .in("id", ids)
    .is("deleted_at", null);
  if (error) throw error;
  return new Map((data ?? []).map((m) => [m.id, m]));
}

/** All attachments for a set of owners, e.g. every section of a book. */
export async function getAttachmentsForOwners(
  ownerType: AttachmentOwner,
  ownerIds: string[],
): Promise<MediaAttachment[]> {
  if (ownerIds.length === 0) return [];
  const db = createAdminClient();
  const { data, error } = await db
    .from("media_attachments")
    .select("*")
    .eq("owner_type", ownerType)
    .in("owner_id", ownerIds)
    .order("position", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/**
 * Mint a short-lived signed URL to view a private media object. This is how
 * "view code" access stays meaningful: bytes are never public.
 */
export async function signMediaUrl(
  bucket: string,
  path: string,
  expiresInSeconds = 60 * 60,
): Promise<string | null> {
  const db = createAdminClient();
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error) return null;
  return data.signedUrl;
}
