import { z } from "zod";

export const updateUserSchema = z.object({
  body: z.object({
    userId: z.string().uuid("Invalid user ID format"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email("invalid email format")),
  }),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>["body"];
