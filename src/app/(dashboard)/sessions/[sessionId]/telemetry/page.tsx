import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Sparkles } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { TelemetrySample } from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import { GenerateTelemetryButton } from "@/components/telemetry/generate-telemetry-button"
import { LapSelector } from "@/components/telemetry/lap-selector"
import { SpeedChart } from "@/components/charts/speed-chart"
import { ThrottleBrakeChart } from "@/components/charts/throttle-brake-chart"
import { RpmGearChart } from "@/components/charts/rpm-gear-chart"
import { TireTempsChart } from "@/components/charts/tire-temps-chart"

export default async function TelemetryPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ lapId?: string }>
}) {
  const { sessionId } = await params
  const { lapId: requestedLapId } = await searchParams
  const supabase = await createClient()

  const [sessionRes, lapsRes, telemetryCountsRes] = await Promise.all([
    supabase
      .from("sessions")
      .select(
        `id, car:cars (id, name), track:tracks (id, name)`
      )
      .eq("id", sessionId)
      .maybeSingle(),
    supabase
      .from("laps")
      .select("id, lap_number, lap_time_ms, is_valid")
      .eq("session_id", sessionId)
      .order("lap_number", { ascending: true }),
    supabase
      .from("telemetry_samples")
      .select("lap_id")
      .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? ""),
  ])

  if (!sessionRes.data) notFound()
  const session = sessionRes.data as unknown as {
    id: string
    car: { id: string; name: string } | null
    track: { id: string; name: string } | null
  }
  const laps = (lapsRes.data ?? []) as {
    id: string
    lap_number: number
    lap_time_ms: number
    is_valid: boolean
  }[]
  const lapsWithTelemetry = new Set(
    (telemetryCountsRes.data ?? []).map((r) => r.lap_id)
  )

  const sortedByTime = [...laps]
    .filter((l) => l.is_valid && lapsWithTelemetry.has(l.id))
    .sort((a, b) => a.lap_time_ms - b.lap_time_ms)

  // Choose the lap to display: explicit param > best lap with telemetry >
  // first lap with telemetry > first lap > nothing.
  let selectedLap =
    laps.find((l) => l.id === requestedLapId && lapsWithTelemetry.has(l.id)) ??
    sortedByTime[0] ??
    laps.find((l) => lapsWithTelemetry.has(l.id)) ??
    null

  // Fetch samples only if there's something to show.
  let samples: TelemetrySample[] = []
  if (selectedLap) {
    const { data } = await supabase
      .from("telemetry_samples")
      .select("*")
      .eq("lap_id", selectedLap.id)
      .order("t_ms", { ascending: true })
    samples = (data ?? []) as TelemetrySample[]
  }

  const carLabel = session.car?.name ?? "Unknown car"
  const trackLabel = session.track?.name ?? "Unknown track"
  const lapOptions = laps.map((l) => ({
    ...l,
    hasTelemetry: lapsWithTelemetry.has(l.id),
  }))
  const sessionHasAnyTelemetry = lapOptions.some((l) => l.hasTelemetry)

  return (
    <>
      <TopBar title={`Telemetry · ${carLabel} · ${trackLabel}`} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            render={<Link href={`/sessions/${sessionId}`} />}
          >
            <ArrowLeft className="size-4" />
            Back to session
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Lap telemetry
            </h2>
            <p className="text-muted-foreground text-sm">
              Synthesized at 20 Hz from the lap&apos;s recorded time and top
              speed.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {sessionHasAnyTelemetry && selectedLap && (
              <LapSelector
                sessionId={sessionId}
                laps={lapOptions}
                selectedLapId={selectedLap.id}
              />
            )}
            <GenerateTelemetryButton
              sessionId={sessionId}
              hasTelemetry={sessionHasAnyTelemetry}
            />
          </div>
        </div>

        {!sessionHasAnyTelemetry ? (
          <EmptyState />
        ) : !selectedLap || samples.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Pick a lap from the dropdown to see its trace.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <SpeedChart samples={samples} />
            <ThrottleBrakeChart samples={samples} />
            <RpmGearChart samples={samples} />
            <TireTempsChart samples={samples} />
          </div>
        )}
      </main>
    </>
  )
}

function EmptyState() {
  return (
    <div className="border-border/60 flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed p-12 text-center">
      <div className="bg-muted text-muted-foreground flex size-16 items-center justify-center rounded-full">
        <Sparkles className="size-7" />
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">No telemetry yet</h3>
        <p className="text-muted-foreground max-w-md text-sm">
          Click <strong>Generate telemetry</strong> above to synthesize a
          plausible speed / throttle / brake / RPM / tire-temp trace for every
          lap in this session.
        </p>
      </div>
    </div>
  )
}
