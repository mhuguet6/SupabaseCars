import { notFound } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/top-bar"
import { CarForm } from "@/components/garage/car-form"
import { updateCarAction } from "../../actions"

export default async function EditCarPage({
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

  // The server action is bound with the carId so the form doesn't have to know.
  const action = updateCarAction.bind(null, carId)

  return (
    <>
      <TopBar title={`Edit · ${car.name}`} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight">
              Edit {car.name}
            </h2>
            <p className="text-muted-foreground text-sm">
              Update the details for this car.
            </p>
          </div>
          <CarForm
            defaultValues={{
              name: car.name,
              manufacturer: car.manufacturer,
              model: car.model,
              year: car.year,
              notes: car.notes,
            }}
            submitLabel="Save changes"
            cancelHref={`/garage/${car.id}`}
            action={action}
          />
        </div>
      </main>
    </>
  )
}
