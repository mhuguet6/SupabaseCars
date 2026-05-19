import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Calendar, Flag, Pencil, Thermometer } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import {
  SESSION_TYPE_LABELS,
  type SessionWithRefs,
} from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { WeatherBadge } from "@/components/sessions/weather-badge"
import { CompoundBadge } from "@/components/sessions/compound-badge"
import { SessionDeleteButton } from "@/components/sessions/session-delete-button"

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
  const { data } = await supabase
    .from("sessions")
    .select(
      `
        *,
        track:tracks (id, name, country),
        tire_compound:tire_compounds (id, name, color),
        car:cars (id, name, manufacturer, model)
      `
    )
    .eq("id", sessionId)
    .maybeSingle()

  if (!data) notFound()
  const session = data as unknown as SessionWithRefs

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

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="bg-muted text-muted-foreground flex size-9 items-center justify-center rounded-md">
                <Flag className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">Laps</CardTitle>
                <CardDescription>
                  Lap entry, stats, and charts arrive in Phase 4.
                </CardDescription>
              </div>
              <Calendar className="hidden" />
            </div>
          </CardHeader>
        </Card>
      </main>
    </>
  )
}
