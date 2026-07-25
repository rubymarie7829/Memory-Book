import { notFound, redirect } from "next/navigation";

import { getBookById, listSections, listTimelineEvents } from "@/lib/db/queries";
import { hasAccess } from "@/lib/auth/session";
import { BookEditor } from "@/components/book/book-editor";

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;

  // Editors only. Viewers are bounced to the read view (which shows the gate
  // if they somehow lack any access).
  if (!(await hasAccess(bookId, "editor"))) {
    redirect(`/book/${bookId}`);
  }

  const book = await getBookById(bookId);
  if (!book) notFound();

  const [sections, timeline] = await Promise.all([
    listSections(bookId),
    listTimelineEvents(bookId),
  ]);

  return <BookEditor book={book} sections={sections} timeline={timeline} />;
}
