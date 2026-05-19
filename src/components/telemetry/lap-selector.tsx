"use client"

import { useRouter, useSearchParams } from "next/navigation"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatLapTime } from "@/lib/format"

type LapOption = {
  id: string
  lap_number: number
  lap_time_ms: number
  is_valid: boolean
  hasTelemetry: boolean
}

export function LapSelector({
  sessionId,
  laps,
  selectedLapId,
}: {
  sessionId: string
  laps: LapOption[]
  selectedLapId: string
}) {
  const router = useRouter()
  const params = useSearchParams()

  function onChange(lapId: string) {
    const next = new URLSearchParams(params.toString())
    next.set("lapId", lapId)
    // If comparing with the lap we just selected as primary, clear compare.
    if (next.get("compareLapId") === lapId) next.delete("compareLapId")
    router.push(`/sessions/${sessionId}/telemetry?${next.toString()}`)
  }

  return (
    <Select value={selectedLapId} onValueChange={(v) => onChange(v ?? "")}>
      <SelectTrigger className="w-64">
        <SelectValue placeholder="Pick a lap…">
          {(v) => {
            const lap = laps.find((l) => l.id === v)
            if (!lap) return "Pick a lap…"
            return `Lap ${lap.lap_number} · ${formatLapTime(lap.lap_time_ms, { alwaysMinutes: true })}`
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {laps.map((l) => (
          <SelectItem key={l.id} value={l.id} disabled={!l.hasTelemetry}>
            Lap {l.lap_number} ·{" "}
            {formatLapTime(l.lap_time_ms, { alwaysMinutes: true })}
            {!l.is_valid && " (invalid)"}
            {!l.hasTelemetry && " — no telemetry"}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
