"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react"

import type { TrackBest } from "@/types/domain"
import { formatLapTime } from "@/lib/format"

type SortKey = "track_name" | "best_lap_time_ms" | "car_name" | "session_started_at"
type SortDir = "asc" | "desc"

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function TrackBestsTable({ rows }: { rows: TrackBest[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("track_name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  const sorted = useMemo(() => {
    const copy = [...rows]
    copy.sort((a, b) => {
      const va = a[sortKey] ?? ""
      const vb = b[sortKey] ?? ""
      if (va < vb) return sortDir === "asc" ? -1 : 1
      if (va > vb) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return copy
  }, [rows, sortKey, sortDir])

  function toggleSort(k: SortKey) {
    if (sortKey === k) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(k)
      setSortDir(k === "best_lap_time_ms" ? "asc" : "asc")
    }
  }

  if (rows.length === 0) {
    return (
      <div className="text-muted-foreground rounded-lg border p-8 text-center text-sm">
        No records yet. Drive some laps and your bests will show up here.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-muted-foreground text-xs">
          <tr>
            <Th label="Track" onClick={() => toggleSort("track_name")} active={sortKey === "track_name"} dir={sortDir} />
            <Th label="Best lap" onClick={() => toggleSort("best_lap_time_ms")} active={sortKey === "best_lap_time_ms"} dir={sortDir} />
            <Th label="Car" onClick={() => toggleSort("car_name")} active={sortKey === "car_name"} dir={sortDir} />
            <Th label="When" onClick={() => toggleSort("session_started_at")} active={sortKey === "session_started_at"} dir={sortDir} />
            <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wide">
              Top speed
            </th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.lap_id} className="border-t">
              <td className="px-3 py-2">
                <div className="font-medium">{r.track_name}</div>
                {r.track_country && (
                  <div className="text-muted-foreground text-xs">
                    {r.track_country}
                  </div>
                )}
              </td>
              <td className="text-violet-400 px-3 py-2 font-mono font-semibold">
                {formatLapTime(r.best_lap_time_ms, { alwaysMinutes: true })}
              </td>
              <td className="px-3 py-2">
                <Link
                  href={`/garage/${r.car_id}`}
                  className="hover:underline"
                >
                  {r.car_name}
                </Link>
                {(r.car_manufacturer || r.car_model) && (
                  <div className="text-muted-foreground text-xs">
                    {[r.car_manufacturer, r.car_model].filter(Boolean).join(" ")}
                  </div>
                )}
              </td>
              <td className="text-muted-foreground px-3 py-2 text-xs">
                {formatDate(r.session_started_at)}
              </td>
              <td className="text-muted-foreground px-3 py-2 text-right font-mono text-xs">
                {r.top_speed_kmh != null ? `${r.top_speed_kmh.toFixed(1)} km/h` : "—"}
              </td>
              <td className="px-3 py-2 text-right">
                <div className="flex justify-end gap-3 text-xs">
                  <Link
                    href={`/records/${r.track_id}`}
                    className="text-foreground hover:underline"
                  >
                    Track
                  </Link>
                  <Link
                    href={`/sessions/${r.session_id}`}
                    className="text-muted-foreground hover:underline"
                  >
                    Session
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Th({
  label,
  onClick,
  active,
  dir,
}: {
  label: string
  onClick: () => void
  active: boolean
  dir: SortDir
}) {
  return (
    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
      <button
        type="button"
        onClick={onClick}
        className="hover:text-foreground inline-flex items-center gap-1"
      >
        {label}
        {active ? (
          dir === "asc" ? (
            <ChevronUp className="size-3" />
          ) : (
            <ChevronDown className="size-3" />
          )
        ) : (
          <ArrowUpDown className="size-3 opacity-40" />
        )}
      </button>
    </th>
  )
}
