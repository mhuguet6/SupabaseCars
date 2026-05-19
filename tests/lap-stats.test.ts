import { describe, it, expect } from "vitest"
import { computeSessionStats } from "@/lib/stats/lap-stats"
import type { LapWithSectors } from "@/types/domain"

function lap(
  number: number,
  timeMs: number,
  opts: { isValid?: boolean; topSpeed?: number; sectors?: number[] } = {}
): LapWithSectors {
  return {
    id: `lap-${number}`,
    session_id: "s1",
    user_id: "u1",
    lap_number: number,
    lap_time_ms: timeMs,
    top_speed_kmh: opts.topSpeed ?? null,
    is_valid: opts.isValid ?? true,
    created_at: "2026-05-19T12:00:00Z",
    sectors:
      opts.sectors?.map((sectorTime, i) => ({
        id: `lap-${number}-s${i + 1}`,
        lap_id: `lap-${number}`,
        sector_number: i + 1,
        sector_time_ms: sectorTime,
      })) ?? [],
  }
}

describe("computeSessionStats", () => {
  it("handles empty laps", () => {
    const s = computeSessionStats([])
    expect(s.bestLapMs).toBeNull()
    expect(s.averageLapMs).toBeNull()
    expect(s.lastLapMs).toBeNull()
    expect(s.consistencyPct).toBeNull()
    expect(s.topSpeedKmh).toBeNull()
  })

  it("picks the fastest valid lap as best", () => {
    const laps = [
      lap(1, 90_000),
      lap(2, 85_000),
      lap(3, 87_000),
    ]
    const s = computeSessionStats(laps)
    expect(s.bestLapMs).toBe(85_000)
    expect(s.bestLapNumber).toBe(2)
  })

  it("excludes invalid laps from best/avg but counts them in total", () => {
    const laps = [
      lap(1, 80_000),
      lap(2, 70_000, { isValid: false }), // would be best, but invalid
      lap(3, 81_000),
    ]
    const s = computeSessionStats(laps)
    expect(s.bestLapMs).toBe(80_000)
    expect(s.averageLapMs).toBe(80_500)
    expect(s.totalLapCount).toBe(3)
    expect(s.validLapCount).toBe(2)
  })

  it("computes lap delta = last - best", () => {
    const laps = [lap(1, 85_000), lap(2, 84_500), lap(3, 84_800)]
    const s = computeSessionStats(laps)
    expect(s.bestLapMs).toBe(84_500)
    expect(s.lastLapMs).toBe(84_800)
    expect(s.lastLapDeltaMs).toBe(300)
  })

  it("consistency 100% when all laps identical, < 100% when scattered", () => {
    const tight = computeSessionStats([
      lap(1, 84_000),
      lap(2, 84_000),
      lap(3, 84_000),
    ])
    expect(tight.consistencyPct).toBe(100)

    const loose = computeSessionStats([
      lap(1, 80_000),
      lap(2, 90_000),
      lap(3, 85_000),
    ])
    expect(loose.consistencyPct).not.toBeNull()
    expect(loose.consistencyPct!).toBeLessThan(100)
  })

  it("picks max top speed across all laps (valid or not)", () => {
    const laps = [
      lap(1, 80_000, { topSpeed: 220.5 }),
      lap(2, 80_000, { topSpeed: 245.1, isValid: false }),
      lap(3, 80_000, { topSpeed: 240.0 }),
    ]
    expect(computeSessionStats(laps).topSpeedKmh).toBe(245.1)
  })

  it("computes theoretical best from personal-best sectors", () => {
    const laps = [
      lap(1, 90_000, { sectors: [30_000, 31_000, 29_000] }),
      lap(2, 88_500, { sectors: [29_500, 30_500, 28_500] }),
      lap(3, 89_000, { sectors: [30_000, 30_000, 29_000] }),
    ]
    const s = computeSessionStats(laps)
    // PB sectors: 29_500 + 30_000 + 28_500 = 88_000
    expect(s.theoreticalBestMs).toBe(88_000)
    expect(s.personalBestSectorsMs).toEqual({
      1: 29_500,
      2: 30_000,
      3: 28_500,
    })
  })

  it("returns null theoretical best when sectors are incomplete for a 3-sector track", () => {
    const laps = [
      lap(1, 90_000, { sectors: [30_000, 31_000] }), // missing S3
    ]
    expect(computeSessionStats(laps, 3).theoreticalBestMs).toBeNull()
  })

  it("without expectedSectorCount, infers max-sector-seen", () => {
    const laps = [lap(1, 60_000, { sectors: [30_000, 30_000] })]
    expect(computeSessionStats(laps).theoreticalBestMs).toBe(60_000)
  })
})
