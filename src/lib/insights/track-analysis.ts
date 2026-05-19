import type { Car } from "@/types/domain"

// Pearson correlation between two equally-sized numeric arrays. Returns
// null if there aren't enough non-null pairs (we need at least 3 for it
// to mean anything) or if either array has zero variance.
export function pearson(xs: (number | null | undefined)[], ys: (number | null | undefined)[]): number | null {
  if (xs.length !== ys.length) return null
  const pairs: [number, number][] = []
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]
    const y = ys[i]
    if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) continue
    pairs.push([x, y])
  }
  if (pairs.length < 3) return null

  const n = pairs.length
  const meanX = pairs.reduce((s, [x]) => s + x, 0) / n
  const meanY = pairs.reduce((s, [, y]) => s + y, 0) / n
  let num = 0,
    sx = 0,
    sy = 0
  for (const [x, y] of pairs) {
    const dx = x - meanX
    const dy = y - meanY
    num += dx * dy
    sx += dx * dx
    sy += dy * dy
  }
  const denom = Math.sqrt(sx * sy)
  if (denom === 0) return null
  return num / denom
}

// One car's best valid lap at the track (already computed by the caller).
export type CarLapAtTrack = {
  car: Car
  bestLapMs: number
}

export type Correlation = {
  /** Pearson r ∈ [-1, 1] */
  r: number | null
  /** Plain-English magnitude bucket */
  magnitude: "negligible" | "weak" | "moderate" | "strong"
  /** "more of this spec → faster" if r < 0, else "more → slower" */
  direction: "faster" | "slower" | "neutral"
}

function describeR(r: number | null): Correlation {
  if (r == null) return { r: null, magnitude: "negligible", direction: "neutral" }
  const a = Math.abs(r)
  const magnitude: Correlation["magnitude"] =
    a < 0.2 ? "negligible" : a < 0.4 ? "weak" : a < 0.7 ? "moderate" : "strong"
  const direction: Correlation["direction"] =
    r < -0.1 ? "faster" : r > 0.1 ? "slower" : "neutral"
  return { r, magnitude, direction }
}

export type TrackProfile = {
  label: string
  description: string
  /** `data` = derived from your actual laps; `heuristic` = guessed from track length only. */
  basis: "data" | "heuristic"
}

function profileFromLength(lengthM: number | null): TrackProfile {
  if (lengthM == null) {
    return {
      label: "Unknown",
      description: "No track length on file.",
      basis: "heuristic",
    }
  }
  if (lengthM < 4000) {
    return {
      label: "Tight & technical",
      description:
        "Short layout. Agility and corner speed usually outweigh raw straight-line power.",
      basis: "heuristic",
    }
  }
  if (lengthM > 6000) {
    return {
      label: "Long & power-favouring",
      description:
        "Long lap with extended straights. Power and aerodynamic efficiency tend to matter most.",
      basis: "heuristic",
    }
  }
  return {
    label: "Balanced",
    description:
      "Medium-length layout. Cars with a strong power-to-weight ratio usually do well.",
    basis: "heuristic",
  }
}

