import { describe, it, expect } from "vitest"
import { pearson, analyzeTrack } from "@/lib/insights/track-analysis"
import type { Car } from "@/types/domain"

function car(overrides: Partial<Car> & { id: string }): Car {
  return {
    user_id: "u1",
    name: overrides.id,
    manufacturer: null,
    model: "Test Model",
    year: 2024,
    color: null,
    category: null,
    drivetrain: "RWD",
    power_hp: null,
    weight_kg: null,
    notes: null,
    created_at: "2026-05-19T00:00:00Z",
    ...overrides,
  }
}

describe("pearson correlation", () => {
  it("returns ~+1 for perfectly correlated arrays", () => {
    const r = pearson([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])
    expect(r).toBeCloseTo(1, 5)
  })

  it("returns ~-1 for anti-correlated arrays", () => {
    const r = pearson([1, 2, 3, 4, 5], [10, 8, 6, 4, 2])
    expect(r).toBeCloseTo(-1, 5)
  })

  it("returns null for fewer than 3 pairs", () => {
    expect(pearson([1, 2], [3, 4])).toBeNull()
  })

  it("skips null pairs", () => {
    const r = pearson([1, 2, null, 4, 5], [2, 4, 6, 8, 10])
    expect(r).toBeCloseTo(1, 5)
  })
})

describe("analyzeTrack", () => {
  const track = { id: "t1", name: "Test Track", length_m: 5000 }

  it("recommends cars not yet driven", () => {
    const driven = car({ id: "c-driven", power_hp: 400, weight_kg: 1200 })
    const undriven = car({ id: "c-fast", power_hp: 800, weight_kg: 1000 })
    const slow = car({ id: "c-slow", power_hp: 200, weight_kg: 1800 })

    const result = analyzeTrack({
      track,
      garageCars: [driven, undriven, slow],
      carBests: [{ car: driven, bestLapMs: 90_000 }],
    })

    const recommendedIds = result.recommended.map((r) => r.car.id)
    expect(recommendedIds).toContain("c-fast")
    expect(recommendedIds).not.toContain("c-driven") // already driven, never recommend
  })

  it("picks the fastest 3 as top driven", () => {
    const cars = [
      car({ id: "a", power_hp: 500, weight_kg: 1500 }),
      car({ id: "b", power_hp: 500, weight_kg: 1500 }),
      car({ id: "c", power_hp: 500, weight_kg: 1500 }),
      car({ id: "d", power_hp: 500, weight_kg: 1500 }),
    ]
    const result = analyzeTrack({
      track,
      garageCars: cars,
      carBests: [
        { car: cars[0], bestLapMs: 95_000 },
        { car: cars[1], bestLapMs: 90_000 },
        { car: cars[2], bestLapMs: 100_000 },
        { car: cars[3], bestLapMs: 88_000 },
      ],
    })
    expect(result.topDriven.map((t) => t.car.id)).toEqual(["d", "b", "a"])
    expect(result.topDriven[0].gapToBestMs).toBe(0)
    expect(result.topDriven[1].gapToBestMs).toBe(2_000)
  })

  it("falls back to length-based profile when data is too sparse", () => {
    const r = analyzeTrack({
      track,
      garageCars: [],
      carBests: [],
    })
    expect(r.profile.basis).toBe("heuristic")
    expect(r.profile.label).toBe("Balanced") // 5000m falls in the middle bucket
  })

  it("detects 'power-to-weight matters' when fast cars are high-hp/t", () => {
    // Decouple weight from lap times: weight is not monotonic with speed,
    // but power-to-weight is. Forces PtW to be the dominant signal.
    const cars = [
      car({ id: "a", power_hp: 200, weight_kg: 1500 }), // 133 hp/t  slow
      car({ id: "b", power_hp: 300, weight_kg: 1200 }), // 250        slower
      car({ id: "c", power_hp: 500, weight_kg: 1500 }), // 333        mid
      car({ id: "d", power_hp: 800, weight_kg: 1200 }), // 667        fast
      car({ id: "e", power_hp: 1200, weight_kg: 1000 }), // 1200       fastest
    ]
    const r = analyzeTrack({
      track,
      garageCars: cars,
      carBests: [
        { car: cars[0], bestLapMs: 100_000 },
        { car: cars[1], bestLapMs: 95_000 },
        { car: cars[2], bestLapMs: 92_000 },
        { car: cars[3], bestLapMs: 85_000 },
        { car: cars[4], bestLapMs: 78_000 },
      ],
    })
    expect(r.profile.basis).toBe("data")
    expect(r.profile.label.toLowerCase()).toContain("power-to-weight")
    expect(r.correlations.powerToWeight.direction).toBe("faster")
  })
})
