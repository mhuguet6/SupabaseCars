"use client"

import { useState, useTransition } from "react"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"

import {
  generateSessionTelemetryAction,
  deleteSessionTelemetryAction,
} from "@/app/(dashboard)/sessions/[sessionId]/actions"
import { Button } from "@/components/ui/button"

export function GenerateTelemetryButton({
  sessionId,
  hasTelemetry,
}: {
  sessionId: string
  hasTelemetry: boolean
}) {
  const [isPending, startTransition] = useTransition()
  const [busy, setBusy] = useState<"gen" | "del" | null>(null)

  function onGenerate() {
    setBusy("gen")
    startTransition(async () => {
      const r = await generateSessionTelemetryAction(sessionId)
      setBusy(null)
      if (r?.error) {
        toast.error(`Failed: ${r.error}`)
      } else if ((r.lapsGenerated ?? 0) === 0) {
        toast.info("All laps already have telemetry.")
      } else {
        toast.success(
          `Generated ${r.samplesInserted} samples for ${r.lapsGenerated} lap${
            r.lapsGenerated === 1 ? "" : "s"
          }.`
        )
      }
    })
  }

  function onDelete() {
    setBusy("del")
    startTransition(async () => {
      const r = await deleteSessionTelemetryAction(sessionId)
      setBusy(null)
      if (r?.error) {
        toast.error(`Failed: ${r.error}`)
      } else {
        toast.success(`Deleted ${r.deleted ?? 0} telemetry samples.`)
      }
    })
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" onClick={onGenerate} disabled={isPending}>
        <Sparkles className="size-4" />
        {busy === "gen" ? "Generating…" : "Generate telemetry"}
      </Button>
      {hasTelemetry && (
        <Button
          size="sm"
          variant="outline"
          onClick={onDelete}
          disabled={isPending}
        >
          {busy === "del" ? "Deleting…" : "Delete telemetry"}
        </Button>
      )}
    </div>
  )
}
