"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { carSchema, type CarInput } from "@/lib/validation/car"
import type { ActionResult } from "@/app/(dashboard)/garage/actions"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type Props = {
  defaultValues?: Partial<CarInput>
  submitLabel: string
  cancelHref: string
  action: (input: CarInput) => Promise<ActionResult>
}

// react-hook-form needs string inputs but our zod schema accepts strings or
// numbers and normalizes. We type the form as Record<string, string | null>.
type FormShape = {
  name: string
  manufacturer: string
  model: string
  year: string
  notes: string
}

function toFormShape(values?: Partial<CarInput>): FormShape {
  return {
    name: values?.name ?? "",
    manufacturer: values?.manufacturer ?? "",
    model: values?.model ?? "",
    year: values?.year != null ? String(values.year) : "",
    notes: values?.notes ?? "",
  }
}

export function CarForm({
  defaultValues,
  submitLabel,
  cancelHref,
  action,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const form = useForm<FormShape>({
    // We resolve through the same zod schema; it accepts strings and coerces.
    resolver: zodResolver(carSchema) as never,
    defaultValues: toFormShape(defaultValues),
  })

  function onSubmit(values: FormShape) {
    setError(null)
    startTransition(async () => {
      const result = await action(values as unknown as CarInput)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Name <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input placeholder="My Civic Type R" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="manufacturer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Manufacturer</FormLabel>
                <FormControl>
                  <Input placeholder="Honda" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="model"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Model <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder="Civic Type R" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="year"
          render={({ field }) => (
            <FormItem className="max-w-[10rem]">
              <FormLabel>Year</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="2023"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  placeholder="Setup, tire pressures, anything worth remembering"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {error && (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : submitLabel}
          </Button>
          <Button variant="ghost" render={<Link href={cancelHref} />}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  )
}
