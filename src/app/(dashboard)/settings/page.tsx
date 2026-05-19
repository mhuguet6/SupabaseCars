import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { LogOut } from "lucide-react"

export const metadata: Metadata = { title: "Settings" }

import { createClient } from "@/lib/supabase/server"
import { logoutAction } from "@/app/(auth)/actions"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ProfileForm } from "@/components/settings/profile-form"
import { PasswordResetButton } from "@/components/settings/password-reset-button"

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle()

  const displayName =
    profile?.display_name ??
    (user.user_metadata?.display_name as string | undefined) ??
    ""

  return (
    <>
      <TopBar title="Settings" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
          <p className="text-muted-foreground text-sm">
            Your account and profile.
          </p>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base">Profile</CardTitle>
            <CardDescription>
              Your email ({user.email}) is fixed for now. Display name is
              shown in the sidebar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm defaultDisplayName={displayName} />
          </CardContent>
        </Card>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base">Password</CardTitle>
            <CardDescription>
              We&apos;ll send a password-reset link to {user.email}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordResetButton />
          </CardContent>
        </Card>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base">Sign out</CardTitle>
            <CardDescription>
              Sign out of this browser. You can also sign out from the user
              menu in the sidebar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={logoutAction}>
              <Button type="submit" variant="outline">
                <LogOut className="size-4" />
                Sign out
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </>
  )
}
