import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Flag, Pencil, Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ carId: string }>
}): Promise<Metadata> {
  const { carId } = await params
  const supabase = await createClient()
  const { data: car } = await supabase
    .from("cars")
    .select("name")
    .eq("id", carId)
    .maybeSingle()
  return { title: car?.name ?? "Car" }
}

import {
  powerToWeight,
  type Car,
  type SessionWithRefs,
} from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CarDeleteButton } from "@/components/garage/car-delete-button"
import { SessionCard } from "@/components/sessions/session-card"

export default async function CarDetailPage({
  params,
}: {
  params: Promise<{ carId: string }>
}) {
  const { carId } = await params
  const supabase = await createClient()

  const [carRes, sessionsRes] = await Promise.all([
    supabase.from("cars").select("*").eq("id", carId).maybeSingle(),
    supabase
      .from("sessions")
      .select(
        `
          *,
          track:tracks (id, name, country),
          tire_compound:tire_compounds (id, name, color),
          car:cars (id, name, manufacturer, model)
        `
      )
      .eq("car_id", carId)
      .order("started_at", { ascending: false }),
  ])

  if (!carRes.data) notFound()
  const car = carRes.data as Car
  const sessions = (sessionsRes.data ?? []) as unknown as SessionWithRefs[]

  const subtitle = [car.manufacturer, car.model, car.year]
    .filter(Boolean)
    .join(" ")

  return (
    <>
      <TopBar title={car.name} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {car.name}
            </h2>
            {subtitle && (
              <p className="text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              render={<Link href={`/garage/${car.id}/edit`} />}
            >
              <Pencil className="size-4" />
              Edit
            </Button>
            <CarDeleteButton carId={car.id} carName={car.name} />
          </div>
        </div>

        <SpecGrid car={car} />

        {car.notes && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{car.notes}</p>
            </CardContent>
          </Card>
        )}

        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-muted text-muted-foreground flex size-9 items-center justify-center rounded-md">
                <Flag className="size-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold">Sessions</h3>
                <p className="text-muted-foreground text-xs">
                  {sessions.length} session
                  {sessions.length === 1 ? "" : "s"} for this car.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              render={<Link href={`/sessions/new?carId=${car.id}`} />}
            >
              <Plus className="size-4" />
              New session
            </Button>
          </div>
          {sessions.length === 0 ? (
            <Card>
              <CardHeader>
                <CardDescription>
                  No sessions yet. Create one to start tracking lap times.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sessions.map((s) => (
                <SessionCard key={s.id} session={s} showCar={false} />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}

function SpecGrid({ car }: { car: Car }) {
  const pwr = powerToWeight(car)
  const stats: { label: string; value: string | null }[] = [
    { label: "Category", value: car.category },
    { label: "Drivetrain", value: car.drivetrain },
    { label: "Power", value: car.power_hp != null ? `${car.power_hp} hp` : null },
    { label: "Weight", value: car.weight_kg != null ? `${car.weight_kg} kg` : null },
    { label: "Power / weight", value: pwr != null ? `${pwr} hp/t` : null },
    { label: "Color", value: car.color },
  ]
  if (stats.every((s) => s.value == null)) return null

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {stats.map((s) => (
        <div key={s.label} className="bg-card rounded-lg border p-3">
          <div className="text-muted-foreground text-xs">{s.label}</div>
          <div className="mt-1 text-sm font-medium">{s.value ?? "—"}</div>
        </div>
      ))}
    </div>
  )
}
