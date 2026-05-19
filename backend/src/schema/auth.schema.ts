import { z } from "zod";

// define forbidden names
const FORBIDDEN_NAMES = [
  "owner",
  "admin",
  "administrator",
  "sup",
  "support",
  "mod",
  "moderator",
  "root",
  "system",
];

export const AuthSchema = z.object({
  // validate email
  email: z.string().trim().toLowerCase().pipe(z.email("invalid email format")),

  // validate username
  username: z
    .string()
    .trim()
    .min(3, "username must be at least 3 characters")
    .max(20, "username too long")
    // allow letters, numbers, -, and _ only
    .regex(/^[a-zA-Z0-9-_]+$/, "only letters, numbers, - and _ are allowed")
    // val is the username input so its a for loop function kinda thing to check for every string in the array
    .refine((val) => !FORBIDDEN_NAMES.includes(val.toLowerCase()), {
      message: "username is reserved",
    }),

  // validate password strength
  password: z
    .string()
    .trim()
    .min(8, "password must be at least 8 characters long")
    .max(64, "password can only be 64 characters long")
    .regex(/[A-Z]/, "must contain at least one uppercase letter")
    .regex(/[a-z]/, "must contain at least one lowercase letter")
    .regex(/[0-9]/, "must contain at least one number")
    .regex(/[^a-zA-Z0-9]/, "must contain at least one special character"),

  // for login therefor only check for bomb and min
  LoginPasswordSchema: z.string().min(3, "doesnt fit password schema").max(64),
});
