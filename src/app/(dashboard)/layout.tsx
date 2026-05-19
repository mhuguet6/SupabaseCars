import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/app-sidebar"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ?? null

  return (
    <SidebarProvider>
      <AppSidebar user={{ email: user.email!, displayName }} />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  )
}
