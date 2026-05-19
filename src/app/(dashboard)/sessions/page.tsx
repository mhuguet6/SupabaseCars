import Link from "next/link"
import type { Metadata } from "next"
import { Flag, Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { SessionWithRefs } from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import { SessionCard } from "@/components/sessions/session-card"

export const metadata: Metadata = { title: "Sessions" }

export default async function SessionsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("sessions")
    .select(
      `
        *,
        track:tracks (id, name, country),
        tire_compound:tire_compounds (id, name, color),
        car:cars (id, name, manufacturer, model)
      `
    )
    .order("started_at", { ascending: false })

  const sessions = (data ?? []) as unknown as SessionWithRefs[]

  return (
    <>
      <TopBar title="Sessions" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              All sessions
            </h2>
            <p className="text-muted-foreground text-sm">
              {sessions.length} session
              {sessions.length === 1 ? "" : "s"} across your garage.
            </p>
          </div>
          <Button render={<Link href="/sessions/new" />}>
            <Plus className="size-4" />
            New session
          </Button>
        </div>

        {error && (
          <p className="text-destructive text-sm" role="alert">
            Failed to load sessions: {error.message}
          </p>
        )}

        {sessions.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        )}
      </main>
    </>
  )
}

function EmptyState() {
  return (
    <div className="border-border/60 flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed p-12 text-center">
      <div className="bg-muted text-muted-foreground flex size-16 items-center justify-center rounded-full">
        <Flag className="size-7" />
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">No sessions yet</h3>
        <p className="text-muted-foreground text-sm">
          Create one to start tracking lap times and telemetry.
        </p>
      </div>
      <Button render={<Link href="/sessions/new" />}>
        <Plus className="size-4" />
        New session
      </Button>
    </div>
  )
}
