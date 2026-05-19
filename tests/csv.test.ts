import { describe, it, expect } from "vitest"
import { parseTelemetryCsv } from "@/lib/telemetry/csv"

const LAP = "lap-1"
const USER = "user-1"

describe("parseTelemetryCsv", () => {
  it("parses a valid CSV with header and numeric cells", () => {
    const csv = [
      "t_ms,speed_kmh,throttle_pct,brake_pct,rpm,gear,tire_temp_fl,tire_temp_fr,tire_temp_rl,tire_temp_rr,fuel_l",
      "0,80.5,100,0,3500,2,75.2,77.8,75.1,76.5,40.00",
      "50,85.0,100,0,3800,2,75.3,77.9,75.2,76.6,39.99",
    ].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.errors).toEqual([])
    expect(r.samples).toHaveLength(2)
    expect(r.samples[0]).toMatchObject({
      lap_id: LAP,
      user_id: USER,
      t_ms: 0,
      speed_kmh: 80.5,
      throttle_pct: 100,
      gear: 2,
      fuel_l: 40,
    })
  })

  it("rejects missing required header", () => {
    const r = parseTelemetryCsv("speed_kmh,rpm\n80,3500", LAP, USER)
    expect(r.errors[0]).toMatch(/t_ms/)
    expect(r.samples).toHaveLength(0)
  })

  it("treats empty cells as null", () => {
    const csv = ["t_ms,speed_kmh,gear", "0,,3"].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.errors).toEqual([])
    expect(r.samples[0].speed_kmh).toBeNull()
    expect(r.samples[0].gear).toBe(3)
  })

  it("rejects out-of-range throttle", () => {
    const csv = ["t_ms,throttle_pct", "0,150"].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.errors[0]).toMatch(/throttle_pct/)
    expect(r.samples).toHaveLength(0)
  })

  it("accepts comma decimals (European)", () => {
    const csv = ["t_ms,speed_kmh", "0,82,5"].join("\n")
    // Note: CSV with comma decimal in unquoted form is ambiguous. We only
    // support comma decimals INSIDE a single cell (e.g. quoted), so this
    // particular case parses as 2 columns of values — we expect a header
    // count mismatch error from Papa. The real comma-decimal path is the
    // quoted version below.
    expect(parseTelemetryCsv(csv, LAP, USER).errors.length).toBeGreaterThan(0)

    const quoted = `t_ms,speed_kmh\n0,"82,5"`
    const r = parseTelemetryCsv(quoted, LAP, USER)
    expect(r.errors).toEqual([])
    expect(r.samples[0].speed_kmh).toBe(82.5)
  })

  it("sorts samples by t_ms", () => {
    const csv = ["t_ms,speed_kmh", "100,90", "0,80", "50,85"].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.samples.map((s) => s.t_ms)).toEqual([0, 50, 100])
  })

  it("ignores unknown columns", () => {
    const csv = ["t_ms,speed_kmh,nonsense_col", "0,80,foo"].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.errors).toEqual([])
    expect(r.samples[0].speed_kmh).toBe(80)
  })

  it("reports row number in errors (header counts as row 1)", () => {
    const csv = ["t_ms,gear", "0,1", "50,12"].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.errors[0]).toMatch(/Row 3/)
  })

  it("rejects bad numbers but keeps parsing later rows", () => {
    const csv = ["t_ms,speed_kmh", "0,abc", "50,90"].join("\n")
    const r = parseTelemetryCsv(csv, LAP, USER)
    expect(r.errors).toHaveLength(1)
    expect(r.samples).toHaveLength(1)
    expect(r.samples[0].t_ms).toBe(50)
  })
})
