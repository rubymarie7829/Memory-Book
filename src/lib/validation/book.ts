import { z } from "zod";

/** Shared: an optional date string ("" -> undefined). */
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Invalid date")
  .transform((v) => (v === "" ? undefined : v))
  .optional();

export const createBookSchema = z
  .object({
    fullName: z.string().trim().min(1, "Name is required").max(200),
    ownerEmail: z.string().trim().email("A valid email is required"),
    birthDate: optionalDate,
    deathDate: optionalDate,
    shortBio: z.string().trim().max(500).optional(),
  })
  .refine(
    (d) => !d.birthDate || !d.deathDate || d.deathDate >= d.birthDate,
    { message: "Death date cannot be before birth date", path: ["deathDate"] },
  );

export const updateBookSchema = z
  .object({
    fullName: z.string().trim().min(1).max(200).optional(),
    birthDate: optionalDate,
    deathDate: optionalDate,
    shortBio: z.string().trim().max(500).optional(),
    longBio: z.string().trim().max(20000).optional(),
    status: z.enum(["draft", "active", "archived"]).optional(),
    isPublic: z.boolean().optional(),
  })
  .refine(
    (d) => !d.birthDate || !d.deathDate || d.deathDate >= d.birthDate,
    { message: "Death date cannot be before birth date", path: ["deathDate"] },
  );

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
