import { z } from "zod";

export const MDschema = z.object({
  expires_at: z.coerce
    .date()
    .min(new Date(), { message: "expiry date must be in the future" })
    .nullish(), // lets null and undefined pass but in the end if the var isnt true so exist its truned into null
});
