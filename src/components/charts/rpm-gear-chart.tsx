"use client"

import {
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

const RPM_A = "#f97316"
const RPM_B = "#60a5fa"
const GEAR_A = "#a78bfa"
const GEAR_B = "#22c55e"

export function RpmGearChart({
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
      <div className="mb-3">
        <h3 className="text-sm font-semibold">RPM / Gear</h3>
        <p className="text-muted-foreground text-xs">
          {compareMode
            ? `Solid = Lap ${primaryLapNumber}, dashed = Lap ${compareLapNumber}.`
            : "RPM line (left axis), gear step (right axis)."}
        </p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <ComposedChart
          data={
            (compareMode
              ? buildCompareRows(samples, compareSamples!)
              : prepareRows(samples)) as never
          }
          margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
        >
          <XAxis
            dataKey={compareMode ? "pct" : "tSec"}
            type="number"
            domain={compareMode ? [0, 100] : ["dataMin", "dataMax"]}
            tick={{ fontSize: 11 }}
            tickFormatter={(v: number) =>
              compareMode ? `${v}%` : `${v.toFixed(0)}s`
            }
            stroke="currentColor"
            opacity={0.4}
          />
          <YAxis
            yAxisId="rpm"
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            opacity={0.4}
            width={48}
            domain={["dataMin - 200", "dataMax + 200"]}
            allowDecimals={false}
          />
          <YAxis yAxisId="gear" orientation="right" domain={[0, 8]} ticks={[1, 2, 3, 4, 5, 6, 7, 8]} tick={{ fontSize: 11 }} stroke="currentColor" opacity={0.4} width={24} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(v) => compareMode ? `${Number(v).toFixed(1)}%` : `t=${Number(v).toFixed(2)}s`} />
          {compareMode ? (
            <>
              <Line yAxisId="rpm" type="monotone" dataKey="rpmA" stroke={RPM_A} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line yAxisId="rpm" type="monotone" dataKey="rpmB" stroke={RPM_B} strokeDasharray="4 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line yAxisId="gear" type="stepAfter" dataKey="gearA" stroke={GEAR_A} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line yAxisId="gear" type="stepAfter" dataKey="gearB" stroke={GEAR_B} strokeDasharray="4 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </>
          ) : (
            <>
              <Line yAxisId="rpm" type="monotone" dataKey="rpm" stroke={RPM_A} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line yAxisId="gear" type="stepAfter" dataKey="gear" stroke={GEAR_A} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
