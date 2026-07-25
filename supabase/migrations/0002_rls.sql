-- ===========================================================================
-- MemoryBook — Row Level Security posture (0002_rls)
-- ---------------------------------------------------------------------------
-- MVP AUTH MODEL: participants use access CODES, not Supabase Auth accounts.
-- The server validates a code, then reads/writes with the SERVICE ROLE key,
-- which BYPASSES RLS. Therefore the safest posture for the public `anon` and
-- `authenticated` roles is DEFAULT-DENY: enable RLS everywhere and add NO
-- permissive policies. With RLS enabled and no policy, those roles can read
-- and write nothing — even though the anon key is shipped to the browser.
--
-- All application data access flows through the server (Server Components,
-- Server Actions, Route Handlers) which enforces permission in code:
--   request -> validate access-session cookie -> service-role query.
--
-- WHEN YOU ADD SUPABASE AUTH LATER: keep this default-deny base and layer
-- real per-user policies (examples at the bottom, commented out). Nothing in
-- the app needs to change except swapping how a viewer/editor is identified.
-- ===========================================================================

alter table families         enable row level security;
alter table memory_books     enable row level security;
alter table access_codes     enable row level security;
alter table sections         enable row level security;
alter table timeline_events  enable row level security;
alter table media_assets     enable row level security;
alter table media_attachments enable row level security;

-- Force RLS even for the table owner role, so nothing accidentally leaks
-- through a mis-scoped connection. (Service role still bypasses RLS.)
alter table families         force row level security;
alter table memory_books     force row level security;
alter table access_codes     force row level security;
alter table sections         force row level security;
alter table timeline_events  force row level security;
alter table media_assets     force row level security;
alter table media_attachments force row level security;

-- No policies are defined on purpose: anon + authenticated get zero access.
-- Do NOT add a "public read" policy to these tables — public sharing is done
-- server-side via the share_token, not by opening the tables to anon.

-- ---------------------------------------------------------------------------
-- FUTURE (commented): example policies once Supabase Auth + a membership
-- table (family_members: user_id, family_id, role) exist. This is the
-- "minimal refactor" path to fine-grained, account-based permissions.
-- ---------------------------------------------------------------------------
-- create policy "members read their books"
--   on memory_books for select
--   using (
--     family_id in (
--       select family_id from family_members where user_id = auth.uid()
--     )
--   );
--
-- create policy "editors write their books"
--   on memory_books for update
--   using (
--     family_id in (
--       select family_id from family_members
--       where user_id = auth.uid() and role in ('owner','editor')
--     )
--   );
