import Link from "next/link";
import { notFound } from "next/navigation";

import { getBookById } from "@/lib/db/queries";
import { getBookView } from "@/lib/db/book-view";
import { accessFor } from "@/lib/auth/session";
import { CodeGate } from "@/components/access/code-gate";
import { BookHeader } from "@/components/book/book-header";
import { SectionList } from "@/components/book/section-list";
import { Timeline } from "@/components/book/timeline";
import { Button } from "@/components/ui/button";

export default async function BookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;

  const role = await accessFor(bookId);
  if (!role) {
    // Fetch just the name for the gate; no content is exposed without access.
    const book = await getBookById(bookId);
    if (!book) notFound();
    return <CodeGate bookId={bookId} bookName={book.full_name} />;
  }

  const view = await getBookView(bookId);
  if (!view) notFound();

  const canEdit = role === "editor";

  return (
    <div className="pb-24">
      <BookHeader book={view.book} profileUrl={view.profileUrl} coverUrl={view.coverUrl} />

      <div className="mx-auto max-w-3xl px-6">
        {canEdit && (
          <div className="mt-6 flex justify-end">
            <Link href={`/book/${bookId}/edit`}>
              <Button variant="secondary">Edit this MemoryBook</Button>
            </Link>
          </div>
        )}

        {view.book.long_bio && (
          <section className="mt-10">
            <h2 className="font-serif text-2xl">Life story</h2>
            <p className="mt-3 whitespace-pre-line text-[var(--color-ink)]">
              {view.book.long_bio}
            </p>
          </section>
        )}

        <div className="mt-14">
          <SectionList sections={view.sections} />
        </div>

        {view.timeline.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 font-serif text-2xl">Timeline</h2>
            <Timeline events={view.timeline} />
          </section>
        )}
      </div>
    </div>
  );
}
