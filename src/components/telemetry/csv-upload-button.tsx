"use client"

import { useRef, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Upload } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function CsvUploadButton({
  lapId,
  disabled,
}: {
  lapId: string
  disabled?: boolean
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

  function pickFile() {
    inputRef.current?.click()
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = "" // reset so the same file can be re-uploaded later
    if (!file) return

    startTransition(async () => {
      const form = new FormData()
      form.append("lapId", lapId)
      form.append("file", file)

      const res = await fetch("/api/telemetry/upload", {
        method: "POST",
        body: form,
      })
      const data: {
        samplesInserted?: number
        error?: string
        allErrors?: string[]
      } = await res.json().catch(() => ({}))

      if (!res.ok) {
        toast.error(data.error ?? `Upload failed (${res.status})`, {
          description: data.allErrors && data.allErrors.length > 1
            ? `+${data.allErrors.length - 1} more error(s)`
            : undefined,
        })
        return
      }

      toast.success(`Uploaded ${data.samplesInserted ?? 0} samples`)
      router.refresh()
    })
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={onChange}
        className="hidden"
      />
      <Button
        size="sm"
        variant="outline"
        onClick={pickFile}
        disabled={disabled || isPending}
      >
        <Upload className="size-4" />
        {isPending ? "Uploading…" : "Upload CSV"}
      </Button>
    </>
  )
}
