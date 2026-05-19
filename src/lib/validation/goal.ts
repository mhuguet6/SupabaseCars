import { z } from "zod"
import { parseLapTime } from "@/lib/format"

const timeMs = z.preprocess(
  (v) => {
    if (typeof v === "number") return Number.isFinite(v) ? v : null
    if (typeof v === "string") return parseLapTime(v)
    return null
  },
  z
    .number()
    .int()
    .positive("Target time must be positive")
    .max(60 * 60 * 1000, "Target time too large")
)

export const goalSchema = z.object({
  car_id: z.string().uuid(),
  track_id: z.string().uuid(),
  target_lap_time_ms: timeMs,
})

export type GoalInput = z.infer<typeof goalSchema>
