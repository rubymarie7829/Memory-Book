-- ===========================================================================
-- MemoryBook — initial schema (0001_init)
-- ---------------------------------------------------------------------------
-- Design principles:
--   * Everything hangs off a `family` (workspace) so multi-book families and
--     shared billing/permissions can be added later WITHOUT restructuring.
--   * Rich text is stored as portable JSON (`content` jsonb), not HTML, so it
--     survives editor changes and can be re-rendered / fed to AI later.
--   * Media rows store ONLY metadata; bytes live in Supabase Storage.
--   * Media links are polymorphic (`media_attachments`) so any future entity
--     (interview answers, transcripts, tree nodes) can attach media with no
--     schema change.
--   * Every mutable table carries `settings`/`metadata` jsonb + `deleted_at`
--     (soft delete) + `created_at`/`updated_at`, so new options and audit /
--     version history land without ALTERs.
-- ===========================================================================

create extension if not exists "pgcrypto";      -- gen_random_uuid(), digest()
create extension if not exists "citext";        -- case-insensitive email

-- --------------------------------------------------------------------------
-- Enumerated types (extensible via ALTER TYPE ... ADD VALUE)
-- --------------------------------------------------------------------------
create type book_status       as enum ('draft', 'active', 'archived');
create type access_role       as enum ('viewer', 'editor');           -- future: 'contributor', 'owner'
create type media_kind        as enum ('image', 'video', 'audio', 'document');
create type attachment_owner  as enum ('section', 'timeline_event');  -- future: 'interview_answer', ...
create type date_precision    as enum ('day', 'month', 'year', 'approx');

-- --------------------------------------------------------------------------
-- updated_at helper
-- --------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ==========================================================================
-- families — the workspace / billing / ownership boundary
-- ==========================================================================
create table families (
  id                uuid primary key default gen_random_uuid(),
  name              text,
  owner_email       citext not null,               -- recovery / notifications / ownership
  subscription_tier text not null default 'free',  -- future billing: free | premium | archive
  settings          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz
);
create index families_owner_email_idx on families (owner_email) where deleted_at is null;

create trigger families_set_updated_at
  before update on families
  for each row execute function set_updated_at();

-- ==========================================================================
-- memory_books — one biographical record for one individual
-- ==========================================================================
create table memory_books (
  id               uuid primary key default gen_random_uuid(),
  family_id        uuid not null references families (id) on delete cascade,

  slug             text unique,                    -- optional friendly URL segment
  full_name        text not null,
  birth_date       date,
  death_date       date,
  short_bio        text,
  long_bio         text,

  -- media pointers (singletons live inline; galleries use media_attachments)
  profile_media_id uuid,                           -- FK added after media_assets exists
  cover_media_id   uuid,

  status           book_status not null default 'active',
  is_public        boolean not null default false, -- future public pages
  share_token      uuid not null default gen_random_uuid() unique, -- secure direct link

  settings         jsonb not null default '{}'::jsonb,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,

  constraint death_after_birth check (death_date is null or birth_date is null or death_date >= birth_date)
);
create index memory_books_family_idx on memory_books (family_id) where deleted_at is null;

create trigger memory_books_set_updated_at
  before update on memory_books
  for each row execute function set_updated_at();

-- ==========================================================================
-- access_codes — edit/view codes (hashed). See src/lib/auth/access-codes.ts.
-- Codes are stored as a keyed HMAC (deterministic) so they can be looked up
-- by (book_id, code_hash) without ever storing plaintext. Lookups are always
-- scoped to a single book, which bounds brute-force to one target at a time.
-- ==========================================================================
create table access_codes (
  id         uuid primary key default gen_random_uuid(),
  book_id    uuid not null references memory_books (id) on delete cascade,
  role       access_role not null,
  code_hash  text not null,                    -- HMAC-SHA256(code, server pepper)
  code_hint  text,                             -- e.g. last 4 chars, for owner UI only
  label      text,                             -- future: "Aunt May's editor code"
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  -- MVP issues exactly one active code per role; drop this to allow many later.
  unique (book_id, role)
);
create index access_codes_lookup_idx on access_codes (book_id, code_hash) where revoked_at is null;

-- ==========================================================================
-- sections — reorderable story sections with portable rich-text content
-- ==========================================================================
create table sections (
  id         uuid primary key default gen_random_uuid(),
  book_id    uuid not null references memory_books (id) on delete cascade,
  title      text not null,
  kind       text not null default 'custom',   -- template key: childhood | career | ...
  content    jsonb not null default '{}'::jsonb, -- portable rich-text document (ProseMirror/TipTap JSON)
  position   integer not null default 0,        -- manual ordering
  is_visible boolean not null default true,
  settings   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index sections_book_position_idx on sections (book_id, position) where deleted_at is null;

create trigger sections_set_updated_at
  before update on sections
  for each row execute function set_updated_at();

-- ==========================================================================
-- timeline_events — chronological life events
-- ==========================================================================
create table timeline_events (
  id             uuid primary key default gen_random_uuid(),
  book_id        uuid not null references memory_books (id) on delete cascade,
  title          text not null,
  description    text,
  event_date     date,                              -- nullable: unknown/approximate
  event_end_date date,                              -- ranges (e.g. military service)
  precision      date_precision not null default 'day',
  display_order  integer not null default 0,        -- tie-breaker for same-date events
  settings       jsonb not null default '{}'::jsonb,
  metadata       jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,

  constraint end_after_start check (event_end_date is null or event_date is null or event_end_date >= event_date)
);
create index timeline_events_book_date_idx on timeline_events (book_id, event_date, display_order) where deleted_at is null;

create trigger timeline_events_set_updated_at
  before update on timeline_events
  for each row execute function set_updated_at();

-- ==========================================================================
-- media_assets — metadata only; bytes live in Supabase Storage
-- ==========================================================================
create table media_assets (
  id              uuid primary key default gen_random_uuid(),
  book_id         uuid not null references memory_books (id) on delete cascade,
  kind            media_kind not null,
  storage_bucket  text not null default 'media',
  storage_path    text not null,                    -- families/<fid>/books/<bid>/media/<uuid>.<ext>
  file_name       text,
  mime_type       text,
  size_bytes      bigint,
  width           integer,                          -- image/video
  height          integer,
  duration_seconds numeric,                         -- audio/video
  checksum        text,                             -- future dedupe / integrity
  caption         text,
  alt_text        text,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  deleted_at      timestamptz,

  unique (storage_bucket, storage_path)
);
create index media_assets_book_kind_idx on media_assets (book_id, kind) where deleted_at is null;

-- Now that media_assets exists, wire the book's singleton media pointers.
alter table memory_books
  add constraint memory_books_profile_media_fk
    foreign key (profile_media_id) references media_assets (id) on delete set null,
  add constraint memory_books_cover_media_fk
    foreign key (cover_media_id) references media_assets (id) on delete set null;

-- ==========================================================================
-- media_attachments — polymorphic link (media <-> any owner entity)
-- ==========================================================================
create table media_attachments (
  id         uuid primary key default gen_random_uuid(),
  media_id   uuid not null references media_assets (id) on delete cascade,
  owner_type attachment_owner not null,
  owner_id   uuid not null,
  position   integer not null default 0,
  created_at timestamptz not null default now(),

  unique (media_id, owner_type, owner_id)
);
create index media_attachments_owner_idx on media_attachments (owner_type, owner_id);
create index media_attachments_media_idx on media_attachments (media_id);
