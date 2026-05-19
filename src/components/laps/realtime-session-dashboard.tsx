"use client"

import { Radio } from "lucide-react"

import type { LapWithSectors } from "@/types/domain"
import { computeSessionStats } from "@/lib/stats/lap-stats"
import { useRealtimeLaps } from "@/hooks/use-realtime-laps"
import { KpiGrid } from "@/components/stats/kpi-grid"
import { LapQuickAdd } from "@/components/laps/lap-quick-add"
import { LapTable } from "@/components/laps/lap-table"
import { LapProgressionChart } from "@/components/charts/lap-progression-chart"
import { SectorCompareChart } from "@/components/charts/sector-compare-chart"

export function RealtimeSessionDashboard({
  sessionId,
  sectorCount,
  initialLaps,
}: {
  sessionId: string
  sectorCount: number
  initialLaps: LapWithSectors[]
}) {
  const { laps, isLive } = useRealtimeLaps(sessionId, initialLaps)
  const stats = computeSessionStats(laps, sectorCount)

  return (
    <>
      <div className="flex items-center justify-end -mb-2">
        <LiveBadge live={isLive} />
      </div>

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

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold">Laps</h3>
        <LapQuickAdd sessionId={sessionId} sectorCount={sectorCount} />
        <LapTable
          laps={laps}
          sectorCount={sectorCount}
          bestLapMs={stats.bestLapMs}
          personalBestSectorsMs={stats.personalBestSectorsMs}
        />
      </section>
    </>
  )
}

function LiveBadge({ live }: { live: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs ${
        live
          ? "bg-green-500/15 text-green-400"
          : "bg-muted text-muted-foreground"
      }`}
      title={
        live
          ? "Subscribed to live updates — changes from other tabs appear here"
          : "Connecting…"
      }
    >
      <Radio
        className={`size-3 ${live ? "animate-pulse" : ""}`}
      />
      {live ? "Live" : "Connecting…"}
    </span>
  )
}
