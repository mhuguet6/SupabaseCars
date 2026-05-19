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
import type { TelemetrySample } from "@/types/domain"

export function RpmGearChart({ samples }: { samples: TelemetrySample[] }) {
  const data = prepareRows(samples)

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">RPM / Gear</h3>
        <p className="text-muted-foreground text-xs">
          RPM line (left axis), gear step (right axis).
        </p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <ComposedChart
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
            yAxisId="rpm"
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            opacity={0.4}
            width={48}
          />
          <YAxis
            yAxisId="gear"
            orientation="right"
            domain={[0, 8]}
            ticks={[1, 2, 3, 4, 5, 6, 7, 8]}
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            opacity={0.4}
            width={24}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(v) => `t=${Number(v).toFixed(2)}s`}
            formatter={(v, name) => [
              v,
              name === "rpm" ? "RPM" : "Gear",
            ]}
          />
          <Line
            yAxisId="rpm"
            type="monotone"
            dataKey="rpm"
            stroke="#f97316"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            yAxisId="gear"
            type="stepAfter"
            dataKey="gear"
            stroke="#a78bfa"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
