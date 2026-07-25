import { z } from "zod";

/** A code the user types to unlock a book. Formatting is normalized later. */
export const redeemCodeSchema = z.object({
  bookId: z.string().uuid(),
  code: z.string().trim().min(4, "Enter your access code").max(64),
});

export type RedeemCodeInput = z.infer<typeof redeemCodeSchema>;
