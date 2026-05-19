import { notFound } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/top-bar"
import { SessionForm } from "@/components/sessions/session-form"
import { updateSessionAction } from "../../actions"
import type {
  Session,
  SessionType,
  Weather,
} from "@/types/domain"

export default async function EditSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>
}) {
  const { sessionId } = await params
  const supabase = await createClient()

  const [sessionRes, carsRes, tracksRes, compoundsRes] = await Promise.all([
    supabase.from("sessions").select("*").eq("id", sessionId).maybeSingle(),
    supabase
      .from("cars")
      .select("id, name, manufacturer, model")
      .order("name"),
    supabase
      .from("tracks")
      .select("id, name, country")
      .order("name"),
    supabase.from("tire_compounds").select("id, name").order("name"),
  ])

  if (!sessionRes.data) notFound()
  const session = sessionRes.data as Session

  const action = updateSessionAction.bind(null, session.id)

  return (
    <>
      <TopBar title="Edit session" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight">
              Edit session
            </h2>
          </div>
          <SessionForm
            cars={carsRes.data ?? []}
            tracks={tracksRes.data ?? []}
            compounds={compoundsRes.data ?? []}
            defaultValues={{
              car_id: session.car_id,
              track_id: session.track_id,
              tire_compound_id: session.tire_compound_id,
              session_type: session.session_type as SessionType,
              weather: session.weather as Weather,
              track_temp_c: session.track_temp_c,
              air_temp_c: session.air_temp_c,
              notes: session.notes,
            }}
            submitLabel="Save changes"
            cancelHref={`/sessions/${session.id}`}
            action={action}
          />
        </div>
      </main>
    </>
  )
}
