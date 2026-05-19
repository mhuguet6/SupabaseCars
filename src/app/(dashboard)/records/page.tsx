import type { Metadata } from "next"
import { Trophy } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { TrackBest } from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { TrackBestsTable } from "@/components/records/track-bests-table"
import { formatLapTime } from "@/lib/format"

export const metadata: Metadata = { title: "Records" }

async function fetchStats(supabase: Awaited<ReturnType<typeof createClient>>) {
  const [carsRes, sessionsRes, lapsRes] = await Promise.all([
    supabase.from("cars").select("id", { head: true, count: "exact" }),
    supabase.from("sessions").select("id", { head: true, count: "exact" }),
    supabase
      .from("laps")
      .select("id", { head: true, count: "exact" })
      .eq("is_valid", true),
  ])
  return {
    cars: carsRes.count ?? 0,
    sessions: sessionsRes.count ?? 0,
    laps: lapsRes.count ?? 0,
  }
}

export default async function RecordsPage() {
  const supabase = await createClient()

  const [bestsRes, stats] = await Promise.all([
    supabase.from("v_track_bests").select("*").returns<TrackBest[]>(),
    fetchStats(supabase),
  ])

  const bests = bestsRes.data ?? []
  const allTimeBest = bests.reduce<TrackBest | null>(
    (acc, r) => (acc == null || r.best_lap_time_ms < acc.best_lap_time_ms ? r : acc),
    null
  )

  return (
    <>
      <TopBar title="Records" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              All-time bests
            </h2>
            <p className="text-muted-foreground text-sm">
              Fastest valid lap per track across your whole garage.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Cars" value={stats.cars} />
          <Stat label="Sessions" value={stats.sessions} />
          <Stat label="Valid laps" value={stats.laps} />
          <Stat
            label="Tracks driven"
            value={bests.length}
            hint={
              allTimeBest
                ? `Quickest: ${formatLapTime(allTimeBest.best_lap_time_ms, { alwaysMinutes: true })}`
                : undefined
            }
          />
        </div>

        <TrackBestsTable rows={bests} />
      </main>
    </>
  )
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: number
  hint?: string
}) {
  return (
    <div className="bg-card rounded-lg border p-3">
      <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <Trophy className="size-3" />
        {label}
      </div>
      <div className="mt-1 font-mono text-lg font-semibold">{value}</div>
      {hint && (
        <div className="text-muted-foreground text-xs">{hint}</div>
      )}
    </div>
  )
}
