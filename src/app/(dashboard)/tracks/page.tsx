import type { Metadata } from "next"
import Link from "next/link"
import { Lightbulb } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { Car as CarType, TrackBest } from "@/types/domain"
import { analyzeTrack, type CarLapAtTrack } from "@/lib/insights/track-analysis"
import { formatLapTime } from "@/lib/format"
import { TopBar } from "@/components/layout/top-bar"

export const metadata: Metadata = { title: "Track insights" }

type DrivenTrack = {
  id: string
  name: string
  country: string | null
  length_m: number | null
}

export default async function TracksIndexPage() {
  const supabase = await createClient()

  const [bestsRes, garageRes, lapsByTrackRes] = await Promise.all([
    supabase.from("v_track_bests").select("*").returns<TrackBest[]>(),
    supabase.from("cars").select("*"),
    // For each track we have at least one valid lap on, build per-car bests.
    // Single query — we'll group in JS.
    supabase
      .from("v_track_car_bests")
      .select("track_id, car_id, best_lap_time_ms"),
  ])

  const bests = bestsRes.data ?? []
  const garage = (garageRes.data ?? []) as CarType[]
  const perCar = (lapsByTrackRes.data ?? []) as {
    track_id: string
    car_id: string
    best_lap_time_ms: number
  }[]

  const carsById = new Map(garage.map((c) => [c.id, c]))

  // Build distinct track set with metadata from bests rows.
  const tracksById = new Map<string, DrivenTrack>()
  for (const b of bests) {
    if (!tracksById.has(b.track_id)) {
      tracksById.set(b.track_id, {
        id: b.track_id,
        name: b.track_name,
        country: b.track_country,
        length_m: b.track_length_m,
      })
    }
  }
  const tracks = Array.from(tracksById.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  )

  // Group per-car-bests by track for the analyzer.
  const carBestsByTrack = new Map<string, CarLapAtTrack[]>()
  for (const row of perCar) {
    const car = carsById.get(row.car_id)
    if (!car) continue
    const arr = carBestsByTrack.get(row.track_id) ?? []
    arr.push({ car, bestLapMs: row.best_lap_time_ms })
    carBestsByTrack.set(row.track_id, arr)
  }

  const insightsByTrack = new Map(
    tracks.map((t) => [
      t.id,
      analyzeTrack({
        track: t,
        garageCars: garage,
        carBests: carBestsByTrack.get(t.id) ?? [],
      }),
    ])
  )

  return (
    <>
      <TopBar title="Track insights" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Track insights
          </h2>
          <p className="text-muted-foreground text-sm">
            What kind of car is fastest at each track in your data, and which
            cars from your garage you should try next.
          </p>
        </div>

        {tracks.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-muted-foreground text-xs">
                <tr>
                  <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                    Track
                  </th>
                  <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                    Profile
                  </th>
                  <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                    Your best
                  </th>
                  <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                    Cars driven
                  </th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {tracks.map((t) => {
                  const insight = insightsByTrack.get(t.id)!
                  const best = bests.find((b) => b.track_id === t.id)
                  return (
                    <tr key={t.id} className="border-t">
                      <td className="px-3 py-2">
                        <div className="font-medium">{t.name}</div>
                        {t.country && (
                          <div className="text-muted-foreground text-xs">
                            {t.country}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        <span
                          className={
                            insight.profile.basis === "data"
                              ? "text-violet-400"
                              : "text-muted-foreground"
                          }
                        >
                          {insight.profile.label}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {best
                          ? formatLapTime(best.best_lap_time_ms, {
                              alwaysMinutes: true,
                            })
                          : "—"}
                      </td>
                      <td className="text-muted-foreground px-3 py-2 text-xs">
                        {insight.drivenCount}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Link
                          href={`/tracks/${t.id}`}
                          className="text-xs hover:underline"
                        >
                          Insights
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  )
}

function EmptyState() {
  return (
    <div className="border-border/60 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-12 text-center">
      <Lightbulb className="text-muted-foreground size-8" />
      <p className="text-muted-foreground text-sm">
        Drive some sessions and your track insights will show up here.
      </p>
    </div>
  )
}
