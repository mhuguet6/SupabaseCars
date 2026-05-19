"use client"

import { AlertTriangle, RotateCw } from "lucide-react"
import { useEffect } from "react"

import { Button } from "@/components/ui/button"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // In a real product, this would ship to Sentry / Datadog / etc.
    console.error("App error:", error)
  }, [error])

  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="bg-destructive/15 text-destructive flex size-14 items-center justify-center rounded-full">
        <AlertTriangle className="size-7" />
      </div>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground max-w-md text-sm">
          {error.message ||
            "An unexpected error occurred while rendering this page."}
        </p>
        {error.digest && (
          <p className="text-muted-foreground font-mono text-xs">
            ref: {error.digest}
          </p>
        )}
      </div>
      <Button onClick={() => reset()}>
        <RotateCw className="size-4" />
        Try again
      </Button>
    </div>
  )
}
