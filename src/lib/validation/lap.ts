import { z } from "zod"
import { parseLapTime } from "@/lib/format"

// Accept either a string (from text input, parsed via parseLapTime) or a
// number already in milliseconds (from the server's own re-parse).
const timeMs = z.preprocess(
  (v) => {
    if (typeof v === "number") return Number.isFinite(v) ? v : null
    if (typeof v === "string") return parseLapTime(v)
    return null
  },
  z.number().int().positive("Time must be positive")
)

const optionalTimeMs = z.preprocess(
  (v) => {
    if (v === null || v === undefined || v === "") return null
    if (typeof v === "number") return Number.isFinite(v) ? v : null
    if (typeof v === "string") return parseLapTime(v)
    return null
  },
  z.number().int().positive().nullable()
)

const optionalSpeed = z.preprocess(
  (v) => {
    if (v === null || v === undefined || v === "") return null
    if (typeof v === "number") return Number.isFinite(v) ? v : null
    if (typeof v === "string") {
      const n = parseFloat(v.replace(",", "."))
      return Number.isFinite(n) ? n : null
    }
    return null
  },
  z.number().positive().max(600).nullable()
)

export const lapSchema = z.object({
  session_id: z.string().uuid(),
  lap_time_ms: timeMs,
  top_speed_kmh: optionalSpeed,
  sectors: z.array(optionalTimeMs).max(5),
  is_valid: z.boolean().optional().default(true),
})

export type LapInput = z.infer<typeof lapSchema>
