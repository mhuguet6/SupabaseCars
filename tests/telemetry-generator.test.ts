import { describe, it, expect } from "vitest"
import { generateTelemetryForLap } from "@/lib/telemetry/generator"

const baseLap = {
  id: "lap-1",
  user_id: "u1",
  lap_time_ms: 90_000, // 90s lap
  top_speed_kmh: 280,
}

describe("generateTelemetryForLap", () => {
  it("returns roughly lap_time/sampleRate samples", () => {
    const samples = generateTelemetryForLap(baseLap, { sampleRateHz: 20 })
    // 90s @ 20Hz = 1800 samples (within a couple either way)
    expect(samples.length).toBeGreaterThanOrEqual(1799)
    expect(samples.length).toBeLessThanOrEqual(1801)
  })

  it("samples are sorted by t_ms strictly ascending", () => {
    const samples = generateTelemetryForLap(baseLap, { sampleRateHz: 10 })
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i].t_ms).toBeGreaterThan(samples[i - 1].t_ms)
    }
  })

  it("throttle and brake are never both nonzero", () => {
    const samples = generateTelemetryForLap(baseLap, { sampleRateHz: 10 })
    for (const s of samples) {
      expect((s.throttle_pct ?? 0) * (s.brake_pct ?? 0)).toBe(0)
    }
  })

  it("speed stays within 0..top_speed", () => {
    const samples = generateTelemetryForLap(baseLap, { sampleRateHz: 10 })
    for (const s of samples) {
      expect(s.speed_kmh!).toBeGreaterThanOrEqual(0)
      expect(s.speed_kmh!).toBeLessThanOrEqual(280 + 0.05)
    }
  })

  it("fuel decreases monotonically", () => {
    const samples = generateTelemetryForLap(baseLap, {
      sampleRateHz: 10,
      startFuelL: 40,
      fuelPerLapL: 2,
    })
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i].fuel_l!).toBeLessThanOrEqual(samples[i - 1].fuel_l!)
    }
    // Roughly 38 L by end of lap.
    expect(samples[samples.length - 1].fuel_l!).toBeCloseTo(38, 1)
  })

  it("gear is in 1..8", () => {
    const samples = generateTelemetryForLap(baseLap, { sampleRateHz: 10 })
    for (const s of samples) {
      expect(s.gear!).toBeGreaterThanOrEqual(1)
      expect(s.gear!).toBeLessThanOrEqual(8)
    }
  })

  it("falls back to a default top speed when lap.top_speed_kmh is null", () => {
    const samples = generateTelemetryForLap(
      { ...baseLap, top_speed_kmh: null },
      { sampleRateHz: 5 }
    )
    expect(samples.length).toBeGreaterThan(0)
    expect(samples[0].speed_kmh).not.toBeNull()
  })

  it("each sample carries the lap and user id forward", () => {
    const samples = generateTelemetryForLap(baseLap, { sampleRateHz: 5 })
    for (const s of samples) {
      expect(s.lap_id).toBe("lap-1")
      expect(s.user_id).toBe("u1")
    }
  })
})
