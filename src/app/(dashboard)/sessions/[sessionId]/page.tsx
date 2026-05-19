import Link from "next/link"
import { notFound } from "next/navigation"
import { Activity, ArrowLeft, Pencil, Thermometer } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import {
  SESSION_TYPE_LABELS,
  type LapWithSectors,
  type SessionWithRefs,
} from "@/types/domain"
import { computeSessionStats } from "@/lib/stats/lap-stats"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { WeatherBadge } from "@/components/sessions/weather-badge"
import { CompoundBadge } from "@/components/sessions/compound-badge"
import { SessionDeleteButton } from "@/components/sessions/session-delete-button"
import { KpiGrid } from "@/components/stats/kpi-grid"
import { LapQuickAdd } from "@/components/laps/lap-quick-add"
import { LapTable } from "@/components/laps/lap-table"
import { LapProgressionChart } from "@/components/charts/lap-progression-chart"
import { SectorCompareChart } from "@/components/charts/sector-compare-chart"

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>
}) {
  const { sessionId } = await params
  const supabase = await createClient()

  const [sessionRes, lapsRes] = await Promise.all([
    supabase
      .from("sessions")
      .select(
        `
          *,
          track:tracks (id, name, country, sector_count),
          tire_compound:tire_compounds (id, name, color),
          car:cars (id, name, manufacturer, model)
        `
      )
      .eq("id", sessionId)
      .maybeSingle(),
    supabase
      .from("laps")
      .select(`*, sectors (*)`)
      .eq("session_id", sessionId)
      .order("lap_number", { ascending: true }),
  ])

  if (!sessionRes.data) notFound()
  const session = sessionRes.data as unknown as SessionWithRefs & {
    track: { id: string; name: string; country: string | null; sector_count: number } | null
  }
  const laps = (lapsRes.data ?? []) as unknown as LapWithSectors[]

  const sectorCount = session.track?.sector_count ?? 3
  const stats = computeSessionStats(laps, sectorCount)

  const carHref = session.car ? `/garage/${session.car.id}` : "/garage"
  const carLabel = session.car?.name ?? "Unknown car"
  const trackLabel = session.track?.name ?? "Unknown track"

  return (
    <>
      <TopBar title={`${carLabel} · ${trackLabel}`} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            render={<Link href={carHref} />}
          >
            <ArrowLeft className="size-4" />
            Back to {carLabel}
          </Button>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {trackLabel}
            </h2>
            <p className="text-muted-foreground">
              {SESSION_TYPE_LABELS[session.session_type]} ·{" "}
              {formatDate(session.started_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              render={<Link href={`/sessions/${session.id}/telemetry`} />}
            >
              <Activity className="size-4" />
              Telemetry
            </Button>
            <Button
              variant="outline"
              size="sm"
              render={<Link href={`/sessions/${session.id}/edit`} />}
            >
              <Pencil className="size-4" />
              Edit
            </Button>
            <SessionDeleteButton
              sessionId={session.id}
              carId={session.car_id}
              label={`${carLabel} at ${trackLabel}`}
            />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conditions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2">
              <WeatherBadge weather={session.weather} />
              <CompoundBadge compound={session.tire_compound} />
              {session.track_temp_c != null && (
                <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                  <Thermometer className="size-3" />
                  Track {session.track_temp_c}°C
                </span>
              )}
              {session.air_temp_c != null && (
                <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                  <Thermometer className="size-3" />
                  Air {session.air_temp_c}°C
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <KpiGrid stats={stats} />

        {laps.length > 0 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <LapProgressionChart laps={laps} bestLapMs={stats.bestLapMs} />
            <SectorCompareChart
              laps={laps}
              sectorCount={sectorCount}
              personalBestSectorsMs={stats.personalBestSectorsMs}
            />
          </div>
        )}

        {session.notes && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{session.notes}</p>
            </CardContent>
          </Card>
        )}

        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Laps</h3>
          <LapQuickAdd sessionId={session.id} sectorCount={sectorCount} />
          <LapTable
            laps={laps}
            sectorCount={sectorCount}
            bestLapMs={stats.bestLapMs}
            personalBestSectorsMs={stats.personalBestSectorsMs}
          />
        </section>
      </main>
    </>
  )
}
