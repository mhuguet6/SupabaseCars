import { CheckCircle2, Target } from "lucide-react"

import { formatLapTime, formatGap } from "@/lib/format"

export function GoalBadge({
  targetMs,
  bestLapMs,
  bestLapNumber,
}: {
  targetMs: number
  bestLapMs: number | null
  bestLapNumber: number | null
}) {
  if (bestLapMs == null) {
    return (
      <span className="bg-muted text-muted-foreground inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs">
        <Target className="size-3" />
        Goal: {formatLapTime(targetMs, { alwaysMinutes: true })}
      </span>
    )
  }
  const delta = bestLapMs - targetMs
  const hit = delta <= 0
  if (hit) {
    return (
      <span className="bg-green-500/15 text-green-400 inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs">
        <CheckCircle2 className="size-3" />
        Goal hit on Lap {bestLapNumber} ({formatLapTime(bestLapMs, {
          alwaysMinutes: true,
        })}{" "}
        · {formatGap(delta)} vs target)
      </span>
    )
  }
  return (
    <span className="bg-violet-500/15 text-violet-400 inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs">
      <Target className="size-3" />
      {formatGap(delta)} from goal of{" "}
      {formatLapTime(targetMs, { alwaysMinutes: true })}
    </span>
  )
}
