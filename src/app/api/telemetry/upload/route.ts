import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import { parseTelemetryCsv } from "@/lib/telemetry/csv"

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const form = await req.formData()
  const lapId = form.get("lapId")
  const file = form.get("file")

  if (typeof lapId !== "string" || lapId.length === 0) {
    return NextResponse.json({ error: "Missing lapId" }, { status: 400 })
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large (max ${MAX_BYTES / 1024 / 1024} MB)` },
      { status: 413 }
    )
  }

  // Confirm the lap exists AND belongs to the caller. RLS would block the
  // insert anyway, but failing fast gives a clearer message.
  const { data: lap, error: lapErr } = await supabase
    .from("laps")
    .select("id, session_id")
    .eq("id", lapId)
    .maybeSingle()
  if (lapErr || !lap) {
    return NextResponse.json({ error: "Lap not found" }, { status: 404 })
  }

  // Refuse to merge with existing telemetry — user must wipe first.
  const { count: existing } = await supabase
    .from("telemetry_samples")
    .select("id", { head: true, count: "exact" })
    .eq("lap_id", lapId)
  if ((existing ?? 0) > 0) {
    return NextResponse.json(
      {
        error:
          "This lap already has telemetry. Delete it from the Telemetry page first.",
      },
      { status: 409 }
    )
  }

  const text = await file.text()
  const parsed = parseTelemetryCsv(text, lapId, user.id)
  if (parsed.errors.length > 0) {
    return NextResponse.json(
      {
        error: parsed.errors[0],
        allErrors: parsed.errors.slice(0, 10),
        rowCount: parsed.rowCount,
      },
      { status: 400 }
    )
  }
  if (parsed.samples.length === 0) {
    return NextResponse.json(
      { error: "CSV contained no valid rows" },
      { status: 400 }
    )
  }

  const CHUNK = 500
  for (let i = 0; i < parsed.samples.length; i += CHUNK) {
    const chunk = parsed.samples.slice(i, i + CHUNK)
    const { error } = await supabase.from("telemetry_samples").insert(chunk)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
  }

  revalidatePath(`/sessions/${lap.session_id}/telemetry`)
  return NextResponse.json({
    samplesInserted: parsed.samples.length,
    rowsRead: parsed.rowCount,
  })
}
