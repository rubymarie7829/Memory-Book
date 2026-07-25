import { z } from "zod";

const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Invalid date")
  .transform((v) => (v === "" ? undefined : v))
  .optional();

export const createTimelineEventSchema = z
  .object({
    bookId: z.string().uuid(),
    title: z.string().trim().min(1, "Title is required").max(200),
    description: z.string().trim().max(5000).optional(),
    eventDate: optionalDate,
    eventEndDate: optionalDate,
    precision: z.enum(["day", "month", "year", "approx"]).default("day"),
  })
  .refine(
    (d) => !d.eventDate || !d.eventEndDate || d.eventEndDate >= d.eventDate,
    { message: "End date cannot be before start date", path: ["eventEndDate"] },
  );

export const updateTimelineEventSchema = createTimelineEventSchema
  .innerType()
  .partial()
  .extend({ id: z.string().uuid() });

export type CreateTimelineEventInput = z.infer<typeof createTimelineEventSchema>;
export type UpdateTimelineEventInput = z.infer<typeof updateTimelineEventSchema>;
