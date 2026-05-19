import { describe, it, expect } from "vitest"
import { parseLapTime, formatLapTime, formatGap } from "@/lib/format"

describe("parseLapTime", () => {
  it("parses m:ss.SSS", () => {
    expect(parseLapTime("1:23.456")).toBe(83_456)
    expect(parseLapTime("0:59.999")).toBe(59_999)
    expect(parseLapTime("10:00.000")).toBe(600_000)
  })

  it("accepts comma as decimal separator", () => {
    expect(parseLapTime("1:23,456")).toBe(83_456)
  })

  it("parses plain seconds with decimal", () => {
    expect(parseLapTime("83.456")).toBe(83_456)
    expect(parseLapTime("0.001")).toBe(1)
  })

  it("parses plain integer as ms", () => {
    expect(parseLapTime("83456")).toBe(83_456)
  })

  it("returns null for empty/invalid", () => {
    expect(parseLapTime("")).toBeNull()
    expect(parseLapTime(null)).toBeNull()
    expect(parseLapTime("not a time")).toBeNull()
    expect(parseLapTime("1:60.000")).toBeNull() // seconds out of range
  })

  it("trims whitespace", () => {
    expect(parseLapTime("  1:23.456  ")).toBe(83_456)
  })
})

describe("formatLapTime", () => {
  it("renders minutes:seconds.ms when ≥ 60s", () => {
    expect(formatLapTime(83_456)).toBe("1:23.456")
    expect(formatLapTime(600_000)).toBe("10:00.000")
  })

  it("drops minute prefix when under a minute by default", () => {
    expect(formatLapTime(59_999)).toBe("59.999")
  })

  it("keeps minute prefix when alwaysMinutes is set", () => {
    expect(formatLapTime(59_999, { alwaysMinutes: true })).toBe("0:59.999")
    expect(formatLapTime(5_000, { alwaysMinutes: true })).toBe("0:05.000")
  })

  it("returns em dash for null", () => {
    expect(formatLapTime(null)).toBe("—")
    expect(formatLapTime(undefined)).toBe("—")
  })
})

describe("formatGap", () => {
  it("formats positive deltas with +", () => {
    expect(formatGap(234)).toBe("+0.234")
    expect(formatGap(1_012)).toBe("+1.012")
  })

  it("formats negative deltas with -", () => {
    expect(formatGap(-234)).toBe("-0.234")
  })

  it("zero gets explicit +0.000", () => {
    expect(formatGap(0)).toBe("+0.000")
  })
})
