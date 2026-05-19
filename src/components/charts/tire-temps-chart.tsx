"use client"

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { prepareRows, TOOLTIP_STYLE } from "./telemetry-shared"
import type { TelemetrySample } from "@/types/domain"

const COLORS = {
  fl: "#60a5fa",
  fr: "#f97316",
  rl: "#a78bfa",
  rr: "#22c55e",
}

export function TireTempsChart({ samples }: { samples: TelemetrySample[] }) {
  const data = prepareRows(samples)

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Tire temperatures</h3>
        <p className="text-muted-foreground text-xs">
          FL / FR / RL / RR in °C. Working window is roughly 80–110°C.
        </p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart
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
            tick={{ fontSize: 11 }}
            tickFormatter={(v: number) => `${v.toFixed(0)}°`}
            stroke="currentColor"
            opacity={0.4}
            width={40}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(v) => `t=${Number(v).toFixed(2)}s`}
            formatter={(v, name) => [
              `${typeof v === "number" ? v.toFixed(1) : v}°C`,
              String(name).replace("tire_temp_", "").toUpperCase(),
            ]}
          />
          <Line type="monotone" dataKey="tire_temp_fl" stroke={COLORS.fl} strokeWidth={1.5} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="tire_temp_fr" stroke={COLORS.fr} strokeWidth={1.5} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="tire_temp_rl" stroke={COLORS.rl} strokeWidth={1.5} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="tire_temp_rr" stroke={COLORS.rr} strokeWidth={1.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
