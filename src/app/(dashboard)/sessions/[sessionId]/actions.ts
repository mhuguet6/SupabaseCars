"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { lapSchema, type LapInput } from "@/lib/validation/lap"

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
