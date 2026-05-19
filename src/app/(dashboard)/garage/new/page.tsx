import type { Metadata } from "next"

import { TopBar } from "@/components/layout/top-bar"
import { CarForm } from "@/components/garage/car-form"
import { createCarAction } from "../actions"

export const metadata: Metadata = { title: "Add car" }

export default function NewCarPage() {
  return (
    <>
      <TopBar title="Add car" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight">
              Add a car to your garage
            </h2>
            <p className="text-muted-foreground text-sm">
              Fields marked with <span className="text-destructive">*</span>{" "}
              are required.
            </p>
          </div>
          <CarForm
            submitLabel="Add car"
            cancelHref="/garage"
            action={createCarAction}
          />
        </div>
      </main>
    </>
  )
}
