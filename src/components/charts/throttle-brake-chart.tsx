"use client"

import {
  Area,
  AreaChart,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { prepareRows, TOOLTIP_STYLE } from "./telemetry-shared"
import { buildCompareRows } from "@/lib/telemetry/compare"
import type { TelemetrySample } from "@/types/domain"

const THROTTLE = "#22c55e"
const BRAKE = "#ef4444"

export function ThrottleBrakeChart({
  samples,
  compareSamples,
  primaryLapNumber,
  compareLapNumber,
}: {
  samples: TelemetrySample[]
  compareSamples?: TelemetrySample[] | null
  primaryLapNumber?: number
  compareLapNumber?: number
}) {
  const compareMode = !!(compareSamples && compareSamples.length > 0)

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Throttle / Brake</h3>
          <p className="text-muted-foreground text-xs">
            {compareMode
              ? `Solid = Lap ${primaryLapNumber}, dashed = Lap ${compareLapNumber}.`
              : "Throttle (green) and brake (red) as % — never overlap."}
          </p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        {compareMode ? (
          <ComposedChart
            data={buildCompareRows(samples, compareSamples!)}
            margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
          >
            <XAxis dataKey="pct" type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${v}%`} stroke="currentColor" opacity={0.4} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${v}%`} stroke="currentColor" opacity={0.4} width={36} />
            <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(v) => `${Number(v).toFixed(1)}%`} formatter={(v, name) => [`${v}%`, String(name)]} />
            <Line type="stepAfter" dataKey="throttleA" stroke={THROTTLE} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="stepAfter" dataKey="brakeA" stroke={BRAKE} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="stepAfter" dataKey="throttleB" stroke={THROTTLE} strokeDasharray="4 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="stepAfter" dataKey="brakeB" stroke={BRAKE} strokeDasharray="4 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </ComposedChart>
        ) : (
          <AreaChart
            data={prepareRows(samples)}
            margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
          >
            <XAxis dataKey="tSec" type="number" domain={["dataMin", "dataMax"]} tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${v.toFixed(0)}s`} stroke="currentColor" opacity={0.4} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${v}%`} stroke="currentColor" opacity={0.4} width={36} />
            <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(v) => `t=${Number(v).toFixed(2)}s`} formatter={(v, name) => [`${v}%`, name === "throttle_pct" ? "Throttle" : "Brake"]} />
            <Area type="stepAfter" dataKey="throttle_pct" stroke={THROTTLE} fill={THROTTLE} fillOpacity={0.35} strokeWidth={1.5} isAnimationActive={false} />
            <Area type="stepAfter" dataKey="brake_pct" stroke={BRAKE} fill={BRAKE} fillOpacity={0.35} strokeWidth={1.5} isAnimationActive={false} />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
