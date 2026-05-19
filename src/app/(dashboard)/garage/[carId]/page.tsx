import Link from "next/link"
import { notFound } from "next/navigation"
import { Flag, Pencil } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { powerToWeight, type Car } from "@/types/domain"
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

export default async function CarDetailPage({
  params,
}: {
  params: Promise<{ carId: string }>
}) {
  const { carId } = await params
  const supabase = await createClient()
  const { data: car } = await supabase
    .from("cars")
    .select("*")
    .eq("id", carId)
    .maybeSingle()

  if (!car) notFound()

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

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="bg-muted text-muted-foreground flex size-9 items-center justify-center rounded-md">
                <Flag className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">Sessions</CardTitle>
                <CardDescription>
                  Track sessions for this car will appear here in Phase 3.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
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
