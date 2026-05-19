import type { Lap, TelemetrySampleInsert } from "@/types/domain"

type GenOptions = {
  /** Samples per second. Default 20 Hz → one sample every 50 ms. */
  sampleRateHz?: number
  /** Number of distinct corners modelled around the lap. */
  cornerCount?: number
  /** Starting fuel (litres). Drops linearly across the lap. */
  startFuelL?: number
  /** Litres burnt across a single lap. */
  fuelPerLapL?: number
}

const round = (n: number, places: number) => {
  const k = 10 ** places
  return Math.round(n * k) / k
}

// Smooth 0..1 curve — used to round off the speed dip approaching/leaving corners.
function smoothstep(x: number): number {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

/**
 * Synthesize one lap of telemetry from a lap row.
 *
 * Model:
 *   - Lap is split into `cornerCount` equally spaced corners. Around each
 *     corner the car brakes (throttle 0, brake high) and slows to ~30% of
 *     top speed, then accelerates back up.
 *   - Throttle and brake are mutually exclusive — only one is nonzero
 *     at any sample.
 *   - Gear scales linearly with speed (1..8).
 *   - RPM is f(speed, gear) plus a touch of noise.
 *   - Tire temps drift up across the lap. Front-right runs ~3°C hotter
 *     to mimic typical loading on a right-hand-corner-heavy track.
 *   - Fuel decreases monotonically.
 *
 * Deliberately simple — it's plausible, not physically accurate.
 */
export function generateTelemetryForLap(
  lap: Pick<Lap, "id" | "user_id" | "lap_time_ms" | "top_speed_kmh">,
  opts: GenOptions = {}
): TelemetrySampleInsert[] {
  const sampleHz = opts.sampleRateHz ?? 20
  const dtMs = 1000 / sampleHz
  const totalSamples = Math.max(1, Math.ceil(lap.lap_time_ms / dtMs))
  const cornerCount = opts.cornerCount ?? 8
  const topSpeed = lap.top_speed_kmh ?? 250
  const startFuel = opts.startFuelL ?? 40
  const fuelPerLap = opts.fuelPerLapL ?? 2

  // Place corners evenly around the lap as fractional positions in [0, 1).
  const corners = Array.from(
    { length: cornerCount },
    (_, i) => (i + 0.5) / cornerCount
  )

  const samples: TelemetrySampleInsert[] = []

  for (let i = 0; i < totalSamples; i++) {
    const tMs = Math.min(lap.lap_time_ms, Math.round(i * dtMs))
    const tFrac = tMs / lap.lap_time_ms // 0..1 progress through lap

    // Find the nearest corner and how far from it (in fractional units).
    let nearestCornerIdx = 0
    let minDist = Infinity
    for (let c = 0; c < corners.length; c++) {
      const d = Math.abs(corners[c] - tFrac)
      if (d < minDist) {
        minDist = d
        nearestCornerIdx = c
      }
    }
    // "Phase" = 1 at corner apex, → 0 at midpoint between corners.
    const cornerWindow = 0.5 / cornerCount
    const proximity = 1 - Math.min(1, minDist / cornerWindow)
    const isAfterCorner = tFrac > corners[nearestCornerIdx]

    // Speed: ~30% top in corner, top speed between corners.
    const speed = topSpeed * (0.3 + 0.7 * (1 - smoothstep(proximity)))

    // Throttle vs brake: braking before corner, throttle after.
    let throttle: number
    let brake: number
    if (proximity > 0.05 && !isAfterCorner) {
      brake = Math.round(100 * smoothstep(proximity))
      throttle = 0
    } else {
      brake = 0
      // Throttle ramps up out of the corner, full between corners.
      throttle = Math.round(100 * (1 - smoothstep(proximity * 0.7)))
    }

    // Gear (1..8) scales with speed.
    const gear = Math.max(
      1,
      Math.min(8, Math.floor((speed / topSpeed) * 7) + 1)
    )

    // RPM: peaks ~9000 at top of each gear, dips on shift. Simple model:
    // 2000..9000 mapped from the in-gear speed fraction.
    const speedPerGear = topSpeed / 8
    const inGearFrac = ((speed - (gear - 1) * speedPerGear) / speedPerGear) %
      1
    const rpm = Math.round(2000 + inGearFrac * 7000 + (Math.random() - 0.5) * 200)

    // Tire temps: rise from ~70°C → ~95°C, with FR slightly hotter.
    const baseTemp = 70 + tFrac * 25
    const tire_temp_fl = round(baseTemp + Math.random() * 2, 1)
    const tire_temp_fr = round(baseTemp + 3 + Math.random() * 2, 1)
    const tire_temp_rl = round(baseTemp + 0.5 + Math.random() * 2, 1)
    const tire_temp_rr = round(baseTemp + 2 + Math.random() * 2, 1)

    // Fuel: monotonic linear decrease.
    const fuel_l = round(Math.max(0, startFuel - tFrac * fuelPerLap), 2)

    samples.push({
      lap_id: lap.id,
      user_id: lap.user_id,
      t_ms: tMs,
      speed_kmh: round(speed, 1),
      throttle_pct: Math.max(0, Math.min(100, throttle)),
      brake_pct: Math.max(0, Math.min(100, brake)),
      rpm,
      gear,
      tire_temp_fl,
      tire_temp_fr,
      tire_temp_rl,
      tire_temp_rr,
      fuel_l,
    })
  }

  return samples
}
