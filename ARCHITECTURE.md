# MemoryBook — Architecture

A digital family-history and legacy-preservation platform. This document is the
design record for the MVP scaffold in this repository and the map for how it
grows. It covers the eight requested deliverables and points at the concrete
files that implement each idea.

**Guiding principle:** the MVP is deliberately small, but every boundary that is
expensive to change later — the database shape, the storage layout, the
permission model, and the code seams — is designed once, now, so future
features slot in with migrations and additions rather than rewrites.

---

## 1. High-Level Architecture

MemoryBook is a **Next.js (App Router) application on Vercel** backed by
**Supabase** (Postgres + Storage). There is no separate backend service; the
"backend" is Next.js Server Components, Server Actions, and Route Handlers
running on Vercel, talking to Supabase over the network.

```
 Browser ─┬─ Server Components (read)  ─┐
          ├─ Server Actions   (mutate) ─┼─▶ src/lib (queries, auth, storage) ─▶ Supabase Postgres
          └─ Route Handlers   (/api)   ─┘                                    └─▶ Supabase Storage
                    ▲                                                              (signed URLs)
                    └────────────── access-session cookie (HMAC-signed) ──────────┘
```

- **Frontend.** Server Components render book content (data stays on the
  server; the browser gets HTML). Only genuinely interactive pieces are Client
  Components — the create form, the code gate, the editor (`"use client"`).
  Styling is Tailwind CSS v4 with a small set of warm, archival design tokens in
  `src/app/globals.css`. No client-side data-fetching library is used in the
  MVP because pages read on the server; React Query would be added later only if
  a highly interactive editor needs optimistic client caching.

- **Backend.** Business logic lives in `src/lib` and is called from three entry
  styles: **Server Components** for reads, **Server Actions** for mutations
  (co-located with the routes that use them, e.g. `create/actions.ts`), and
  **Route Handlers** under `src/app/api` for anything that must be a real HTTP
  endpoint (health check today; the mobile/public API tomorrow).

- **Database.** Supabase Postgres. Schema in `supabase/migrations`. Access is
  centralized in `src/lib/db/queries.ts` so the SQL surface is small and
  reviewable.

- **Storage.** Supabase Storage in two private buckets. The database stores only
  metadata (`media_assets`); bytes live in Storage and are served through
  short-lived **signed URLs** minted server-side.

- **Security.** Participants use **access codes**, not accounts. The server
  validates a code and issues an HMAC-signed session cookie recording which
  books the visitor unlocked and at what role. All data access runs server-side
  with the Supabase **service-role** key; Row-Level Security is **default-deny**
  for the public `anon` role, so even though the anon key ships to the browser,
  the browser can read nothing directly.

---

## 2. Database Design

Full DDL: `supabase/migrations/0001_init.sql`. RLS: `0002_rls.sql`. Storage:
`0003_storage.sql`. Types mirrored in `src/lib/db/database.types.ts`.

### Tables

| Table | Purpose | Key columns |
|---|---|---|
| `families` | Workspace / ownership / billing boundary | `id` PK, `owner_email`, `subscription_tier` |
| `memory_books` | One biography of one person | `id` PK, `family_id` FK, `full_name`, `birth_date`, `death_date`, `short_bio`, `long_bio`, `profile_media_id` FK, `cover_media_id` FK, `share_token`, `status`, `is_public` |
| `access_codes` | Hashed edit/view codes | `id` PK, `book_id` FK, `role`, `code_hash`, `code_hint` |
| `sections` | Reorderable story sections, portable rich text | `id` PK, `book_id` FK, `title`, `kind`, `content` (jsonb), `position` |
| `timeline_events` | Chronological life events | `id` PK, `book_id` FK, `title`, `event_date`, `event_end_date`, `precision`, `display_order` |
| `media_assets` | Metadata for one Storage object | `id` PK, `book_id` FK, `kind`, `storage_bucket`, `storage_path`, `mime_type`, `size_bytes`, `width/height/duration_seconds` |
| `media_attachments` | Polymorphic link media ↔ owner | `id` PK, `media_id` FK, `owner_type`, `owner_id`, `position` |

