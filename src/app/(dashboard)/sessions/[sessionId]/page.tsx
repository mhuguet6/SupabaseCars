import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Activity, ArrowLeft, Pencil, Thermometer } from "lucide-react"

import { createClient } from "@/lib/supabase/server"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sessionId: string }>
}): Promise<Metadata> {
  const { sessionId } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("sessions")
    .select("car:cars (name), track:tracks (name)")
    .eq("id", sessionId)
    .maybeSingle()
  const car = (data as { car?: { name: string } | null } | null)?.car?.name
  const track = (data as { track?: { name: string } | null } | null)?.track?.name
  if (!car && !track) return { title: "Session" }
  return { title: `${car ?? "Car"} · ${track ?? "Track"}` }
}

import {
  SESSION_TYPE_LABELS,
  type Goal,
  type LapWithSectors,
  type SessionWithRefs,
} from "@/types/domain"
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
import { RealtimeSessionDashboard } from "@/components/laps/realtime-session-dashboard"
import { GoalBadge } from "@/components/goals/goal-badge"
import { SetGoalDialog } from "@/components/goals/set-goal-dialog"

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
  const initialLaps = (lapsRes.data ?? []) as unknown as LapWithSectors[]

  const sectorCount = session.track?.sector_count ?? 3

  // Goal for this (car, track), if any. Cheap one-row lookup.
  const { data: goalRow } = await supabase
    .from("goals")
    .select("*")
    .eq("car_id", session.car_id)
    .eq("track_id", session.track_id)
    .maybeSingle<Goal>()

  // Best valid lap from the initially-fetched data — purely informational
  // for the badge. Realtime updates will eventually refresh the badge via
  // page revalidation (we don't subscribe goals to realtime).
  const validLaps = initialLaps.filter((l) => l.is_valid)
  const bestLap =
    validLaps.length === 0
      ? null
      : validLaps.reduce((acc, l) => (l.lap_time_ms < acc.lap_time_ms ? l : acc))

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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base">Conditions & goal</CardTitle>
              <SetGoalDialog
                carId={session.car_id}
                trackId={session.track_id}
                existingTargetMs={goalRow?.target_lap_time_ms ?? null}
              />
            </div>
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
              {goalRow && (
                <GoalBadge
                  targetMs={goalRow.target_lap_time_ms}
                  bestLapMs={bestLap?.lap_time_ms ?? null}
                  bestLapNumber={bestLap?.lap_number ?? null}
                />
              )}
            </div>
          </CardContent>
        </Card>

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

        <RealtimeSessionDashboard
          sessionId={session.id}
          sectorCount={sectorCount}
          initialLaps={initialLaps}
        />
      </main>
    </>
  )
}
