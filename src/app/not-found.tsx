import Link from "next/link"
import { Compass } from "lucide-react"

import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full">
        <Compass className="size-7" />
      </div>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Not found</h1>
        <p className="text-muted-foreground max-w-md text-sm">
          The page you&apos;re looking for doesn&apos;t exist, or you don&apos;t
          have access to it.
        </p>
      </div>
      <Button render={<Link href="/garage" />}>Back to garage</Button>
    </div>
  )
}
