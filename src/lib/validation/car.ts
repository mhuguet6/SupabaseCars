import { z } from "zod"

const currentYear = new Date().getFullYear()

// Empty strings come back from <input> elements. Treat them as null/undefined
// so optional fields don't trip "expected string" validation.
const optionalText = z
  .string()
  .max(120)
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : null))

export const carSchema = z.object({
  name: z.string().min(1, "Name is required").max(80, "Name is too long"),
  manufacturer: optionalText,
  model: z
    .string()
    .min(1, "Model is required")
    .max(80, "Model is too long")
    .transform((v) => v.trim()),
  year: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || v === "") return null
      const n = typeof v === "number" ? v : parseInt(v, 10)
      return Number.isFinite(n) ? n : null
    })
    .refine(
      (v) => v === null || (v >= 1900 && v <= currentYear + 1),
      `Year must be between 1900 and ${currentYear + 1}`
    ),
  notes: z
    .string()
    .max(1000, "Notes are too long")
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
})

export type CarInput = z.infer<typeof carSchema>
