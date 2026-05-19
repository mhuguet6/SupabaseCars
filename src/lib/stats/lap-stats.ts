import type { LapWithSectors } from "@/types/domain"

export type SessionStats = {
  validLapCount: number
  totalLapCount: number
  bestLapMs: number | null
  bestLapNumber: number | null
  averageLapMs: number | null
  lastLapMs: number | null
  lastLapDeltaMs: number | null
  /** Standard deviation of valid lap times in ms (lower is more consistent). */
  consistencyStdMs: number | null
  /**
   * Consistency as a percentage of the average — 100% means every lap matched
   * the average exactly. Calculated as (1 - stdDev/avg) * 100, clamped 0..100.
   */
  consistencyPct: number | null
  topSpeedKmh: number | null
  /** Sum of personal-best sector times. Null if no laps have all sectors. */
  theoreticalBestMs: number | null
  /** Personal best per sector index (1-based). */
  personalBestSectorsMs: Record<number, number>
}

/**
 * Pure function — given laps (with sectors), compute the rollup stats the
 * dashboard renders. Pure functions are easy to test and easy to reuse from
 * the client (e.g. for live optimistic updates).
 *
 * `expectedSectorCount` lets the caller pass the track's sector_count so
 * theoretical-best only registers when *every* sector has a personal best.
 * If omitted, the function infers from the max sector number it has seen.
 */
export function computeSessionStats(
  laps: LapWithSectors[],
  expectedSectorCount?: number
): SessionStats {
  const totalLapCount = laps.length
  const valid = laps.filter((l) => l.is_valid)
  const validLapCount = valid.length

  // Sort by lap_number ascending so "last" is the highest-numbered lap.
  const byLapNumber = [...laps].sort((a, b) => a.lap_number - b.lap_number)
  const last = byLapNumber[byLapNumber.length - 1] ?? null

  const bestLap = valid.reduce<LapWithSectors | null>(
    (acc, l) => (acc == null || l.lap_time_ms < acc.lap_time_ms ? l : acc),
    null
  )

  const averageLapMs =
    validLapCount === 0
      ? null
      : Math.round(
          valid.reduce((s, l) => s + l.lap_time_ms, 0) / validLapCount
        )

  let consistencyStdMs: number | null = null
  let consistencyPct: number | null = null
  if (averageLapMs != null && validLapCount >= 2) {
    const variance =
      valid.reduce(
        (s, l) => s + (l.lap_time_ms - averageLapMs) * (l.lap_time_ms - averageLapMs),
        0
      ) / validLapCount
    consistencyStdMs = Math.round(Math.sqrt(variance))
    consistencyPct = Math.max(
      0,
      Math.min(100, Math.round((1 - consistencyStdMs / averageLapMs) * 100))
    )
  }

  const topSpeedKmh = laps.reduce<number | null>((acc, l) => {
    const v = l.top_speed_kmh
    if (v == null) return acc
    return acc == null || v > acc ? v : acc
  }, null)

  const personalBestSectorsMs: Record<number, number> = {}
  for (const l of valid) {
    for (const s of l.sectors ?? []) {
      const cur = personalBestSectorsMs[s.sector_number]
      if (cur == null || s.sector_time_ms < cur) {
        personalBestSectorsMs[s.sector_number] = s.sector_time_ms
      }
    }
  }

  // Theoretical best = sum of personal-best sectors. Only meaningful if we
  // have a personal best for *every* expected sector.
  const seenSectorCount = Math.max(
    0,
    ...Object.keys(personalBestSectorsMs).map(Number)
  )
  const requiredSectors = expectedSectorCount ?? seenSectorCount
  let theoreticalBestMs: number | null = null
  if (requiredSectors > 0) {
    let sum = 0
    let complete = true
    for (let i = 1; i <= requiredSectors; i++) {
      const pb = personalBestSectorsMs[i]
      if (pb == null) {
        complete = false
        break
      }
      sum += pb
    }
    if (complete) theoreticalBestMs = sum
  }

  return {
    validLapCount,
    totalLapCount,
    bestLapMs: bestLap?.lap_time_ms ?? null,
    bestLapNumber: bestLap?.lap_number ?? null,
    averageLapMs,
    lastLapMs: last?.lap_time_ms ?? null,
    lastLapDeltaMs:
      last && bestLap ? last.lap_time_ms - bestLap.lap_time_ms : null,
    consistencyStdMs,
    consistencyPct,
    topSpeedKmh,
    theoreticalBestMs,
    personalBestSectorsMs,
  }
}