### Relationships

```
families 1───∞ memory_books 1───∞ sections
                     │        1───∞ timeline_events
                     │        1───∞ media_assets 1───∞ media_attachments ∞───(polymorphic)──▶ sections | timeline_events
                     └────────∞ access_codes
memory_books.profile_media_id / cover_media_id ──▶ media_assets   (singleton pointers)
```

### Indexes (all partial on `deleted_at is null` where relevant)

- `families (owner_email)` — recovery lookups.
- `memory_books (family_id)` — a family's books.
- `access_codes (book_id, code_hash)` — the scoped code lookup (see §4).
- `sections (book_id, position)` — ordered render.
- `timeline_events (book_id, event_date, display_order)` — chronological render.
- `media_assets (book_id, kind)` — media library filters.
- `media_attachments (owner_type, owner_id)` and `(media_id)` — attachment joins.

### Future-ready decisions (why this schema doesn't dead-end)

- **`families` exists from day one** even though the MVP creates one per book.
  *Multiple MemoryBooks per family* and *shared billing/permissions* become
  "insert more rows," not "restructure ownership."
- **Rich text is `jsonb`, not HTML.** Portable document trees survive editor
  swaps and are directly consumable by future AI features.
- **Polymorphic `media_attachments`.** Interview answers, transcripts, or
  family-tree nodes can attach media later with **zero** schema change — just a
  new value in the `attachment_owner` enum.
- **`settings`/`metadata` jsonb + `deleted_at` on every mutable table.** New
  per-entity options and soft delete / audit / version history land without
  `ALTER TABLE`.
- **Enums, not check constraints,** for `status`, `role`, `kind`, `precision` —
  extend with `ALTER TYPE ... ADD VALUE`.
- **`date_precision` on events** anticipates the fuzzy dates real family history
  is full of ("sometime in the 1940s").

### Future tables (designed for, not built)

- `family_members(user_id, family_id, role)` — when Supabase Auth arrives.
- `transcripts(media_id, language, content, segments jsonb)` — AI transcription.
- `content_versions(entity_type, entity_id, snapshot jsonb, edited_at, editor)` — version history; the `settings`/`metadata` pattern already leaves room.
- `book_relationships(from_book_id, to_book_id, kind)` — family tree.
- `interview_questions` / `interview_answers` — interview framework.
- Semantic search: enable `pgvector`, add an `embeddings(entity_type, entity_id, embedding vector)` table.

---

## 3. Supabase Storage Structure

Two **private** buckets (`0003_storage.sql`), path logic in
`src/lib/storage/paths.ts`:

```
media/                          ← user uploads (originals)
  families/<familyId>/books/<bookId>/media/<mediaId>.<ext>

derivatives/                    ← generated: thumbnails, transcodes, waveforms
  families/<familyId>/books/<bookId>/derivatives/<mediaId>/<variant>.<ext>
```

- **Nothing is public.** Access is via short-lived signed URLs minted after the
  session check (`signMediaUrl` in `queries.ts`). This is what makes a "view
  code" meaningfully restrictive and lets a single book flip to truly public
  later without moving a byte.
- **Family/book prefix** co-locates a family's data so **export** and **delete**
  are single prefix operations — critical for the future export system and for
  GDPR-style "delete everything for this person."
- **Originals separated from derivatives** so a future media pipeline, CDN, or
  storage-lifecycle rule can target generated files independently.
- **Direct-to-Storage uploads.** Large files never pass through a Server Action.
  The client requests a signed upload URL (`requestUpload`), PUTs bytes straight
  to Storage, then confirms (`confirmUpload`). See §6.

---

## 4. Permission Model

