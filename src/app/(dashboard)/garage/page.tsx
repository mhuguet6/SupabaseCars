import Link from "next/link"
import type { Metadata } from "next"
import { Car, Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import type { Car as CarType } from "@/types/domain"
import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"
import { CarCard } from "@/components/garage/car-card"

export const metadata: Metadata = { title: "Garage" }

export default async function GaragePage() {
  const supabase = await createClient()
  const { data: cars, error } = await supabase
    .from("cars")
    .select("*")
    .order("created_at", { ascending: false })

  return (
    <>
      <TopBar title="Garage" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Your cars</h2>
            <p className="text-muted-foreground text-sm">
              {cars?.length ?? 0} car{(cars?.length ?? 0) === 1 ? "" : "s"} in
              your garage.
            </p>
          </div>
          <Button render={<Link href="/garage/new" />}>
            <Plus className="size-4" />
            Add car
          </Button>
        </div>

        {error && (
          <p className="text-destructive text-sm" role="alert">
            Failed to load cars: {error.message}
          </p>
        )}

        {cars && cars.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(cars ?? []).map((car: CarType) => (
              <CarCard key={car.id} car={car} />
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
        <Car className="size-7" />
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">No cars yet</h3>
        <p className="text-muted-foreground text-sm">
          Add your first car to start tracking sessions.
        </p>
      </div>
      <Button render={<Link href="/garage/new" />}>
        <Plus className="size-4" />
        Add your first car
      </Button>
    </div>
  )
}
