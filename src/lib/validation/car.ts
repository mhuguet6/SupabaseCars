import { z } from "zod"
import { DRIVETRAINS } from "@/types/domain"

const currentYear = new Date().getFullYear()

// IMPORTANT: this schema is validated TWICE — once by zodResolver on the
// client (transforming "" → null), then again by the server action on the
// transformed data. So every optional field has to accept BOTH the raw form
// input (string | "" | undefined) AND the already-transformed value
// (string | null). Using preprocess collapses both shapes into one before
// the real validator runs.

const optionalText = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return null
    if (typeof v !== "string") return v
    const trimmed = v.trim()
    return trimmed.length > 0 ? trimmed : null
  },
  z.string().max(120).nullable()
)

const optionalNotes = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return null
    if (typeof v !== "string") return v
    const trimmed = v.trim()
    return trimmed.length > 0 ? trimmed : null
  },
  z.string().max(1000, "Notes are too long").nullable()
)

function optionalIntInRange(min: number, max: number, label: string) {
  return z.preprocess(
    (v) => {
      if (v === null || v === undefined || v === "") return null
      if (typeof v === "number") return Number.isFinite(v) ? v : null
      if (typeof v === "string") {
        const n = parseInt(v, 10)
        return Number.isFinite(n) ? n : null
      }
      return null
    },
    z
      .number()
      .int()
      .min(min, `${label} must be between ${min} and ${max}`)
      .max(max, `${label} must be between ${min} and ${max}`)
      .nullable()
  )
}

const optionalDrivetrain = z.preprocess(
  (v) => {
    if (v === null || v === undefined || v === "") return null
    return v
  },
  z.enum(DRIVETRAINS).nullable()
)

export const carSchema = z.object({
  name: z.string().min(1, "Name is required").max(80, "Name is too long"),
  manufacturer: optionalText,
  model: z
    .string()
    .min(1, "Model is required")
    .max(80, "Model is too long")
    .transform((v) => v.trim()),
  year: optionalIntInRange(1900, currentYear + 1, "Year"),
  color: optionalText,
  category: optionalText,
  drivetrain: optionalDrivetrain,
  power_hp: optionalIntInRange(1, 5000, "Power"),
  weight_kg: optionalIntInRange(100, 10000, "Weight"),
  notes: optionalNotes,
})

export type CarInput = z.infer<typeof carSchema>
