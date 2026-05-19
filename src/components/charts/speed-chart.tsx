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

const COLOR_A = "#60a5fa"
const COLOR_B = "#f97316"

export function SpeedChart({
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
      <ChartHeader compareMode={compareMode} primary={primaryLapNumber} compare={compareLapNumber} />
      <ResponsiveContainer width="100%" height={200}>
        {compareMode ? (
          <ComposedChart
            data={buildCompareRows(samples, compareSamples!)}
            margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
          >
            <XAxis
              dataKey="pct"
              type="number"
              domain={[0, 100]}
              tick={{ fontSize: 11 }}
              tickFormatter={(v: number) => `${v}%`}
              stroke="currentColor"
              opacity={0.4}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              stroke="currentColor"
              opacity={0.4}
              width={36}
              domain={["dataMin - 5", "dataMax + 5"]}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(v) => `${Number(v).toFixed(1)}% of lap`}
              formatter={(v, name) => [
                `${typeof v === "number" ? v.toFixed(1) : v} km/h`,
                name === "speedA" ? `Lap ${primaryLapNumber}` : `Lap ${compareLapNumber}`,
              ]}
            />
            <Line type="monotone" dataKey="speedA" stroke={COLOR_A} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="speedB" stroke={COLOR_B} strokeWidth={2} strokeDasharray="5 3" dot={false} isAnimationActive={false} />
          </ComposedChart>
        ) : (
          <AreaChart
            data={prepareRows(samples)}
            margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
          >
            <defs>
              <linearGradient id="speed-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLOR_A} stopOpacity={0.6} />
                <stop offset="100%" stopColor={COLOR_A} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="tSec"
              type="number"
              domain={["dataMin", "dataMax"]}
              tick={{ fontSize: 11 }}
              tickFormatter={(v: number) => `${v.toFixed(0)}s`}
              stroke="currentColor"
              opacity={0.4}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              stroke="currentColor"
              opacity={0.4}
              width={36}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(v) => `t=${Number(v).toFixed(2)}s`}
              formatter={(v) => [
                `${typeof v === "number" ? v.toFixed(1) : v} km/h`,
                "Speed",
              ]}
            />
            <Area
              type="monotone"
              dataKey="speed_kmh"
              stroke={COLOR_A}
              strokeWidth={2}
              fill="url(#speed-grad)"
              isAnimationActive={false}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

function ChartHeader({
  compareMode,
  primary,
  compare,
}: {
  compareMode: boolean
  primary?: number
  compare?: number
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-semibold">Speed</h3>
        <p className="text-muted-foreground text-xs">
          {compareMode
            ? "Two laps normalised to % of lap so you can see where time is gained/lost."
            : "km/h over the lap (X axis is seconds)."}
        </p>
      </div>
      {compareMode && (
        <Legend primary={primary} compare={compare} />
      )}
    </div>
  )
}

function Legend({ primary, compare }: { primary?: number; compare?: number }) {
  return (
    <div className="text-muted-foreground flex items-center gap-3 text-xs">
      <span className="flex items-center gap-1.5">
        <span className="inline-block size-2.5 rounded-full" style={{ background: COLOR_A }} />
        Lap {primary}
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className="inline-block h-0.5 w-3"
          style={{
            background:
              "repeating-linear-gradient(90deg," +
              COLOR_B +
              " 0 4px,transparent 4px 6px)",
          }}
        />
        Lap {compare}
      </span>
    </div>
  )
}
