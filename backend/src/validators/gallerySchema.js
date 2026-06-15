// server/src/validators/gallerySchema.js
import { z } from "zod";

export const sportUploadSchema = z.object({
  category: z.enum(["basketball", "pickleball", "taekwondo"], {
    errorMap: () => ({
      message: "category must be one of: basketball, pickleball, taekwondo",
    }),
  }),
});

export const eventUploadSchema = z.object({
  event_at: z
    .string({ required_error: "event_at is required" })
    .datetime({ offset: true, message: "event_at must be a valid ISO 8601 datetime with timezone offset" })
    .refine((val) => new Date(val) > new Date(), {
      message: "event_at must be a future datetime",
    }),
});