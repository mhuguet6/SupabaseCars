import { z } from "zod"
import { SESSION_TYPES, WEATHERS } from "@/types/domain"

const uuid = z.string().uuid()
const optionalUuid = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  uuid.nullable()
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

const optionalNotes = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return null
    if (typeof v !== "string") return v
    const t = v.trim()
    return t.length > 0 ? t : null
  },
  z.string().max(1000, "Notes are too long").nullable()
)

export const sessionSchema = z.object({
  car_id: uuid,
  track_id: uuid,
  tire_compound_id: optionalUuid,
  session_type: z.enum(SESSION_TYPES),
  weather: z.enum(WEATHERS),
  track_temp_c: optionalIntInRange(-20, 80, "Track temp"),
  air_temp_c: optionalIntInRange(-20, 60, "Air temp"),
  notes: optionalNotes,
})

export type SessionInput = z.infer<typeof sessionSchema>
