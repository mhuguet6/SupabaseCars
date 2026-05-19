"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import {
  sessionSchema,
  type SessionInput,
} from "@/lib/validation/session"

export type ActionResult = { error?: string }

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  return { supabase, user }
}

export async function createSessionAction(
  input: SessionInput
): Promise<ActionResult> {
  const parsed = sessionSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const { supabase, user } = await requireUser()
  const { data, error } = await supabase
    .from("sessions")
    .insert({ ...parsed.data, user_id: user.id })
    .select("id")
    .single()

  if (error) return { error: error.message }

  revalidatePath("/sessions")
  revalidatePath(`/garage/${parsed.data.car_id}`)
  redirect(`/sessions/${data.id}`)
}

export async function updateSessionAction(
  id: string,
  input: SessionInput
): Promise<ActionResult> {
  const parsed = sessionSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const { supabase } = await requireUser()
  const { error } = await supabase
    .from("sessions")
    .update(parsed.data)
    .eq("id", id)

  if (error) return { error: error.message }

  revalidatePath("/sessions")
  revalidatePath(`/sessions/${id}`)
  revalidatePath(`/garage/${parsed.data.car_id}`)
  redirect(`/sessions/${id}`)
}

export async function deleteSessionAction(
  id: string,
  carId: string
): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const { error } = await supabase.from("sessions").delete().eq("id", id)

  if (error) return { error: error.message }

  revalidatePath("/sessions")
  revalidatePath(`/garage/${carId}`)
  redirect(`/garage/${carId}`)
}