function profileFromData(
  data: CarLapAtTrack[],
  fallback: TrackProfile
): TrackProfile {
  if (data.length < 4) return fallback // not enough samples to be honest

  const powers = data.map((d) => d.car.power_hp)
  const weights = data.map((d) => d.car.weight_kg)
  const ptw = data.map((d) =>
    d.car.power_hp != null && d.car.weight_kg != null
      ? (d.car.power_hp / d.car.weight_kg) * 1000
      : null
  )
  const lapsMs = data.map((d) => d.bestLapMs)

  const rPower = describeR(pearson(powers, lapsMs))
  const rWeight = describeR(pearson(weights, lapsMs))
  const rPtw = describeR(pearson(ptw, lapsMs))

  // Each candidate carries both ends of the spectrum: what makes a car
  // fast here. The direction tells us which end "matters" — `r < 0`
  // means "more spec → faster lap" (use highTrait), `r > 0` means
  // "more spec → slower lap" (use lowTrait).
  type Cand = {
    name: string
    c: Correlation
    highTrait: string // spoken when high values of this spec = fast
    lowTrait: string // spoken when low values of this spec = fast
    preference: number // tiebreaker — PtW is the most useful composite, prefer it slightly
  }
  const candidates: Cand[] = [
    {
      name: "Power-to-weight",
      c: rPtw,
      highTrait: "high hp/t",
      lowTrait: "low hp/t",
      preference: 0.05,
    },
    {
      name: "Weight",
      c: rWeight,
      highTrait: "heavy",
      lowTrait: "lightweight",
      preference: 0,
    },
    {
      name: "Power",
      c: rPower,
      highTrait: "high-power",
      lowTrait: "low-power",
      preference: 0,
    },
  ]

  const ranked = candidates
    .filter(
      (s) =>
        s.c.r != null &&
        s.c.magnitude !== "negligible" &&
        s.c.direction !== "neutral"
    )
    .sort((a, b) => Math.abs(b.c.r!) + b.preference - (Math.abs(a.c.r!) + a.preference))

  const top = ranked[0]
  if (!top) return fallback

  const winningTrait = top.c.direction === "faster" ? top.highTrait : top.lowTrait

  return {
    label: `${capitalise(top.name)} matters here`,
    description: `Across your laps at this track, ${winningTrait} cars tend to be faster (${top.c.magnitude} ${top.name.toLowerCase()} signal).`,
    basis: "data",
  }
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export type TrackInsights = {
  trackId: string
  trackName: string
  trackLengthM: number | null
  drivenCount: number
  profile: TrackProfile
  correlations: {
    powerToWeight: Correlation
    weight: Correlation
    power: Correlation
  }
  bestDrivetrain: { name: string; avgLapMs: number; count: number } | null
  topDriven: { car: Car; bestLapMs: number; gapToBestMs: number }[]
  recommended: { car: Car; reason: string }[]
}

export function analyzeTrack(input: {
  track: { id: string; name: string; length_m: number | null }
  garageCars: Car[]
  carBests: CarLapAtTrack[]
}): TrackInsights {
  const { track, garageCars, carBests } = input

  const fallbackProfile = profileFromLength(track.length_m)
  const profile = profileFromData(carBests, fallbackProfile)

  // Sort fastest → slowest
  const sorted = [...carBests].sort((a, b) => a.bestLapMs - b.bestLapMs)
  const fastestMs = sorted[0]?.bestLapMs ?? null
  const topDriven = sorted.slice(0, 3).map((d) => ({
    car: d.car,
    bestLapMs: d.bestLapMs,
    gapToBestMs: fastestMs == null ? 0 : d.bestLapMs - fastestMs,
  }))

  // Per-drivetrain average
  const byDrivetrain = new Map<string, number[]>()
  for (const d of carBests) {
    const dt = d.car.drivetrain
    if (!dt) continue
    const arr = byDrivetrain.get(dt) ?? []
    arr.push(d.bestLapMs)
    byDrivetrain.set(dt, arr)
  }
  let bestDrivetrain: TrackInsights["bestDrivetrain"] = null
  for (const [name, arr] of byDrivetrain) {
    if (arr.length < 2) continue // need at least 2 samples to be meaningful
    const avg = Math.round(arr.reduce((s, n) => s + n, 0) / arr.length)
    if (!bestDrivetrain || avg < bestDrivetrain.avgLapMs) {
      bestDrivetrain = { name, avgLapMs: avg, count: arr.length }
    }
  }

  const correlations = {
    powerToWeight: describeR(
      pearson(
        carBests.map((d) =>
          d.car.power_hp != null && d.car.weight_kg != null
            ? (d.car.power_hp / d.car.weight_kg) * 1000
            : null
        ),
        carBests.map((d) => d.bestLapMs)
      )
    ),
    weight: describeR(
      pearson(carBests.map((d) => d.car.weight_kg), carBests.map((d) => d.bestLapMs))
    ),
    power: describeR(
      pearson(carBests.map((d) => d.car.power_hp), carBests.map((d) => d.bestLapMs))
    ),
  }

  // Recommendations: cars in the garage you HAVEN'T driven here yet,
  // ranked by the strongest signal at this track. If we don't have a
  // signal, fall back to hp/t.
  const drivenIds = new Set(carBests.map((d) => d.car.id))
  const notDriven = garageCars.filter((c) => !drivenIds.has(c.id))

  let ranker: (c: Car) => number
  let reasonLabel: string
  if (
    correlations.powerToWeight.r != null &&
    correlations.powerToWeight.direction === "faster" &&
    correlations.powerToWeight.magnitude !== "negligible"
  ) {
    ranker = (c) =>
      c.power_hp != null && c.weight_kg != null
        ? (c.power_hp / c.weight_kg) * 1000
        : -Infinity
    reasonLabel = "high hp/t fits this track"
  } else if (
    correlations.weight.r != null &&
    correlations.weight.direction === "slower" &&
    correlations.weight.magnitude !== "negligible"
  ) {
    // weight → slower means lighter cars are faster; rank by -weight
    ranker = (c) => (c.weight_kg != null ? -c.weight_kg : -Infinity)
    reasonLabel = "light enough for this track"
  } else if (
    correlations.power.r != null &&
    correlations.power.direction === "faster" &&
    correlations.power.magnitude !== "negligible"
  ) {
    ranker = (c) => (c.power_hp != null ? c.power_hp : -Infinity)
    reasonLabel = "high power suits this track"
  } else {
    // No signal — default to hp/t which is a generally useful metric
    ranker = (c) =>
      c.power_hp != null && c.weight_kg != null
        ? (c.power_hp / c.weight_kg) * 1000
        : -Infinity
    reasonLabel = "best power-to-weight in your garage"
  }

  const recommended = [...notDriven]
    .sort((a, b) => ranker(b) - ranker(a))
    .slice(0, 3)
    .map((car) => ({ car, reason: reasonLabel }))

  return {
    trackId: track.id,
    trackName: track.name,
    trackLengthM: track.length_m,
    drivenCount: carBests.length,
    profile,
    correlations,
    bestDrivetrain,
    topDriven,
    recommended,
  }
}
