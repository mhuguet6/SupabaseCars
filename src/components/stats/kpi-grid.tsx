import type { SessionStats } from "@/lib/stats/lap-stats"
import { formatGap, formatLapTime } from "@/lib/format"

function StatCard({
  label,
  value,
  hint,
  emphasis,
}: {
  label: string
  value: string
  hint?: string
  emphasis?: "good" | "bad"
}) {
  const color =
    emphasis === "good"
      ? "text-violet-400"
      : emphasis === "bad"
        ? "text-destructive"
        : ""
  return (
    <div className="bg-card rounded-lg border p-3">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className={`mt-1 font-mono text-lg font-semibold ${color}`}>
        {value}
      </div>
      {hint && (
        <div className="text-muted-foreground text-xs">{hint}</div>
      )}
    </div>
  )
}

export function KpiGrid({ stats }: { stats: SessionStats }) {
  const deltaSign =
    stats.lastLapDeltaMs == null
      ? undefined
      : stats.lastLapDeltaMs === 0
        ? "good"
        : stats.lastLapDeltaMs < 0
          ? "good"
          : "bad"

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <StatCard
        label="Best lap"
        value={formatLapTime(stats.bestLapMs, { alwaysMinutes: true })}
        hint={
          stats.bestLapNumber != null ? `Lap ${stats.bestLapNumber}` : undefined
        }
        emphasis={stats.bestLapMs != null ? "good" : undefined}
      />
      <StatCard
        label="Average"
        value={formatLapTime(stats.averageLapMs, { alwaysMinutes: true })}
        hint={`${stats.validLapCount} valid lap${stats.validLapCount === 1 ? "" : "s"}`}
      />
      <StatCard
        label="Last lap"
        value={formatLapTime(stats.lastLapMs, { alwaysMinutes: true })}
        hint={
          stats.lastLapDeltaMs == null
            ? undefined
            : `Δ ${formatGap(stats.lastLapDeltaMs)}`
        }
        emphasis={deltaSign as "good" | "bad" | undefined}
      />
      <StatCard
        label="Top speed"
        value={
          stats.topSpeedKmh != null ? `${stats.topSpeedKmh.toFixed(1)} km/h` : "—"
        }
      />
      <StatCard
        label="Consistency"
        value={
          stats.consistencyPct != null ? `${stats.consistencyPct}%` : "—"
        }
        hint={
          stats.consistencyStdMs != null
            ? `σ ${(stats.consistencyStdMs / 1000).toFixed(3)}s`
            : undefined
        }
      />
      <StatCard
        label="Theoretical best"
        value={formatLapTime(stats.theoreticalBestMs, { alwaysMinutes: true })}
        hint="Sum of PB sectors"
      />
    </div>
  )
}
