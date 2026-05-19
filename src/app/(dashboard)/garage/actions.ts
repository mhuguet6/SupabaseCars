"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { carSchema, type CarInput } from "@/lib/validation/car"

export type ActionResult = { error?: string }

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  return { supabase, user }
}

export async function createCarAction(input: CarInput): Promise<ActionResult> {
  const parsed = carSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const { supabase, user } = await requireUser()
  const { error } = await supabase
    .from("cars")
    .insert({ ...parsed.data, user_id: user.id })

  if (error) return { error: error.message }

  revalidatePath("/garage")
  redirect("/garage")
}

export async function updateCarAction(
  id: string,
  input: CarInput
): Promise<ActionResult> {
  const parsed = carSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const { supabase } = await requireUser()
  const { error } = await supabase
    .from("cars")
    .update(parsed.data)
    .eq("id", id)

  if (error) return { error: error.message }

  revalidatePath("/garage")
  revalidatePath(`/garage/${id}`)
  redirect(`/garage/${id}`)
}

export async function deleteCarAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const { error } = await supabase.from("cars").delete().eq("id", id)

  if (error) return { error: error.message }

  revalidatePath("/garage")
  redirect("/garage")
}
