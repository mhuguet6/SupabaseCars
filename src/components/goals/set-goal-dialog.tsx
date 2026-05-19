"use client"

import { useState, useTransition } from "react"
import { Target, Trash2 } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatLapTime, parseLapTime } from "@/lib/format"
import {
  upsertGoalAction,
  deleteGoalAction,
} from "@/app/(dashboard)/sessions/[sessionId]/goal-actions"

export function SetGoalDialog({
  carId,
  trackId,
  existingTargetMs,
}: {
  carId: string
  trackId: string
  existingTargetMs: number | null
}) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(
    existingTargetMs != null
      ? formatLapTime(existingTargetMs, { alwaysMinutes: true })
      : ""
  )
  const [isPending, startTransition] = useTransition()

  function save() {
    const parsedMs = parseLapTime(value)
    if (parsedMs == null) {
      toast.error("Enter a time like 1:23.456 or 83.456")
      return
    }
    startTransition(async () => {
      const r = await upsertGoalAction({
        car_id: carId,
        track_id: trackId,
        target_lap_time_ms: parsedMs,
      })
      if (r?.error) {
        toast.error(r.error)
      } else {
        toast.success("Goal set")
        setOpen(false)
      }
    })
  }

  function clear() {
    startTransition(async () => {
      const r = await deleteGoalAction(carId, trackId)
      if (r?.error) toast.error(r.error)
      else {
        toast.success("Goal cleared")
        setOpen(false)
      }
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="outline" size="sm">
            <Target className="size-4" />
            {existingTargetMs != null ? "Edit goal" : "Set goal"}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {existingTargetMs != null ? "Edit goal" : "Set goal"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Set a target lap time for this car at this track. We&apos;ll show
            your progress on the session page.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2 py-2">
          <Label htmlFor="goal-time">Target lap time</Label>
          <Input
            id="goal-time"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="1:23.456"
            autoFocus
          />
          <p className="text-muted-foreground text-xs">
            Accepts <code>1:23.456</code>, <code>83.456</code>, or raw ms.
          </p>
        </div>
        <AlertDialogFooter className="sm:justify-between">
          <div>
            {existingTargetMs != null && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clear}
                disabled={isPending}
              >
                <Trash2 className="size-4" />
                Clear goal
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending || !value}
              onClick={(e) => {
                e.preventDefault()
                save()
              }}
            >
              {isPending ? "Saving…" : "Save goal"}
            </AlertDialogAction>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
