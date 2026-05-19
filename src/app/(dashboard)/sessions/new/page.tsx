import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/top-bar"
import { SessionForm } from "@/components/sessions/session-form"
import { createSessionAction } from "../actions"

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ carId?: string }>
}) {
  const { carId } = await searchParams
  const supabase = await createClient()

  const [carsRes, tracksRes, compoundsRes] = await Promise.all([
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

  const cars = carsRes.data ?? []
  if (cars.length === 0) redirect("/garage/new")

  const defaultCarId = carId && cars.find((c) => c.id === carId) ? carId : ""

  return (
    <>
      <TopBar title="New session" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight">
              Start a new session
            </h2>
            <p className="text-muted-foreground text-sm">
              Pick the car, track, and conditions. You can add laps from the
              session page once it&apos;s created.
            </p>
          </div>
          <SessionForm
            cars={cars}
            tracks={tracksRes.data ?? []}
            compounds={compoundsRes.data ?? []}
            defaultValues={{ car_id: defaultCarId }}
            submitLabel="Create session"
            cancelHref={defaultCarId ? `/garage/${defaultCarId}` : "/sessions"}
            action={createSessionAction}
          />
        </div>
      </main>
    </>
  )
}
