import type { TelemetrySample } from "@/types/domain"

/**
 * Resample a lap's telemetry to N evenly-spaced "lap progress" buckets
 * (0..100%). This lets two laps of different durations be plotted on the
 * same X axis (% of lap) and compared like-for-like.
 *
 * Returns N+1 rows. For each row we pick the sample closest to that pct.
 */
export function resampleByProgress(
  samples: TelemetrySample[],
  bucketCount = 500
): (TelemetrySample & { pct: number })[] {
  if (samples.length === 0) return []

  const sorted = [...samples].sort((a, b) => a.t_ms - b.t_ms)
  const totalMs = sorted[sorted.length - 1].t_ms || 1

  const out: (TelemetrySample & { pct: number })[] = []
  let cursor = 0
  for (let i = 0; i <= bucketCount; i++) {
    const pct = i / bucketCount
    const targetMs = pct * totalMs
    // Advance cursor to the sample at or just past targetMs.
    while (
      cursor < sorted.length - 1 &&
      sorted[cursor + 1].t_ms <= targetMs
    ) {
      cursor++
    }
    out.push({ ...sorted[cursor], pct: pct * 100 })
  }
  return out
}

/**
 * Merge two laps' resampled traces into one row array suitable for Recharts.
 * Each row has `pct` plus `<channel>A` / `<channel>B` columns for every
 * numeric channel we plot.
 */
export type CompareRow = {
  pct: number
  speedA: number | null
  speedB: number | null
  throttleA: number | null
  throttleB: number | null
  brakeA: number | null
  brakeB: number | null
  rpmA: number | null
  rpmB: number | null
  gearA: number | null
  gearB: number | null
  tireFlA: number | null
  tireFlB: number | null
  tireFrA: number | null
  tireFrB: number | null
  tireRlA: number | null
  tireRlB: number | null
  tireRrA: number | null
  tireRrB: number | null
}

export function buildCompareRows(
  samplesA: TelemetrySample[],
  samplesB: TelemetrySample[],
  bucketCount = 500
): CompareRow[] {
  const a = resampleByProgress(samplesA, bucketCount)
  const b = resampleByProgress(samplesB, bucketCount)
  const len = Math.max(a.length, b.length)
  const rows: CompareRow[] = []
  for (let i = 0; i < len; i++) {
    const ai = a[i]
    const bi = b[i]
    rows.push({
      pct: ai?.pct ?? bi?.pct ?? 0,
      speedA: ai?.speed_kmh ?? null,
      speedB: bi?.speed_kmh ?? null,
      throttleA: ai?.throttle_pct ?? null,
      throttleB: bi?.throttle_pct ?? null,
      brakeA: ai?.brake_pct ?? null,
      brakeB: bi?.brake_pct ?? null,
      rpmA: ai?.rpm ?? null,
      rpmB: bi?.rpm ?? null,
      gearA: ai?.gear ?? null,
      gearB: bi?.gear ?? null,
      tireFlA: ai?.tire_temp_fl ?? null,
      tireFlB: bi?.tire_temp_fl ?? null,
      tireFrA: ai?.tire_temp_fr ?? null,
      tireFrB: bi?.tire_temp_fr ?? null,
      tireRlA: ai?.tire_temp_rl ?? null,
      tireRlB: bi?.tire_temp_rl ?? null,
      tireRrA: ai?.tire_temp_rr ?? null,
      tireRrB: bi?.tire_temp_rr ?? null,
    })
  }
  return rows
}
