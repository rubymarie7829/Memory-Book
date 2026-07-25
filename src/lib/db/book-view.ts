import "server-only";

import {
  getBookById,
  listSections,
  listTimelineEvents,
  getAttachmentsForOwners,
  getMediaAssets,
  signMediaUrl,
} from "@/lib/db/queries";
import type {
  MemoryBook,
  Section,
  TimelineEvent,
  MediaAsset,
} from "@/lib/db/database.types";

export type ResolvedMedia = MediaAsset & { url: string | null };

export type SectionView = Section & { media: ResolvedMedia[] };
export type TimelineEventView = TimelineEvent & { media: ResolvedMedia[] };

export type BookView = {
  book: MemoryBook;
  profileUrl: string | null;
  coverUrl: string | null;
  sections: SectionView[];
  timeline: TimelineEventView[];
};

/**
 * Assemble everything needed to render a book in one place: the book, its
 * sections and timeline, each with attached media resolved to short-lived
 * signed URLs. Batches media/attachment lookups to avoid N+1 queries.
 */
export async function getBookView(bookId: string): Promise<BookView | null> {
  const book = await getBookById(bookId);
  if (!book) return null;

  const [sections, timeline] = await Promise.all([
    listSections(bookId),
    listTimelineEvents(bookId),
  ]);

  const [sectionAttachments, eventAttachments] = await Promise.all([
    getAttachmentsForOwners("section", sections.map((s) => s.id)),
    getAttachmentsForOwners("timeline_event", timeline.map((e) => e.id)),
  ]);

  // One media fetch for everything on the page (including profile/cover).
  const mediaIds = new Set<string>();
  for (const a of [...sectionAttachments, ...eventAttachments]) mediaIds.add(a.media_id);
  if (book.profile_media_id) mediaIds.add(book.profile_media_id);
  if (book.cover_media_id) mediaIds.add(book.cover_media_id);

  const mediaMap = await getMediaAssets([...mediaIds]);

  // Sign every unique asset once.
  const signed = new Map<string, ResolvedMedia>();
  await Promise.all(
    [...mediaMap.values()].map(async (m) => {
      const url = await signMediaUrl(m.storage_bucket, m.storage_path);
      signed.set(m.id, { ...m, url });
    }),
  );

  const bySection = groupMedia(sectionAttachments, signed);
  const byEvent = groupMedia(eventAttachments, signed);

  return {
    book,
    profileUrl: book.profile_media_id ? signed.get(book.profile_media_id)?.url ?? null : null,
    coverUrl: book.cover_media_id ? signed.get(book.cover_media_id)?.url ?? null : null,
    sections: sections.map((s) => ({ ...s, media: bySection.get(s.id) ?? [] })),
    timeline: timeline.map((e) => ({ ...e, media: byEvent.get(e.id) ?? [] })),
  };
}

function groupMedia(
  attachments: { media_id: string; owner_id: string; position: number }[],
  signed: Map<string, ResolvedMedia>,
): Map<string, ResolvedMedia[]> {
  const out = new Map<string, ResolvedMedia[]>();
  for (const a of attachments) {
    const media = signed.get(a.media_id);
    if (!media) continue;
    const list = out.get(a.owner_id) ?? [];
    list.push(media);
    out.set(a.owner_id, list);
  }
  return out;
}
