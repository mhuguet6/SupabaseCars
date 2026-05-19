import { Car } from "lucide-react"

import { TopBar } from "@/components/layout/top-bar"
import { Button } from "@/components/ui/button"

export default function GaragePage() {
  return (
    <>
      <TopBar title="Garage" />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="bg-muted text-muted-foreground flex size-16 items-center justify-center rounded-full">
          <Car className="size-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Your garage is empty</h2>
          <p className="text-muted-foreground text-sm">
            Phase 2 will let you add cars here.
          </p>
        </div>
        <Button disabled>Add car (Phase 2)</Button>
      </main>
    </>
  )
}
