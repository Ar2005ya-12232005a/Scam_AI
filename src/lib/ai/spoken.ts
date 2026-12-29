import { z } from "zod";

/** A finished conversation, as the browser sends it. */
export const spokenSchema = z.array(z.object({
  from: z.enum(["caller", "user"]),
  text: z.string().max(500),
  stepId: z.string().max(40).optional(),
})).max(80);
