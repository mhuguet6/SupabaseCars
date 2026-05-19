"use client"

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { prepareRows, TOOLTIP_STYLE } from "./telemetry-shared"
import type { TelemetrySample } from "@/types/domain"

export function ThrottleBrakeChart({
  samples,
}: {
  samples: TelemetrySample[]
}) {
  const data = prepareRows(samples)

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Throttle / Brake</h3>
        <p className="text-muted-foreground text-xs">
          Throttle (green) and brake (red) as % — never overlap.
        </p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
        >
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
            domain={[0, 100]}
            tick={{ fontSize: 11 }}
            tickFormatter={(v: number) => `${v}%`}
            stroke="currentColor"
            opacity={0.4}
            width={36}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(v) => `t=${Number(v).toFixed(2)}s`}
            formatter={(v, name) => [
              `${v}%`,
              name === "throttle_pct" ? "Throttle" : "Brake",
            ]}
          />
          <Area
            type="stepAfter"
            dataKey="throttle_pct"
            stroke="#22c55e"
            fill="#22c55e"
            fillOpacity={0.35}
            strokeWidth={1.5}
            isAnimationActive={false}
          />
          <Area
            type="stepAfter"
            dataKey="brake_pct"
            stroke="#ef4444"
            fill="#ef4444"
            fillOpacity={0.35}
            strokeWidth={1.5}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
