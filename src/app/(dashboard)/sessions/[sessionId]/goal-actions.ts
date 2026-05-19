"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { goalSchema, type GoalInput } from "@/lib/validation/goal"

export type GoalActionResult = { error?: string }

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  return { supabase, user }
}

export async function upsertGoalAction(
  input: GoalInput
): Promise<GoalActionResult> {
  const parsed = goalSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const { supabase, user } = await requireUser()
  const { error } = await supabase
    .from("goals")
    .upsert(
      { ...parsed.data, user_id: user.id },
      { onConflict: "user_id,car_id,track_id" }
    )

  if (error) return { error: error.message }

  // Goals show up on session pages, car detail, and track insights.
  revalidatePath("/", "layout")
  return {}
}

export async function deleteGoalAction(
  carId: string,
  trackId: string
): Promise<GoalActionResult> {
  const { supabase, user } = await requireUser()
  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("user_id", user.id)
    .eq("car_id", carId)
    .eq("track_id", trackId)

  if (error) return { error: error.message }
  revalidatePath("/", "layout")
  return {}
}