Implemented in `src/lib/auth/access-codes.ts` and `src/lib/auth/session.ts`.

### Codes

- Each book gets one **edit code** (role `editor`) and one **view code** (role
  `viewer`) at creation (`create/actions.ts`). Codes are human-shareable —
  grouped blocks from an unambiguous alphabet (no `0/O/1/I/L`), e.g.
  `K7RM-9FQX-3TBP`.
- **Storage:** never plaintext. We store a **keyed HMAC-SHA256** (`code_hash`)
  using a server-side pepper (`ACCESS_SESSION_SECRET`). It's deterministic, so a
  code can be looked up by `(book_id, code_hash)`, but not reversible.
- **Redemption** (`access/actions.ts`): lookup is always **scoped to one book**,
  compared in **constant time**. On success the role is written into the
  session.

### Session

- A stateless **HMAC-signed cookie** (`mb_access`, httpOnly, `secure` in prod,
  `sameSite=lax`) holding `{ grants: { [bookId]: role } }`. No session table
  needed for the MVP; revocation is by rotating the code (changes `code_hash`)
  or cookie expiry (30 days).
- Roles are **ranked** (`viewer < editor`) so `hasAccess(bookId, need)` cleanly
  expresses "editor implies viewer" and new roles insert into the ladder.

### Enforcement

- **Every mutation re-checks server-side** (`requireEditor` in `edit/actions.ts`
  and `media-actions.ts`). The UI is never trusted.
- **Reads** gate on `accessFor(bookId)`; without a grant the book page renders
  the `CodeGate` and exposes only the person's name.
- **Share links** (`/b/<token>`) grant *viewer only* — a leaked link never
  confers edit rights.

### Security considerations

- Default-deny RLS means a leaked anon key exposes nothing.
- Single-book-scoped code lookup bounds brute force to one target; add IP/book
  rate-limiting at the edge (Vercel middleware / KV counter) before launch.
- The `owner_email` is write/notify-only and never rendered publicly.
- **Migration path to accounts:** introduce Supabase Auth + `family_members`,
  layer the (already-sketched) RLS policies in `0002_rls.sql`, and switch
  `hasAccess` to consult membership. Call sites don't change — the permission
  API is the seam.

---

## 5. Application Structure

```
src/
├── app/
│   ├── layout.tsx, globals.css, page.tsx, not-found.tsx
│   ├── create/           page.tsx (Client) + actions.ts        # create a book
│   ├── access/           page.tsx + actions.ts                 # redeem a code
│   ├── b/[token]/        page.tsx                               # share-link → viewer grant
│   ├── book/[bookId]/
│   │   ├── page.tsx                                             # read view (gated)
│   │   └── edit/         page.tsx + actions.ts + media-actions.ts
│   └── api/health/route.ts                                      # Route Handler (future API home)
├── components/
│   ├── ui/               button, input, card                    # primitives
│   ├── access/           code-gate.tsx
│   └── book/             book-header, section-list, timeline, media-grid, rich-text, book-editor
└── lib/
    ├── env.ts                                                   # validated env access
    ├── utils.ts
    ├── supabase/         admin.ts (service role) · server.ts · client.ts
    ├── auth/             access-codes.ts · session.ts
    ├── db/               database.types.ts · queries.ts · book-view.ts
    ├── storage/          paths.ts
    └── validation/       book · access · section · timeline · media (Zod)
supabase/migrations/     0001_init · 0002_rls · 0003_storage
```

**Conventions.** Reads flow through `src/lib/db`; mutations through Server
Actions that validate with Zod then call `src/lib`. Anything `server-only`
imports the guard so it can never leak into a client bundle. UI primitives are
dependency-free and reference design tokens, so a restyle touches one CSS block.

---

## 6. API Design

- **Server Actions (primary, MVP).** Co-located with routes; type-safe;
  progressively enhanced. Each action validates input with a Zod schema and
  re-authorizes. Examples: `createBook`, `redeemCode`, `updateBook`,
  `addSection`, `reorderSections`, `addTimelineEvent`.

