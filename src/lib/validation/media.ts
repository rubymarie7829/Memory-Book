import { z } from "zod";

/**
 * Step 1 of a direct-to-Storage upload: the client asks the server for a
 * signed upload URL, describing the file. The server creates the media_assets
 * row + signed URL; the client PUTs bytes straight to Storage (never through
 * a Server Action), then confirms.
 */
export const requestUploadSchema = z.object({
  bookId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(150),
  sizeBytes: z.number().int().positive().max(524_288_000), // 500 MB
});

export const confirmUploadSchema = z.object({
  mediaId: z.string().uuid(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  durationSeconds: z.number().positive().optional(),
  caption: z.string().trim().max(1000).optional(),
  altText: z.string().trim().max(1000).optional(),
});

/** Attach an existing media asset to a section or timeline event. */
export const attachMediaSchema = z.object({
  mediaId: z.string().uuid(),
  ownerType: z.enum(["section", "timeline_event"]),
  ownerId: z.string().uuid(),
  position: z.number().int().min(0).default(0),
});

export type RequestUploadInput = z.infer<typeof requestUploadSchema>;
export type ConfirmUploadInput = z.infer<typeof confirmUploadSchema>;
export type AttachMediaInput = z.infer<typeof attachMediaSchema>;
