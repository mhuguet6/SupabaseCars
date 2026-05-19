"use client"

import type { TelemetrySample } from "@/types/domain"

export type ChartRow = TelemetrySample & { tSec: number }

/**
 * Convert raw samples (with t_ms) into chart-friendly rows with tSec.
 * Optionally downsample to ~maxPoints by simple stride (keeps shape, drops
 * resolution). For most laps at 20 Hz this is plenty for visualisation.
 */
export function prepareRows(
  samples: TelemetrySample[],
  maxPoints = 600
): ChartRow[] {
  const stride = Math.max(1, Math.ceil(samples.length / maxPoints))
  const rows: ChartRow[] = []
  for (let i = 0; i < samples.length; i += stride) {
    const s = samples[i]
    rows.push({ ...s, tSec: Math.round(s.t_ms / 10) / 100 })
  }
  return rows
}

export const TOOLTIP_STYLE = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
}
