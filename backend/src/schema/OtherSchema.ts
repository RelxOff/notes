import { z } from "zod";

export const IdSchema = z
  .string()
  .uuid("invalid ID format")
  .refine((val) => !val.startsWith(":"), "IDs cannot start with :");

export const ParentIdSchema = IdSchema.nullable(); // parent ids can be null --> root
