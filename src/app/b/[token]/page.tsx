import { notFound, redirect } from "next/navigation";

import { getBookByShareToken } from "@/lib/db/queries";
import { grantAccess } from "@/lib/auth/session";

/**
 * Secure share link. The token is an unguessable UUID stored on the book.
 * Visiting it grants VIEWER access and forwards to the book. Editing still
 * requires the separate edit code — the link never confers write access.
 */
export default async function ShareTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const book = await getBookByShareToken(token);
  if (!book) notFound();

  await grantAccess(book.id, "viewer");
  redirect(`/book/${book.id}`);
}
