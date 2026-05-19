// Time formatting + parsing. Lap times are stored as INTEGER MILLISECONDS
// everywhere in the app. Convert on the boundary (form input → ms, ms →
// display string) and never carry strings or floats through the codebase.

/**
 * Parse a lap-time string into milliseconds.
 * Accepts: "1:23.456", "1:23,456", "83.456", "83,456", "83456" (ms only).
 * Returns null if the input is empty, NaN, or invalid.
 */
export function parseLapTime(input: string | null | undefined): number | null {
  if (input == null) return null
  const s = input.trim().replace(",", ".")
  if (s.length === 0) return null

  // "m:ss.SSS" or "m:ss"
  const colon = s.indexOf(":")
  if (colon >= 0) {
    const minStr = s.slice(0, colon)
    const restStr = s.slice(colon + 1)
    const mins = parseInt(minStr, 10)
    const secs = parseFloat(restStr)
    if (!Number.isFinite(mins) || !Number.isFinite(secs)) return null
    if (mins < 0 || secs < 0 || secs >= 60) return null
    return Math.round(mins * 60_000 + secs * 1000)
  }

  // Plain seconds-with-decimal: "83.456"
  if (s.includes(".")) {
    const secs = parseFloat(s)
    if (!Number.isFinite(secs) || secs < 0) return null
    return Math.round(secs * 1000)
  }

  // Plain integer: treat as milliseconds (e.g. "83456")
  const ms = parseInt(s, 10)
  if (!Number.isFinite(ms) || ms < 0) return null
  return ms
}

/**
 * Format milliseconds as a lap time.
 * Default: "1:23.456" (or "23.456" if under a minute).
 * Pass `{ alwaysMinutes: true }` to keep the "0:" prefix for tables.
 */
export function formatLapTime(
  ms: number | null | undefined,
  opts: { alwaysMinutes?: boolean } = {}
): string {
  if (ms == null || !Number.isFinite(ms)) return "—"
  const sign = ms < 0 ? "-" : ""
  const abs = Math.abs(Math.round(ms))
  const mins = Math.floor(abs / 60_000)
  const secsTotal = (abs - mins * 60_000) / 1000

  if (mins === 0 && !opts.alwaysMinutes) {
    return `${sign}${secsTotal.toFixed(3)}`
  }
  // pad seconds to 2 integer digits, 3 decimal digits
  const secsStr = secsTotal.toFixed(3).padStart(6, "0") // "06.123"
  return `${sign}${mins}:${secsStr}`
}

/**
 * Format a delta (in ms) with explicit sign: "+0.234" or "-1.012".
 * Always seconds.milliseconds — gaps are typically small.
 */
export function formatGap(deltaMs: number | null | undefined): string {
  if (deltaMs == null || !Number.isFinite(deltaMs)) return "—"
  if (deltaMs === 0) return "+0.000"
  const sign = deltaMs > 0 ? "+" : "-"
  const abs = Math.abs(deltaMs) / 1000
  return `${sign}${abs.toFixed(3)}`
}
