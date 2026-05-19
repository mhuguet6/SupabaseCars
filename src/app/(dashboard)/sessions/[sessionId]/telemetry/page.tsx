import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Sparkles } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { TelemetrySample } from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import { GenerateTelemetryButton } from "@/components/telemetry/generate-telemetry-button"
import { LapSelector } from "@/components/telemetry/lap-selector"
import { CompareLapSelector } from "@/components/telemetry/compare-lap-selector"
import { SpeedChart } from "@/components/charts/speed-chart"
import { ThrottleBrakeChart } from "@/components/charts/throttle-brake-chart"
import { RpmGearChart } from "@/components/charts/rpm-gear-chart"
import { TireTempsChart } from "@/components/charts/tire-temps-chart"

type LapRow = {
  id: string
  lap_number: number
  lap_time_ms: number
  is_valid: boolean
}

export default async function TelemetryPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ lapId?: string; compareLapId?: string }>
}) {
  const { sessionId } = await params
  const { lapId: requestedLapId, compareLapId: requestedCompareLapId } =
    await searchParams
  const supabase = await createClient()

  const [sessionRes, lapsRes] = await Promise.all([
    supabase
      .from("sessions")
      .select(`id, car:cars (id, name), track:tracks (id, name)`)
      .eq("id", sessionId)
      .maybeSingle(),
    supabase
      .from("laps")
      .select("id, lap_number, lap_time_ms, is_valid")
      .eq("session_id", sessionId)
      .order("lap_number", { ascending: true }),
  ])

  if (!sessionRes.data) notFound()
  const session = sessionRes.data as unknown as {
    id: string
    car: { id: string; name: string } | null
    track: { id: string; name: string } | null
  }
  const laps = (lapsRes.data ?? []) as LapRow[]

  // Determine which laps have telemetry by issuing one HEAD count per lap.
  // We CANNOT bulk-select telemetry_samples to dedupe — Supabase caps
  // responses at 1000 rows by default, so with ~1800 samples per lap the
  // dedup would only ever see the first lap's id.
  const countResults = await Promise.all(
    laps.map((l) =>
      supabase
        .from("telemetry_samples")
        .select("id", { head: true, count: "exact" })
        .eq("lap_id", l.id)
    )
  )
  const lapsWithTelemetry = new Set(
    laps.filter((_, i) => (countResults[i].count ?? 0) > 0).map((l) => l.id)
  )

  const sortedByTime = [...laps]
    .filter((l) => l.is_valid && lapsWithTelemetry.has(l.id))
    .sort((a, b) => a.lap_time_ms - b.lap_time_ms)

  // Primary lap selection: explicit param > best lap with telemetry >
  // first lap with telemetry.
  const selectedLap =
    laps.find((l) => l.id === requestedLapId && lapsWithTelemetry.has(l.id)) ??
    sortedByTime[0] ??
    laps.find((l) => lapsWithTelemetry.has(l.id)) ??
    null

  // Compare lap selection: explicit param only, must have telemetry and
  // not be the same as primary.
  const compareLap =
    requestedCompareLapId &&
    requestedCompareLapId !== selectedLap?.id &&
    lapsWithTelemetry.has(requestedCompareLapId)
      ? laps.find((l) => l.id === requestedCompareLapId) ?? null
      : null

  // Fetch samples for the selected lap(s) in parallel. With 1800 samples
  // per lap @ default 1000-row cap we need to bump the range.
  const [samplesARes, samplesBRes] = await Promise.all([
    selectedLap
      ? supabase
          .from("telemetry_samples")
          .select("*")
          .eq("lap_id", selectedLap.id)
          .order("t_ms", { ascending: true })
          .range(0, 9999)
      : Promise.resolve({ data: [] as TelemetrySample[] }),
    compareLap
      ? supabase
          .from("telemetry_samples")
          .select("*")
          .eq("lap_id", compareLap.id)
          .order("t_ms", { ascending: true })
          .range(0, 9999)
      : Promise.resolve({ data: [] as TelemetrySample[] }),
  ])
  const samples = (samplesARes.data ?? []) as TelemetrySample[]
  const compareSamples = compareLap
    ? ((samplesBRes.data ?? []) as TelemetrySample[])
    : null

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

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Lap telemetry
            </h2>
            <p className="text-muted-foreground text-sm">
              Synthesized at 20 Hz. Pick a second lap to overlay traces
              normalised to % of lap.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {sessionHasAnyTelemetry && selectedLap && (
              <>
                <LapSelector
                  sessionId={sessionId}
                  laps={lapOptions}
                  selectedLapId={selectedLap.id}
                />
                <CompareLapSelector
                  sessionId={sessionId}
                  laps={lapOptions}
                  selectedLapId={compareLap?.id ?? null}
                  primaryLapId={selectedLap.id}
                />
              </>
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
            <SpeedChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
            <ThrottleBrakeChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
            <RpmGearChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
            <TireTempsChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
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
