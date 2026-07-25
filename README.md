# MemoryBook

A digital **family history and legacy-preservation** platform. Families create a
living biographical record of a loved one — stories, photos, video, audio,
documents, and a life timeline — kept for future generations.

MemoryBook is organized around **individuals and their life stories**, not
accounts and feeds. Basic participation needs **no login**: a family shares an
**edit code** with contributors and a **view code** (or a secure link) with
everyone else.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres +
Storage) · Zod · Vercel.

## What's here

This repository is a **production-quality MVP scaffold**. It's intentionally
small but designed so future features (accounts, AI biography/transcription,
family tree, billing, mobile apps, export) land with migrations and additions
rather than rewrites.

Implemented flows:

- **Create a MemoryBook** — generates edit + view codes and a secure share link.
- **Redeem an access code** — unlocks a book at the right permission level.
- **View a book** — header, life story, story sections, and timeline (gated).
- **Edit a book** — details, sections, and timeline events (editors only).
- **Media** — signed direct-to-Storage upload actions + private signed-URL reads.

## Architecture

See **[ARCHITECTURE.md](./ARCHITECTURE.md)** for the full design: high-level
architecture, database schema, storage layout, permission model, folder
structure, API strategy, scalability review, and the phased roadmap.

## Getting started

```bash
cp .env.example .env.local        # Supabase URL + keys + ACCESS_SESSION_SECRET
# apply supabase/migrations/*.sql to your Supabase project
npm install
npm run dev                       # http://localhost:3000
```

```bash
npm run typecheck                 # tsc --noEmit
npm run build                     # production build
```

## Project layout

```
src/app               routes, Server Actions, Route Handlers
src/components         UI primitives + book/access components
src/lib                env, supabase clients, auth, db queries, storage, Zod schemas
supabase/migrations    schema, RLS, storage buckets
```
