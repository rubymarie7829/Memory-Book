-- ===========================================================================
-- MemoryBook — Storage buckets (0003_storage)
-- ---------------------------------------------------------------------------
-- Two PRIVATE buckets. Nothing is publicly readable; the app serves media by
-- minting short-lived SIGNED URLs server-side after checking the access
-- session. This keeps a "view code" meaningfully restrictive and lets us
-- flip a single book to truly public later without moving files.
--
--   media       — user uploads (photos, video, audio, PDFs)
--   derivatives — generated artifacts (thumbnails, transcodes, waveforms).
--                 Kept separate so a future media pipeline / CDN or lifecycle
--                 policy can target derived files independently of originals.
--
-- Object key convention (enforced in src/lib/storage/paths.ts):
--   families/<family_id>/books/<book_id>/media/<media_id>.<ext>
--   families/<family_id>/books/<book_id>/derivatives/<media_id>/<variant>.<ext>
-- The family/book prefix keeps a family's data co-located and makes bulk
-- export or deletion a simple prefix operation.
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('media',       'media',       false, 524288000),   -- 500 MB per object
  ('derivatives', 'derivatives', false, 524288000)
on conflict (id) do nothing;

-- Storage RLS: same default-deny posture as table data. No policies for anon /
-- authenticated. Uploads and reads go through the server (service role), which
-- returns signed upload/download URLs. Add per-user policies here alongside the
-- table policies when Supabase Auth is introduced.
