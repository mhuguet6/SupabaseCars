import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ArrowLeft, Lightbulb, Sparkles } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { Car } from "@/types/domain"
import { powerToWeight } from "@/types/domain"
import { analyzeTrack, type CarLapAtTrack, type Correlation } from "@/lib/insights/track-analysis"
import { formatLapTime, formatGap } from "@/lib/format"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackId: string }>
}): Promise<Metadata> {
  const { trackId } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("tracks")
    .select("name")
    .eq("id", trackId)
    .maybeSingle()
  return { title: data ? `Insights · ${data.name}` : "Track insights" }
}

export default async function TrackInsightsPage({
  params,
}: {
  params: Promise<{ trackId: string }>
}) {
  const { trackId } = await params
  const supabase = await createClient()

  const [trackRes, garageRes, perCarRes] = await Promise.all([
    supabase
      .from("tracks")
      .select("id, name, country, length_m")
      .eq("id", trackId)
      .maybeSingle(),
    supabase.from("cars").select("*"),
    supabase
      .from("v_track_car_bests")
      .select("car_id, best_lap_time_ms")
      .eq("track_id", trackId),
  ])

  if (!trackRes.data) notFound()
  const track = trackRes.data
  const garage = (garageRes.data ?? []) as Car[]
  const perCar = (perCarRes.data ?? []) as {
    car_id: string
    best_lap_time_ms: number
  }[]

  const carsById = new Map(garage.map((c) => [c.id, c]))
  const carBests: CarLapAtTrack[] = perCar
    .map((r) => {
      const car = carsById.get(r.car_id)
      return car ? { car, bestLapMs: r.best_lap_time_ms } : null
    })
    .filter((x): x is CarLapAtTrack => x != null)

  const insight = analyzeTrack({ track, garageCars: garage, carBests })

  return (
    <>
      <TopBar title={`Insights · ${track.name}`} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" render={<Link href="/tracks" />}>
            <ArrowLeft className="size-4" />
            Back to track insights
          </Button>
        </div>

        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {track.name}
          </h2>
          <p className="text-muted-foreground text-sm">
            {[
              track.country,
              track.length_m != null && `${(track.length_m / 1000).toFixed(3)} km`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="bg-violet-500/15 text-violet-400 flex size-9 items-center justify-center rounded-md">
                <Lightbulb className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">
                  {insight.profile.label}
                </CardTitle>
                <CardDescription>
                  {insight.profile.description}
                  {insight.profile.basis === "heuristic" && (
                    <span className="ml-1 italic">
                      (Based on track length — drive a few more cars here for a
                      data-backed profile.)
                    </span>
                  )}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Top cars you&apos;ve driven here</h3>
          {insight.topDriven.length === 0 ? (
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
                      Car
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Best lap
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      Gap
                    </th>
                    <th className="px-3 py-2 text-left font-medium uppercase tracking-wide">
                      hp · kg · hp/t
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {insight.topDriven.map((t, i) => {
                    const ptw = powerToWeight(t.car)
                    return (
                      <tr key={t.car.id} className="border-t">
                        <td className="px-3 py-2 font-mono text-xs">{i + 1}</td>
                        <td className="px-3 py-2">
                          <Link
                            href={`/garage/${t.car.id}`}
                            className="font-medium hover:underline"
                          >
                            {t.car.name}
                          </Link>
                          {(t.car.manufacturer || t.car.model) && (
                            <div className="text-muted-foreground text-xs">
                              {[t.car.manufacturer, t.car.model]
                                .filter(Boolean)
                                .join(" ")}
                            </div>
                          )}
                        </td>
                        <td
                          className={`px-3 py-2 font-mono ${
                            i === 0 ? "text-violet-400 font-semibold" : ""
                          }`}
                        >
                          {formatLapTime(t.bestLapMs, { alwaysMinutes: true })}
                        </td>
                        <td className="text-muted-foreground px-3 py-2 font-mono text-xs">
                          {i === 0 ? "—" : formatGap(t.gapToBestMs)}
                        </td>
                        <td className="text-muted-foreground px-3 py-2 text-xs">
                          {t.car.power_hp ?? "—"} hp · {t.car.weight_kg ?? "—"} kg
                          {ptw != null && ` · ${ptw} hp/t`}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="text-violet-400 size-4" />
            <h3 className="text-base font-semibold">
              Try these next from your garage
            </h3>
          </div>
          {insight.recommended.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border p-6 text-sm">
              You&apos;ve already driven every car in your garage here. Nice
              work.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {insight.recommended.map((r) => {
                const ptw = powerToWeight(r.car)
                return (
                  <Link
                    key={r.car.id}
                    href={`/sessions/new?carId=${r.car.id}`}
                    className="hover:border-foreground/30 rounded-lg border p-4 transition-colors"
                  >
                    <div className="text-violet-400 text-xs uppercase tracking-wide">
                      Recommended
                    </div>
                    <div className="mt-1 font-medium">{r.car.name}</div>
                    {(r.car.manufacturer || r.car.model) && (
                      <div className="text-muted-foreground truncate text-xs">
                        {[r.car.manufacturer, r.car.model]
                          .filter(Boolean)
                          .join(" ")}
                      </div>
                    )}
                    <div className="text-muted-foreground mt-3 text-xs">
                      {r.reason}
                    </div>
                    <div className="text-muted-foreground mt-1 text-xs">
                      {r.car.power_hp ?? "—"} hp · {r.car.weight_kg ?? "—"} kg
                      {ptw != null && ` · ${ptw} hp/t`}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Detail</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <CorrelationCard
              label="Power-to-weight"
              c={insight.correlations.powerToWeight}
              helpFaster="more hp/t = faster"
              helpSlower="more hp/t = slower"
            />
            <CorrelationCard
              label="Weight"
              c={insight.correlations.weight}
              helpFaster="more weight = faster"
              helpSlower="more weight = slower"
            />
            <CorrelationCard
              label="Power"
              c={insight.correlations.power}
              helpFaster="more power = faster"
              helpSlower="more power = slower"
            />
            <div className="bg-card rounded-lg border p-3">
              <div className="text-muted-foreground text-xs">
                Best drivetrain
              </div>
              <div className="mt-1 font-mono text-lg font-semibold">
                {insight.bestDrivetrain
                  ? insight.bestDrivetrain.name
                  : "—"}
              </div>
              {insight.bestDrivetrain && (
                <div className="text-muted-foreground text-xs">
                  avg{" "}
                  {formatLapTime(insight.bestDrivetrain.avgLapMs, {
                    alwaysMinutes: true,
                  })}{" "}
                  ({insight.bestDrivetrain.count} cars)
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

function CorrelationCard({
  label,
  c,
  helpFaster,
  helpSlower,
}: {
  label: string
  c: Correlation
  helpFaster: string
  helpSlower: string
}) {
  const rText = c.r == null ? "—" : c.r.toFixed(2)
  const help =
    c.r == null
      ? "Not enough data"
      : c.direction === "faster"
        ? helpFaster
        : c.direction === "slower"
          ? helpSlower
          : "No clear effect"
  const colour =
    c.magnitude === "strong"
      ? "text-violet-400"
      : c.magnitude === "moderate"
        ? "text-foreground"
        : "text-muted-foreground"
  return (
    <div className="bg-card rounded-lg border p-3">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className={`mt-1 font-mono text-lg font-semibold ${colour}`}>
        r = {rText}
      </div>
      <div className="text-muted-foreground text-xs">
        {help} · {c.magnitude}
      </div>
    </div>
  )
}
