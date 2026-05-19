"use client"

import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { LapWithSectors } from "@/types/domain"
import { formatLapTime } from "@/lib/format"

export function LapProgressionChart({
  laps,
  bestLapMs,
}: {
  laps: LapWithSectors[]
  bestLapMs: number | null
}) {
  if (laps.length === 0) return null

  const data = [...laps]
    .sort((a, b) => a.lap_number - b.lap_number)
    .map((l) => ({
      lap: l.lap_number,
      timeMs: l.lap_time_ms,
      timeSec: l.lap_time_ms / 1000,
      valid: l.is_valid,
    }))

  // Pad Y axis a touch so the line doesn't hug the chart edge.
  const times = data.map((d) => d.timeMs)
  const yMin = Math.min(...times)
  const yMax = Math.max(...times)
  const yPad = Math.max(500, (yMax - yMin) * 0.1)

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Lap progression</h3>
        <p className="text-muted-foreground text-xs">
          Lap time across the session. The dashed line is your personal best.
        </p>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
          <XAxis
            dataKey="lap"
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            opacity={0.4}
          />
          <YAxis
            domain={[yMin - yPad, yMax + yPad]}
            tickFormatter={(v: number) => formatLapTime(v, { alwaysMinutes: true })}
            tick={{ fontSize: 11 }}
            width={70}
            stroke="currentColor"
            opacity={0.4}
          />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelFormatter={(lap) => `Lap ${lap}`}
            formatter={(v) => [
              formatLapTime(typeof v === "number" ? v : null, {
                alwaysMinutes: true,
              }),
              "Time",
            ]}
          />
          {bestLapMs != null && (
            <ReferenceLine
              y={bestLapMs}
              stroke="#a78bfa"
              strokeDasharray="4 4"
              label={{
                value: "Best",
                position: "right",
                fill: "#a78bfa",
                fontSize: 10,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="timeMs"
            stroke="#a78bfa"
            strokeWidth={2}
            dot={{ r: 3, fill: "#a78bfa" }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
