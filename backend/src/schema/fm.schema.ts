import { z } from "zod";

export const FileNameSchema = z
  .string()
  .min(3, "file name to short") // min 1 char + . + min 1 char file extnsion
  .max(255, "file name too long")
  .regex(
    /^[a-zA-Z0-9 _-]+(\.[a-zA-Z0-9]+)$/,
    "invalid characters or invalid file format",
  );
