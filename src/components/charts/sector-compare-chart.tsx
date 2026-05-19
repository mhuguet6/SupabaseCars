"use client"

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { LapWithSectors } from "@/types/domain"

const COLORS = ["#60a5fa", "#34d399", "#f97316", "#facc15", "#f472b6"]
const PB_COLOR = "#a78bfa"

export function SectorCompareChart({
  laps,
  sectorCount,
  personalBestSectorsMs,
}: {
  laps: LapWithSectors[]
  sectorCount: number
  personalBestSectorsMs: Record<number, number>
}) {
  if (laps.length === 0 || sectorCount === 0) return null

  // Build wide rows: one row per lap, columns "s1", "s2", ...
  const data = [...laps]
    .sort((a, b) => a.lap_number - b.lap_number)
    .map((lap) => {
      const row: Record<string, number | string> = { lap: `L${lap.lap_number}` }
      const byNumber = new Map(lap.sectors.map((s) => [s.sector_number, s]))
      for (let i = 1; i <= sectorCount; i++) {
        const s = byNumber.get(i)
        row[`s${i}`] = s != null ? s.sector_time_ms / 1000 : 0
        row[`s${i}_pb`] =
          s != null && personalBestSectorsMs[i] === s.sector_time_ms ? 1 : 0
      }
      return row
    })

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Sector comparison</h3>
        <p className="text-muted-foreground text-xs">
          Sector times per lap. Purple = personal-best sector.
        </p>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
          <XAxis
            dataKey="lap"
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            opacity={0.4}
          />
          <YAxis
            tickFormatter={(v: number) => `${v.toFixed(1)}s`}
            tick={{ fontSize: 11 }}
            width={50}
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
            formatter={(v, name) => [
              `${typeof v === "number" ? v.toFixed(3) : v}s`,
              String(name).toUpperCase(),
            ]}
          />
          {Array.from({ length: sectorCount }).map((_, i) => {
            const key = `s${i + 1}`
            return (
              <Bar key={key} dataKey={key} stackId="a">
                {data.map((row, j) => (
                  <Cell
                    key={`${key}-${j}`}
                    fill={row[`${key}_pb`] === 1 ? PB_COLOR : COLORS[i % COLORS.length]}
                  />
                ))}
              </Bar>
            )
          })}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
