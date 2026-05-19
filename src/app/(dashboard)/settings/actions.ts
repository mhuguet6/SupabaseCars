"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { profileSchema, type ProfileInput } from "@/lib/validation/profile"

export type ActionResult = { error?: string; success?: string }

export async function updateProfileAction(
  input: ProfileInput
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  // Update both: profiles.display_name (read by the sidebar) AND
  // user_metadata.display_name (read by auth-related views).
  const { error: pErr } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.display_name })
    .eq("id", user.id)
  if (pErr) return { error: pErr.message }

  const { error: mErr } = await supabase.auth.updateUser({
    data: { display_name: parsed.data.display_name },
  })
  if (mErr) return { error: mErr.message }

  revalidatePath("/", "layout") // sidebar uses the display name
  return { success: "Display name updated." }
}

export async function sendPasswordResetAction(): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return { error: "No email on file" }

  const { error } = await supabase.auth.resetPasswordForEmail(user.email)
  if (error) return { error: error.message }
  return { success: `Reset email sent to ${user.email}.` }
}
