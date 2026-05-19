import { z } from "zod";

export const MDschema = z.object({
  // check for expiry date format
  expires_at: z.coerce
    .date()
    .min(new Date(), { message: "expiry date must be in the future" })
    .nullish(), // lets null and undefined pass but in the end if the var isnt true so exist its truned into null

  // validate item name schema (create file and folder name and for renaming file or folder name)
  name: z
    .string()
    .trim()
    .min(1, "Name cannot be empty")
    .max(80, "Name too long (max 80 chars)")
    // This regex bans characters that break file systems: \ / : * ? " < > |
    .regex(/^[^\\/:*?"<>|]+$/, "Name contains invalid characters")
    // prevents names like "." or ".." which are system reserved
    .refine((val) => val !== "." && val !== "..", {
      message: "Invalid name",
    }),
  positiveNumber: z.coerce.number().min(0, "number must be 0 or greater"),

  fileContent: z
    .string()
    .min(0)
    .trim()
    .max(50000, {
      message: "note content is too large (max 50'000 characters).",
    })
    .nullable(), // allow null
});

export const sortOrderInputSchema = z.object({
  type: z.enum(["file", "folder"]),

  updates: z
    .array(
      z.object({
        id: z.uuid("invalid uuid format"),
        sort_order: z.number().min(0, "sort_order negative or invalid"),
      }),
    )
    .length(2, "you must provide exactly 2 items to swap"),
});
