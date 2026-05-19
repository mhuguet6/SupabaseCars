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

const NONE = "__none__"

export function CompareLapSelector({
  sessionId,
  laps,
  selectedLapId,
  primaryLapId,
}: {
  sessionId: string
  laps: LapOption[]
  selectedLapId: string | null
  primaryLapId: string
}) {
  const router = useRouter()
  const params = useSearchParams()

  function onChange(value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === NONE) {
      next.delete("compareLapId")
    } else {
      next.set("compareLapId", value)
    }
    router.push(`/sessions/${sessionId}/telemetry?${next.toString()}`)
  }

  const candidates = laps.filter(
    (l) => l.hasTelemetry && l.id !== primaryLapId
  )

  return (
    <Select
      value={selectedLapId ?? NONE}
      onValueChange={(v) => onChange(v ?? NONE)}
    >
      <SelectTrigger className="w-64">
        <SelectValue placeholder="Compare with…">
          {(v) => {
            if (!v || v === NONE) return "Compare with: none"
            const lap = laps.find((l) => l.id === v)
            if (!lap) return "Compare with: none"
            return `Compare: Lap ${lap.lap_number} · ${formatLapTime(lap.lap_time_ms, { alwaysMinutes: true })}`
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>None</SelectItem>
        {candidates.map((l) => (
          <SelectItem key={l.id} value={l.id}>
            Lap {l.lap_number} ·{" "}
            {formatLapTime(l.lap_time_ms, { alwaysMinutes: true })}
            {!l.is_valid && " (invalid)"}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
