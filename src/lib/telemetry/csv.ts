import Papa from "papaparse"
import type { TelemetrySampleInsert } from "@/types/domain"

export type CsvParseResult = {
  samples: TelemetrySampleInsert[]
  errors: string[]
  rowCount: number
}

// Columns we know how to ingest. Header is case-insensitive; extras are
// ignored so users can paste an exported CSV without scrubbing first.
const KNOWN_COLUMNS = [
  "t_ms",
  "speed_kmh",
  "throttle_pct",
  "brake_pct",
  "rpm",
  "gear",
  "tire_temp_fl",
  "tire_temp_fr",
  "tire_temp_rl",
  "tire_temp_rr",
  "fuel_l",
] as const

type Col = (typeof KNOWN_COLUMNS)[number]

const INT_COLS = new Set<Col>(["t_ms", "throttle_pct", "brake_pct", "rpm", "gear"])

function parseNum(raw: string | null | undefined): number | null {
  if (raw == null) return null
  const s = String(raw).trim().replace(",", ".")
  if (s.length === 0) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}

function inRange(v: number, min: number, max: number): boolean {
  return v >= min && v <= max
}

/**
 * Parse a telemetry CSV string into rows ready for insert.
 * The caller is responsible for lap_id + user_id (added per-row here).
 *
 * Validation rules:
 *  - Header must include "t_ms"
 *  - t_ms must be a non-negative integer
 *  - throttle_pct, brake_pct in [0, 100]
 *  - gear in [0, 8]
 *  - rpm >= 0
 *  - Other numerics may be any finite number
 *  - Empty cells → null
 *  - Unknown columns are silently ignored
 */
export function parseTelemetryCsv(
  csvText: string,
  lapId: string,
  userId: string
): CsvParseResult {
  const errors: string[] = []
  const samples: TelemetrySampleInsert[] = []

  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  })

  if (result.errors.length > 0) {
    for (const e of result.errors.slice(0, 5)) {
      errors.push(`Parse error at row ${e.row ?? "?"}: ${e.message}`)
    }
  }

  const headers = result.meta?.fields ?? []
  if (!headers.includes("t_ms")) {
    errors.push("CSV is missing required column 't_ms'.")
    return { samples, errors, rowCount: result.data.length }
  }

  for (let i = 0; i < result.data.length; i++) {
    const row = result.data[i]
    const rowNum = i + 2 // +2 = 1 for 0-index, 1 for header row

    const values: Partial<Record<Col, number | null>> = {}
    let rowErr: string | null = null

    for (const col of KNOWN_COLUMNS) {
      const raw = row[col]
      const n = parseNum(raw)
      if (Number.isNaN(n)) {
        rowErr = `Row ${rowNum}: column '${col}' is not a valid number ("${raw}")`
        break
      }
      if (n != null && INT_COLS.has(col) && !Number.isInteger(n)) {
        // Allow integer values to come in as "100.0" — round transparently.
        values[col] = Math.round(n)
      } else {
        values[col] = n
      }
    }
    if (rowErr) {
      errors.push(rowErr)
      continue
    }

    const t_ms = values.t_ms
    if (t_ms == null) {
      errors.push(`Row ${rowNum}: t_ms is required.`)
      continue
    }
    if (t_ms < 0) {
      errors.push(`Row ${rowNum}: t_ms must be non-negative.`)
      continue
    }
    const throttle = values.throttle_pct
    if (throttle != null && !inRange(throttle, 0, 100)) {
      errors.push(`Row ${rowNum}: throttle_pct must be 0..100, got ${throttle}.`)
      continue
    }
    const brake = values.brake_pct
    if (brake != null && !inRange(brake, 0, 100)) {
      errors.push(`Row ${rowNum}: brake_pct must be 0..100, got ${brake}.`)
      continue
    }
    const gear = values.gear
    if (gear != null && !inRange(gear, 0, 8)) {
      errors.push(`Row ${rowNum}: gear must be 0..8, got ${gear}.`)
      continue
    }
    const rpm = values.rpm
    if (rpm != null && rpm < 0) {
      errors.push(`Row ${rowNum}: rpm must be >= 0.`)
      continue
    }

    samples.push({
      lap_id: lapId,
      user_id: userId,
      t_ms,
      speed_kmh: values.speed_kmh ?? null,
      throttle_pct: throttle ?? null,
      brake_pct: brake ?? null,
      rpm: rpm ?? null,
      gear: gear ?? null,
      tire_temp_fl: values.tire_temp_fl ?? null,
      tire_temp_fr: values.tire_temp_fr ?? null,
      tire_temp_rl: values.tire_temp_rl ?? null,
      tire_temp_rr: values.tire_temp_rr ?? null,
      fuel_l: values.fuel_l ?? null,
    })
  }

  // Sort by t_ms so the inserted trace is well-ordered regardless of source.
  samples.sort((a, b) => a.t_ms - b.t_ms)
  return { samples, errors, rowCount: result.data.length }
}
