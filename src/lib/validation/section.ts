import { z } from "zod";

/**
 * Rich-text content is a portable document tree (ProseMirror/TipTap-shaped).
 * We validate the envelope, not the full node grammar — the editor owns that,
 * and keeping this loose means swapping editors never breaks stored data.
 */
export const richTextSchema = z
  .object({
    type: z.string(),
    content: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const createSectionSchema = z.object({
  bookId: z.string().uuid(),
  title: z.string().trim().min(1, "Title is required").max(200),
  kind: z.string().trim().max(50).default("custom"),
});

export const updateSectionSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  content: richTextSchema.optional(),
  isVisible: z.boolean().optional(),
});

/** Reordering sends the full ordered list of section ids. */
export const reorderSectionsSchema = z.object({
  bookId: z.string().uuid(),
  orderedIds: z.array(z.string().uuid()).min(1),
});

export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
export type ReorderSectionsInput = z.infer<typeof reorderSectionsSchema>;
