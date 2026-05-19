"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { sessionSchema, type SessionInput } from "@/lib/validation/session"
import type { ActionResult } from "@/app/(dashboard)/sessions/actions"
import {
  SESSION_TYPES,
  SESSION_TYPE_LABELS,
  WEATHERS,
  WEATHER_LABELS,
  type Car,
  type Track,
  type TireCompound,
} from "@/types/domain"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

type Props = {
  cars: Pick<Car, "id" | "name" | "manufacturer" | "model">[]
  tracks: Pick<Track, "id" | "name" | "country">[]
  compounds: Pick<TireCompound, "id" | "name">[]
  defaultValues?: Partial<SessionInput>
  submitLabel: string
  cancelHref: string
  action: (input: SessionInput) => Promise<ActionResult>
}

type FormShape = {
  car_id: string
  track_id: string
  tire_compound_id: string
  session_type: string
  weather: string
  track_temp_c: string
  air_temp_c: string
  notes: string
}

function toFormShape(v?: Partial<SessionInput>): FormShape {
  return {
    car_id: v?.car_id ?? "",
    track_id: v?.track_id ?? "",
    tire_compound_id: v?.tire_compound_id ?? "",
    session_type: v?.session_type ?? "practice",
    weather: v?.weather ?? "dry",
    track_temp_c: v?.track_temp_c != null ? String(v.track_temp_c) : "",
    air_temp_c: v?.air_temp_c != null ? String(v.air_temp_c) : "",
    notes: v?.notes ?? "",
  }
}

export function SessionForm({
  cars,
  tracks,
  compounds,
  defaultValues,
  submitLabel,
  cancelHref,
  action,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const form = useForm<FormShape>({
    resolver: zodResolver(sessionSchema) as never,
    defaultValues: toFormShape(defaultValues),
  })

  function onSubmit(values: FormShape) {
    setError(null)
    startTransition(async () => {
      const result = await action(values as unknown as SessionInput)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="car_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Car <span className="text-destructive">*</span>
                </FormLabel>
                <Select
                  value={field.value || ""}
                  onValueChange={(v) => field.onChange(v ?? "")}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a car…">
                        {(v) =>
                          cars.find((c) => c.id === v)?.name ??
                          "Select a car…"
                        }
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {cars.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="track_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Track <span className="text-destructive">*</span>
                </FormLabel>
                <Select
                  value={field.value || ""}
                  onValueChange={(v) => field.onChange(v ?? "")}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a track…">
                        {(v) =>
                          tracks.find((t) => t.id === v)?.name ??
                          "Select a track…"
                        }
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {tracks.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                        {t.country ? ` — ${t.country}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="session_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Session type</FormLabel>
                <Select
                  value={field.value || ""}
                  onValueChange={(v) => field.onChange(v ?? "")}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(v) =>
                          v && (SESSION_TYPE_LABELS as Record<string, string>)[v]
                            ? SESSION_TYPE_LABELS[v as keyof typeof SESSION_TYPE_LABELS]
                            : "Select…"
                        }
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SESSION_TYPES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {SESSION_TYPE_LABELS[st]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="weather"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Weather</FormLabel>
                <Select
                  value={field.value || ""}
                  onValueChange={(v) => field.onChange(v ?? "")}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(v) =>
                          v && (WEATHER_LABELS as Record<string, string>)[v]
                            ? WEATHER_LABELS[v as keyof typeof WEATHER_LABELS]
                            : "Select…"
                        }
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {WEATHERS.map((w) => (
                      <SelectItem key={w} value={w}>
                        {WEATHER_LABELS[w]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="tire_compound_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tire compound</FormLabel>
                <Select
                  value={field.value || ""}
                  onValueChange={(v) => field.onChange(v ?? "")}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select…">
                        {(v) =>
                          compounds.find((c) => c.id === v)?.name ?? "Select…"
                        }
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {compounds.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="track_temp_c"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Track temp (°C)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    placeholder="28"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="air_temp_c"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Air temp (°C)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    placeholder="22"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Goals, setup, anything worth remembering"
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
