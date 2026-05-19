import { z } from "zod"

export const profileSchema = z.object({
  display_name: z
    .string()
    .min(1, "Display name is required")
    .max(60, "Display name is too long"),
})

export type ProfileInput = z.infer<typeof profileSchema>
