import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, FileText, Sparkles } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { TelemetrySample } from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import { GenerateTelemetryButton } from "@/components/telemetry/generate-telemetry-button"
import { CsvUploadButton } from "@/components/telemetry/csv-upload-button"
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

  // One HEAD count per lap to avoid the Supabase 1000-row response cap
  // (a bulk select on telemetry_samples would only ever see one lap).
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

  // Selected lap: requested > best lap with telemetry > first lap with
  // telemetry > first lap overall.
  const selectedLap =
    laps.find((l) => l.id === requestedLapId) ??
    sortedByTime[0] ??
    laps.find((l) => lapsWithTelemetry.has(l.id)) ??
    laps[0] ??
    null

  const selectedHasTelemetry = selectedLap
    ? lapsWithTelemetry.has(selectedLap.id)
    : false

  const compareLap =
    requestedCompareLapId &&
    requestedCompareLapId !== selectedLap?.id &&
    lapsWithTelemetry.has(requestedCompareLapId)
      ? laps.find((l) => l.id === requestedCompareLapId) ?? null
      : null

  const [samplesARes, samplesBRes] = await Promise.all([
    selectedLap && selectedHasTelemetry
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
              Synthesize fake telemetry or{" "}
              <a
                href="/sample-telemetry.csv"
                download
                className="underline underline-offset-2"
              >
                upload your own CSV
              </a>{" "}
              ({" "}
              <a
                href="/sample-telemetry.csv"
                download
                className="underline underline-offset-2"
              >
                sample format
              </a>
              ).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {laps.length > 0 && selectedLap && (
              <LapSelector
                sessionId={sessionId}
                laps={lapOptions}
                selectedLapId={selectedLap.id}
              />
            )}
            {sessionHasAnyTelemetry && selectedLap && selectedHasTelemetry && (
              <CompareLapSelector
                sessionId={sessionId}
                laps={lapOptions}
                selectedLapId={compareLap?.id ?? null}
                primaryLapId={selectedLap.id}
              />
            )}
            <GenerateTelemetryButton
              sessionId={sessionId}
              hasTelemetry={sessionHasAnyTelemetry}
            />
            {selectedLap && (
              <CsvUploadButton
                lapId={selectedLap.id}
                disabled={selectedHasTelemetry}
              />
            )}
          </div>
        </div>

        {laps.length === 0 ? (
          <EmptyNoLaps />
        ) : !selectedHasTelemetry || samples.length === 0 ? (
          <EmptyNoTelemetryForLap
            lapNumber={selectedLap?.lap_number ?? 0}
            sessionHasAny={sessionHasAnyTelemetry}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <SpeedChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap!.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
            <ThrottleBrakeChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap!.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
            <RpmGearChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap!.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
            <TireTempsChart
              samples={samples}
              compareSamples={compareSamples}
              primaryLapNumber={selectedLap!.lap_number}
              compareLapNumber={compareLap?.lap_number}
            />
          </div>
        )}
      </main>
    </>
  )
}

function EmptyNoLaps() {
  return (
    <div className="border-border/60 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-12 text-center">
      <FileText className="text-muted-foreground size-8" />
      <p className="text-muted-foreground text-sm">
        This session has no laps yet. Add laps on the session page first.
      </p>
    </div>
  )
}

function EmptyNoTelemetryForLap({
  lapNumber,
  sessionHasAny,
}: {
  lapNumber: number
  sessionHasAny: boolean
}) {
  return (
    <div className="border-border/60 flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed p-12 text-center">
      <div className="bg-muted text-muted-foreground flex size-16 items-center justify-center rounded-full">
        <Sparkles className="size-7" />
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">
          {sessionHasAny
            ? `No telemetry for Lap ${lapNumber}`
            : "No telemetry yet"}
        </h3>
        <p className="text-muted-foreground max-w-md text-sm">
          Click <strong>Generate telemetry</strong> above to synthesize traces
          for every lap, or <strong>Upload CSV</strong> to import real data for
          Lap {lapNumber}.
        </p>
      </div>
    </div>
  )
}
