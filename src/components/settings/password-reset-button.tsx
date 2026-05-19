"use client"

import { useTransition } from "react"
import { Mail } from "lucide-react"
import { toast } from "sonner"

import { sendPasswordResetAction } from "@/app/(dashboard)/settings/actions"
import { Button } from "@/components/ui/button"

export function PasswordResetButton() {
  const [isPending, startTransition] = useTransition()

  function onClick() {
    startTransition(async () => {
      const result = await sendPasswordResetAction()
      if (result?.error) toast.error(result.error)
      else if (result?.success) toast.success(result.success)
    })
  }

  return (
    <Button variant="outline" onClick={onClick} disabled={isPending}>
      <Mail className="size-4" />
      {isPending ? "Sending…" : "Send password reset email"}
    </Button>
  )
}
