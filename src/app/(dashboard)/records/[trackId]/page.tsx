import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, MapPin } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { TrackCarBest } from "@/types/domain"
import { formatLapTime, formatGap } from "@/lib/format"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"

type TrackRow = {
  id: string
  name: string
  country: string | null
  length_m: number | null
}

type FastLapRow = {
  id: string
  lap_number: number
  lap_time_ms: number
  top_speed_kmh: number | null
  created_at: string
  session: {
    id: string
    started_at: string
    car: { id: string; name: string } | null
  } | null
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export default async function TrackRecordPage({
  params,
}: {
  params: Promise<{ trackId: string }>
}) {
  const { trackId } = await params
  const supabase = await createClient()

  const [trackRes, carBestsRes, fastLapsRes] = await Promise.all([
    supabase
      .from("tracks")
      .select("id, name, country, length_m")
      .eq("id", trackId)
      .maybeSingle(),
    supabase
      .from("v_track_car_bests")
      .select("*")
      .eq("track_id", trackId)
      .returns<TrackCarBest[]>(),
    // Top 20 valid laps at this track (joined with car + session).
    supabase
      .from("laps")
      .select(
        `id, lap_number, lap_time_ms, top_speed_kmh, created_at,
         session:sessions!inner (
           id, started_at, track_id,
           car:cars (id, name)
         )`
      )
      .eq("is_valid", true)
      .eq("session.track_id", trackId)
      .order("lap_time_ms", { ascending: true })
      .limit(20),
  ])

  if (!trackRes.data) notFound()
  const track = trackRes.data as TrackRow
  const carBests = (carBestsRes.data ?? []).sort(
    (a, b) => a.best_lap_time_ms - b.best_lap_time_ms
  )
  const fastLaps = (fastLapsRes.data ?? []) as unknown as FastLapRow[]
  const overallBestMs = carBests[0]?.best_lap_time_ms ?? null

  return (
    <>
      <TopBar title={`Records · ${track.name}`} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            render={<Link href="/records" />}
          >
            <ArrowLeft className="size-4" />
            Back to records
          </Button>
        </div>

        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {track.name}
          </h2>
          <p className="text-muted-foreground flex items-center gap-3 text-sm">
            {track.country && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" />
                {track.country}
              </span>
            )}
            {track.length_m != null && (
              <span>{(track.length_m / 1000).toFixed(3)} km</span>
            )}
          </p>
        </div>

        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Best per car</h3>
          {carBests.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border p-6 text-sm">
              No valid laps recorded at this track yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-muted-foreground text-xs">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Car
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Best lap
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Gap
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Power · Weight
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      When
                    </th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {carBests.map((r, i) => (
                    <tr key={r.car_id} className="border-t">
                      <td className="px-3 py-2">
                        <Link
                          href={`/garage/${r.car_id}`}
                          className="font-medium hover:underline"
                        >
                          {r.car_name}
                        </Link>
                        {(r.car_manufacturer || r.car_model) && (
                          <div className="text-muted-foreground text-xs">
                            {[r.car_manufacturer, r.car_model]
                              .filter(Boolean)
                              .join(" ")}
                          </div>
                        )}
                      </td>
                      <td
                        className={`px-3 py-2 font-mono font-semibold ${
                          i === 0 ? "text-violet-400" : ""
                        }`}
                      >
                        {formatLapTime(r.best_lap_time_ms, { alwaysMinutes: true })}
                      </td>
                      <td className="text-muted-foreground px-3 py-2 font-mono text-xs">
                        {overallBestMs == null || i === 0
                          ? "—"
                          : formatGap(r.best_lap_time_ms - overallBestMs)}
                      </td>
                      <td className="text-muted-foreground px-3 py-2 text-xs">
                        {r.power_hp != null ? `${r.power_hp} hp` : "—"}
                        {" · "}
                        {r.weight_kg != null ? `${r.weight_kg} kg` : "—"}
                      </td>
                      <td className="text-muted-foreground px-3 py-2 text-xs">
                        {formatDate(r.session_started_at)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Link
                          href={`/sessions/${r.session_id}`}
                          className="hover:underline text-xs"
                        >
                          Session
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Your top 20 laps here</h3>
          {fastLaps.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border p-6 text-sm">
              No valid laps recorded at this track yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-muted-foreground text-xs">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      #
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Lap time
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Car
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Top speed
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Session
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fastLaps.map((l, i) => (
                    <tr key={l.id} className="border-t">
                      <td className="text-muted-foreground px-3 py-2 font-mono text-xs">
                        {i + 1}
                      </td>
                      <td
                        className={`px-3 py-2 font-mono ${
                          i === 0 ? "text-violet-400 font-semibold" : ""
                        }`}
                      >
                        {formatLapTime(l.lap_time_ms, { alwaysMinutes: true })}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {l.session?.car?.name ?? "—"}
                      </td>
                      <td className="text-muted-foreground px-3 py-2 font-mono text-xs">
                        {l.top_speed_kmh != null
                          ? `${l.top_speed_kmh.toFixed(1)} km/h`
                          : "—"}
                      </td>
                      <td className="px-3 py-2">
                        {l.session ? (
                          <Link
                            href={`/sessions/${l.session.id}`}
                            className="text-xs hover:underline"
                          >
                            {formatDate(l.session.started_at)}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  )
}
