"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { lapSchema, type LapInput } from "@/lib/validation/lap"
import { generateTelemetryForLap } from "@/lib/telemetry/generator"
import type { TelemetrySampleInsert } from "@/types/domain"

export type ActionResult = { error?: string }

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  return { supabase, user }
}

export async function createLapAction(input: LapInput): Promise<ActionResult> {
  const parsed = lapSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const { supabase, user } = await requireUser()
  const { session_id, lap_time_ms, top_speed_kmh, sectors, is_valid } =
    parsed.data

  // Compute next lap_number. There's a tiny race window if two laps are
  // added concurrently — fine for a personal app, harden later if needed.
  const { data: last } = await supabase
    .from("laps")
    .select("lap_number")
    .eq("session_id", session_id)
    .order("lap_number", { ascending: false })
    .limit(1)
    .maybeSingle()

  const lap_number = (last?.lap_number ?? 0) + 1

  const { data: lap, error } = await supabase
    .from("laps")
    .insert({
      session_id,
      user_id: user.id,
      lap_number,
      lap_time_ms,
      top_speed_kmh,
      is_valid: is_valid ?? true,
    })
    .select("id")
    .single()

  if (error) return { error: error.message }

  const sectorRows = sectors
    .map((time, i) => ({
      lap_id: lap.id,
      sector_number: i + 1,
      sector_time_ms: time,
    }))
    .filter(
      (s): s is { lap_id: string; sector_number: number; sector_time_ms: number } =>
        s.sector_time_ms != null
    )

  if (sectorRows.length > 0) {
    const { error: sectorErr } = await supabase
      .from("sectors")
      .insert(sectorRows)
    if (sectorErr) return { error: sectorErr.message }
  }

  revalidatePath(`/sessions/${session_id}`)
  return {}
}

export async function toggleLapValidAction(
  lapId: string,
  isValid: boolean
): Promise<ActionResult> {
  const { supabase } = await requireUser()

  const { data: lap, error: readErr } = await supabase
    .from("laps")
    .update({ is_valid: isValid })
    .eq("id", lapId)
    .select("session_id")
    .single()

  if (readErr) return { error: readErr.message }
  revalidatePath(`/sessions/${lap.session_id}`)
  return {}
}

export async function deleteLapAction(
  lapId: string
): Promise<ActionResult> {
  const { supabase } = await requireUser()

  // Read session_id first so we know which path to revalidate.
  const { data: lap } = await supabase
    .from("laps")
    .select("session_id")
    .eq("id", lapId)
    .maybeSingle()

  const { error } = await supabase.from("laps").delete().eq("id", lapId)
  if (error) return { error: error.message }

  if (lap) revalidatePath(`/sessions/${lap.session_id}`)
  return {}
}

/**
 * Generate fake telemetry for every lap in this session that doesn't have
 * samples yet. Skips laps already populated. Inserts in chunks of 500 to
 * stay well under Supabase's payload limit.
 */
export async function generateSessionTelemetryAction(
  sessionId: string
): Promise<ActionResult & { lapsGenerated?: number; samplesInserted?: number }> {
  const { supabase, user } = await requireUser()

  // Pull every lap in this session.
  const { data: laps, error: lapsErr } = await supabase
    .from("laps")
    .select("id, user_id, lap_time_ms, top_speed_kmh")
    .eq("session_id", sessionId)

  if (lapsErr) return { error: lapsErr.message }
  if (!laps || laps.length === 0) {
    return { error: "No laps in this session — add laps first." }
  }

  // Which laps already have telemetry? Fetch a single sample per lap_id.
  const { data: existing, error: existingErr } = await supabase
    .from("telemetry_samples")
    .select("lap_id")
    .in(
      "lap_id",
      laps.map((l) => l.id)
    )

  if (existingErr) return { error: existingErr.message }
  const populated = new Set((existing ?? []).map((r) => r.lap_id))
  const targets = laps.filter((l) => !populated.has(l.id))

  if (targets.length === 0) {
    return { lapsGenerated: 0, samplesInserted: 0 }
  }

  // Generate every lap's samples, then bulk-insert in 500-row chunks.
  const all: TelemetrySampleInsert[] = []
  for (const lap of targets) {
    const samples = generateTelemetryForLap({
      id: lap.id,
      user_id: user.id,
      lap_time_ms: lap.lap_time_ms,
      top_speed_kmh: lap.top_speed_kmh,
    })
    all.push(...samples)
  }

  const CHUNK = 500
  for (let i = 0; i < all.length; i += CHUNK) {
    const chunk = all.slice(i, i + CHUNK)
    const { error } = await supabase.from("telemetry_samples").insert(chunk)
    if (error) return { error: error.message }
  }

  revalidatePath(`/sessions/${sessionId}`)
  revalidatePath(`/sessions/${sessionId}/telemetry`)
  return { lapsGenerated: targets.length, samplesInserted: all.length }
}

export async function deleteSessionTelemetryAction(
  sessionId: string
): Promise<ActionResult & { deleted?: number }> {
  const { supabase } = await requireUser()

  const { data: laps } = await supabase
    .from("laps")
    .select("id")
    .eq("session_id", sessionId)

  const lapIds = (laps ?? []).map((l) => l.id)
  if (lapIds.length === 0) return { deleted: 0 }

  const { error, count } = await supabase
    .from("telemetry_samples")
    .delete({ count: "exact" })
    .in("lap_id", lapIds)

  if (error) return { error: error.message }
  revalidatePath(`/sessions/${sessionId}`)
  revalidatePath(`/sessions/${sessionId}/telemetry`)
  return { deleted: count ?? 0 }
}
