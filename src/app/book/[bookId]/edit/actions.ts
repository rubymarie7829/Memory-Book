"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { hasAccess } from "@/lib/auth/session";
import { updateBookSchema } from "@/lib/validation/book";
import { createSectionSchema, reorderSectionsSchema } from "@/lib/validation/section";
import { createTimelineEventSchema } from "@/lib/validation/timeline";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Every mutating action re-checks editor access server-side. Never trust the UI. */
async function requireEditor(bookId: string): Promise<void> {
  if (!(await hasAccess(bookId, "editor"))) {
    throw new Error("Not authorized to edit this MemoryBook.");
  }
}

export async function updateBook(bookId: string, formData: FormData): Promise<ActionResult> {
  await requireEditor(bookId);
  const parsed = updateBookSchema.safeParse({
    fullName: formData.get("fullName") ?? undefined,
    shortBio: formData.get("shortBio") ?? undefined,
    longBio: formData.get("longBio") ?? undefined,
    birthDate: formData.get("birthDate") ?? "",
    deathDate: formData.get("deathDate") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const d = parsed.data;

  const db = createAdminClient();
  const { error } = await db
    .from("memory_books")
    .update({
      full_name: d.fullName,
      short_bio: d.shortBio,
      long_bio: d.longBio,
      birth_date: d.birthDate ?? null,
      death_date: d.deathDate ?? null,
    })
    .eq("id", bookId);
  if (error) return { ok: false, error: "Could not save changes." };

  revalidatePath(`/book/${bookId}`);
  revalidatePath(`/book/${bookId}/edit`);
  return { ok: true };
}

export async function addSection(bookId: string, formData: FormData): Promise<ActionResult> {
  await requireEditor(bookId);
  const parsed = createSectionSchema.safeParse({
    bookId,
    title: formData.get("title"),
    kind: formData.get("kind") ?? "custom",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const db = createAdminClient();
  // New sections go last: max(position) + 1.
  const { data: last } = await db
    .from("sections")
    .select("position")
    .eq("book_id", bookId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextPosition = (last?.position ?? -1) + 1;

  const { error } = await db.from("sections").insert({
    book_id: bookId,
    title: parsed.data.title,
    kind: parsed.data.kind,
    position: nextPosition,
  });
  if (error) return { ok: false, error: "Could not add section." };

  revalidatePath(`/book/${bookId}/edit`);
  return { ok: true };
}

export async function reorderSections(
  bookId: string,
  orderedIds: string[],
): Promise<ActionResult> {
  await requireEditor(bookId);
  const parsed = reorderSectionsSchema.safeParse({ bookId, orderedIds });
  if (!parsed.success) return { ok: false, error: "Invalid ordering." };

  const db = createAdminClient();
  // Persist new positions. For large lists prefer a single RPC; fine for MVP.
  await Promise.all(
    parsed.data.orderedIds.map((id, index) =>
      db.from("sections").update({ position: index }).eq("id", id).eq("book_id", bookId),
    ),
  );

  revalidatePath(`/book/${bookId}`);
  revalidatePath(`/book/${bookId}/edit`);
  return { ok: true };
}

export async function addTimelineEvent(
  bookId: string,
  formData: FormData,
): Promise<ActionResult> {
  await requireEditor(bookId);
  const parsed = createTimelineEventSchema.safeParse({
    bookId,
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    eventDate: formData.get("eventDate") ?? "",
    precision: formData.get("precision") ?? "day",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const d = parsed.data;

  const db = createAdminClient();
  const { error } = await db.from("timeline_events").insert({
    book_id: bookId,
    title: d.title,
    description: d.description,
    event_date: d.eventDate ?? null,
    precision: d.precision,
  });
  if (error) return { ok: false, error: "Could not add event." };

  revalidatePath(`/book/${bookId}`);
  revalidatePath(`/book/${bookId}/edit`);
  return { ok: true };
}
