/**
 * Database types.
 *
 * Hand-authored to match supabase/migrations. In a real project regenerate
 * with `npm run db:types` (supabase gen types typescript) so this file always
 * mirrors the live schema. Kept minimal-but-accurate here to give the whole
 * app end-to-end typing without a live DB connection.
 */

export type BookStatus = "draft" | "active" | "archived";
export type AccessRole = "viewer" | "editor";
export type MediaKind = "image" | "video" | "audio" | "document";
export type AttachmentOwner = "section" | "timeline_event";
export type DatePrecision = "day" | "month" | "year" | "approx";

type Timestamps = {
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Family = {
  id: string;
  name: string | null;
  owner_email: string;
  subscription_tier: string;
  settings: Record<string, unknown>;
} & Timestamps;

export type MemoryBook = {
  id: string;
  family_id: string;
  slug: string | null;
  full_name: string;
  birth_date: string | null;
  death_date: string | null;
  short_bio: string | null;
  long_bio: string | null;
  profile_media_id: string | null;
  cover_media_id: string | null;
  status: BookStatus;
  is_public: boolean;
  share_token: string;
  settings: Record<string, unknown>;
  metadata: Record<string, unknown>;
} & Timestamps;

export type AccessCode = {
  id: string;
  book_id: string;
  role: AccessRole;
  code_hash: string;
  code_hint: string | null;
  label: string | null;
  created_at: string;
  revoked_at: string | null;
};

export type Section = {
  id: string;
  book_id: string;
  title: string;
  kind: string;
  content: Record<string, unknown>;
  position: number;
  is_visible: boolean;
  settings: Record<string, unknown>;
} & Timestamps;

export type TimelineEvent = {
  id: string;
  book_id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  event_end_date: string | null;
  precision: DatePrecision;
  display_order: number;
  settings: Record<string, unknown>;
  metadata: Record<string, unknown>;
} & Timestamps;

export type MediaAsset = {
  id: string;
  book_id: string;
  kind: MediaKind;
  storage_bucket: string;
  storage_path: string;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  checksum: string | null;
  caption: string | null;
  alt_text: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  deleted_at: string | null;
};

export type MediaAttachment = {
  id: string;
  media_id: string;
  owner_type: AttachmentOwner;
  owner_id: string;
  position: number;
  created_at: string;
};

// supabase-js's generics require Row/Insert/Update *and* a Relationships key;
// omitting Relationships makes the client resolve table ops to `never`.
type TableDef<T> = {
  Row: T;
  Insert: Partial<T>;
  Update: Partial<T>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      families: TableDef<Family>;
      memory_books: TableDef<MemoryBook>;
      access_codes: TableDef<AccessCode>;
      sections: TableDef<Section>;
      timeline_events: TableDef<TimelineEvent>;
      media_assets: TableDef<MediaAsset>;
      media_attachments: TableDef<MediaAttachment>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      book_status: BookStatus;
      access_role: AccessRole;
      media_kind: MediaKind;
      attachment_owner: AttachmentOwner;
      date_precision: DatePrecision;
    };
  };
};
