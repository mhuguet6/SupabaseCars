"use client"

import { useTransition } from "react"
import { Check, MinusCircle, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import {
  deleteLapAction,
  toggleLapValidAction,
} from "@/app/(dashboard)/sessions/[sessionId]/actions"
import type { LapWithSectors } from "@/types/domain"
import { formatLapTime, formatGap } from "@/lib/format"
import { Button } from "@/components/ui/button"

type Props = {
  laps: LapWithSectors[]
  sectorCount: number
  bestLapMs: number | null
  personalBestSectorsMs: Record<number, number>
}

export function LapTable({
  laps,
  sectorCount,
  bestLapMs,
  personalBestSectorsMs,
}: Props) {
  if (laps.length === 0) {
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">
        No laps yet. Use the form above to add your first lap.
      </p>
    )
  }

  // Sort laps newest first for the table display.
  const sorted = [...laps].sort((a, b) => b.lap_number - a.lap_number)

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-muted-foreground text-xs">
          <tr>
            <Th className="w-12">#</Th>
            <Th>Lap time</Th>
            <Th>Gap</Th>
            {Array.from({ length: sectorCount }).map((_, i) => (
              <Th key={i}>S{i + 1}</Th>
            ))}
            <Th>Top speed</Th>
            <Th className="w-32 text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((lap) => (
            <LapRow
              key={lap.id}
              lap={lap}
              sectorCount={sectorCount}
              bestLapMs={bestLapMs}
              personalBestSectorsMs={personalBestSectorsMs}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Th({
  children,
  className = "",
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <th
      className={`px-3 py-2 text-left font-medium uppercase tracking-wide ${className}`}
    >
      {children}
    </th>
  )
}

function LapRow({
  lap,
  sectorCount,
  bestLapMs,
  personalBestSectorsMs,
}: {
  lap: LapWithSectors
  sectorCount: number
  bestLapMs: number | null
  personalBestSectorsMs: Record<number, number>
}) {
  const [isPending, startTransition] = useTransition()
  const isBest = bestLapMs != null && lap.lap_time_ms === bestLapMs && lap.is_valid
  const gap =
    bestLapMs == null || !lap.is_valid ? null : lap.lap_time_ms - bestLapMs

  const sectorByNumber = new Map(
    lap.sectors.map((s) => [s.sector_number, s.sector_time_ms])
  )

  function onToggleValid() {
    startTransition(async () => {
      const r = await toggleLapValidAction(lap.id, !lap.is_valid)
      if (r?.error) toast.error(`Failed: ${r.error}`)
    })
  }

  function onDelete() {
    startTransition(async () => {
      const r = await deleteLapAction(lap.id)
      if (r?.error) toast.error(`Failed: ${r.error}`)
    })
  }

  return (
    <tr
      className={`border-t ${lap.is_valid ? "" : "text-muted-foreground opacity-60"}`}
    >
      <td className="px-3 py-2 font-mono text-xs">{lap.lap_number}</td>
      <td className={`px-3 py-2 font-mono ${isBest ? "text-violet-400 font-semibold" : ""}`}>
        {formatLapTime(lap.lap_time_ms, { alwaysMinutes: true })}
        {isBest && <span className="ml-1 text-[10px] uppercase">PB</span>}
      </td>
      <td className="text-muted-foreground px-3 py-2 font-mono text-xs">
        {gap == null ? "—" : isBest ? "—" : formatGap(gap)}
      </td>
      {Array.from({ length: sectorCount }).map((_, i) => {
        const n = i + 1
        const ms = sectorByNumber.get(n) ?? null
        const isPb =
          ms != null &&
          personalBestSectorsMs[n] != null &&
          ms === personalBestSectorsMs[n] &&
          lap.is_valid
        return (
          <td
            key={n}
            className={`px-3 py-2 font-mono text-xs ${isPb ? "text-violet-400 font-semibold" : ""}`}
          >
            {ms == null ? "—" : (ms / 1000).toFixed(3)}
          </td>
        )
      })}
      <td className="px-3 py-2 font-mono text-xs">
        {lap.top_speed_kmh == null ? "—" : `${lap.top_speed_kmh}`}
      </td>
      <td className="px-3 py-2 text-right">
        <div className="flex justify-end gap-1">
          <Button
            size="xs"
            variant={lap.is_valid ? "ghost" : "outline"}
            onClick={onToggleValid}
            disabled={isPending}
            title={lap.is_valid ? "Mark invalid" : "Mark valid"}
          >
            {lap.is_valid ? (
              <MinusCircle className="size-3" />
            ) : (
              <Check className="size-3" />
            )}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={onDelete}
            disabled={isPending}
            title="Delete lap"
          >
            <X className="size-3 text-destructive" />
            <Trash2 className="hidden" />
          </Button>
        </div>
      </td>
    </tr>
  )
}
