"use client"

import { useState, useTransition } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { createLapAction } from "@/app/(dashboard)/sessions/[sessionId]/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function LapQuickAdd({
  sessionId,
  sectorCount,
}: {
  sessionId: string
  sectorCount: number
}) {
  const [lapTime, setLapTime] = useState("")
  const [sectors, setSectors] = useState<string[]>(
    Array.from({ length: sectorCount }, () => "")
  )
  const [topSpeed, setTopSpeed] = useState("")
  const [isPending, startTransition] = useTransition()

  function reset() {
    setLapTime("")
    setSectors(Array.from({ length: sectorCount }, () => ""))
    setTopSpeed("")
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await createLapAction({
        session_id: sessionId,
        lap_time_ms: lapTime as unknown as number, // server parses
        top_speed_kmh: topSpeed as unknown as number | null,
        sectors: sectors as unknown as (number | null)[],
        is_valid: true,
      })
      if (result?.error) {
        toast.error(`Could not add lap: ${result.error}`)
        return
      }
      reset()
      toast.success("Lap added")
    })
  }

  return (
    <form
      onSubmit={onSubmit}
      className="bg-card flex flex-col gap-3 rounded-lg border p-4"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2">
          <Label className="text-xs">Lap time</Label>
          <Input
            value={lapTime}
            onChange={(e) => setLapTime(e.target.value)}
            placeholder="1:23.456"
            required
            autoFocus
          />
        </div>
        {sectors.map((s, i) => (
          <div key={i}>
            <Label className="text-xs">S{i + 1}</Label>
            <Input
              value={s}
              onChange={(e) =>
                setSectors((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))
              }
              placeholder="28.123"
            />
          </div>
        ))}
        {/* Fill remaining grid columns so layout is stable for any sector count. */}
        {Array.from({
          length: Math.max(0, 3 - sectorCount),
        }).map((_, i) => (
          <div key={`pad-${i}`} className="hidden sm:block" />
        ))}
        <div>
          <Label className="text-xs">Top speed</Label>
          <Input
            value={topSpeed}
            onChange={(e) => setTopSpeed(e.target.value)}
            placeholder="km/h"
            type="number"
            inputMode="decimal"
          />
        </div>
      </div>
      <div className="flex items-center justify-end">
        <Button type="submit" size="sm" disabled={isPending || !lapTime}>
          <Plus className="size-4" />
          {isPending ? "Adding…" : "Add lap"}
        </Button>
      </div>
    </form>
  )
}
