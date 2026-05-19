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

export function SpeedChart({ samples }: { samples: TelemetrySample[] }) {
  const data = prepareRows(samples)

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Speed</h3>
        <p className="text-muted-foreground text-xs">
          km/h over the lap (X axis is seconds).
        </p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 4, left: 4 }}
        >
          <defs>
            <linearGradient id="speed-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.6} />
              <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.05} />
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
            tickFormatter={(v: number) => `${v}`}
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
            stroke="#60a5fa"
            strokeWidth={2}
            fill="url(#speed-grad)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