- **Route Handlers (`/api`).** For true HTTP endpoints. Today: `/api/health`.
  This is the deliberate home of the future public/mobile API.

- **Media upload = server-mediated direct upload.** `requestUpload` →
  (client PUT to Storage) → `confirmUpload` → `attachMedia`. Bytes bypass the
  app server; the server only mints signed URLs and writes metadata.

- **Future mobile/public API strategy.** Native apps can't use Server Actions or
  the cookie session. The plan: expose the *same* `src/lib` query/action logic
  under versioned Route Handlers (`/api/v1/books/[id]`, …) authenticated by a
  **bearer token** instead of the session cookie. Because business logic already
  lives in `src/lib` (not inside the actions), this is a thin transport layer,
  not a rewrite. Introducing Supabase Auth gives those tokens for free.

---

## 7. Scalability Review

**Bottlenecks**
- *Per-request signed-URL minting.* `getBookView` signs every asset on the page.
  Fine for MVP; at scale, cache signed URLs (they're time-boxed) or move to a
  CDN with signed cookies, and paginate long media galleries.
- *`reorderSections` issues one UPDATE per item.* Fine for a handful of
  sections; replace with a single batched RPC if lists grow large.
- *Service-role-only access* funnels reads through the app tier. Adding Supabase
  Auth + RLS later allows safe direct-from-client reads for public books,
  offloading the app tier.

**Storage / media**
- Large originals (video) demand a **derivative pipeline** (thumbnails, posters,
  transcodes) — the `derivatives` bucket and path scheme already exist for it.
- Enforce per-object size limits (set on the buckets) and per-family quotas
  (drive from `families.subscription_tier`) for billing tiers.

**Data**
- All hot queries are covered by the indexes in §2. Timeline and sections are
  bounded per book; growth is horizontal (more books), which the `family_id` /
  `book_id` prefixes and indexes handle.

**Future migration concerns**
- *Accounts:* additive (Auth + `family_members` + RLS policies), no data
  reshape.
- *Semantic search:* additive (`pgvector` + `embeddings`), backfilled async.
- *Export:* already a prefix walk over Storage + a metadata dump.

---

## 8. Development Roadmap

**Phase 1 — Foundation** *(this scaffold)*
Next.js + TS + Tailwind + Supabase wired up; schema, RLS, storage buckets;
access-code + session security; create/redeem/view/edit flows; typed data layer;
Zod validation; build green.

**Phase 2 — MVP**
Rich-text editor for sections (TipTap → the `jsonb` shape already stored);
drag-to-reorder UI on top of `reorderSections`; full media upload UI on the
signed-upload actions; profile/cover image setters; owner "manage codes"
screen; email notifications via the owner email; polish + empty states.

**Phase 3 — Enhanced Collaboration**
Supabase Auth (opt-in) + `family_members`; fine-grained roles
(owner/editor/contributor/viewer); version history (`content_versions`);
per-book activity log; multiple books per family workspace.

**Phase 4 — AI Features**
Transcription of audio/video (`transcripts` table); AI-assisted biography
generation from sections + transcripts + interview answers; interview framework;
semantic search (`pgvector`). All read the portable `jsonb` content already
stored.

**Phase 5 — Family Network Platform**
Family tree (`book_relationships`); public memorial pages (flip `is_public`,
serve via RLS); export/archive system; subscription billing off
`subscription_tier`; native mobile apps against the versioned `/api` surface;
legacy features (voice, AI storytelling) built on the accumulated media +
transcripts.

---

## Running locally

```bash
cp .env.example .env.local     # fill in Supabase URL + keys + ACCESS_SESSION_SECRET
# apply supabase/migrations/*.sql to your Supabase project (CLI or SQL editor)
npm install
npm run dev
```

`npm run typecheck` and `npm run build` both pass in this repo.
