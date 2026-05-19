"use client"

import { useEffect, useRef, useState } from "react"

import { createClient } from "@/lib/supabase/client"
import type { LapWithSectors } from "@/types/domain"

/**
 * Keeps a live view of a session's laps + sectors.
 *
 * Strategy: server seeds the initial list, then we subscribe to
 * postgres_changes on `laps` (filtered to this session) AND `sectors`.
 * Sectors can't be filtered by session_id directly because they only
 * reference lap_id, so we subscribe to all sector events and rely on
 * RLS to limit what reaches us — then refetch on any change.
 *
 * Refetching on every event is intentionally simple. Lap-add cadence is
 * human-paced (manual entry, occasional uploads), so a single small
 * query per event is fine and the code stays obvious.
 */
export function useRealtimeLaps(
  sessionId: string,
  initialLaps: LapWithSectors[]
): { laps: LapWithSectors[]; isLive: boolean } {
  const [laps, setLaps] = useState(initialLaps)
  const [isLive, setIsLive] = useState(false)
  const supabaseRef = useRef(createClient())

  useEffect(() => {
    const supabase = supabaseRef.current

    async function refetch() {
      const { data, error } = await supabase
        .from("laps")
        .select(`*, sectors (*)`)
        .eq("session_id", sessionId)
        .order("lap_number", { ascending: true })
        .returns<LapWithSectors[]>()
      if (!error && data) setLaps(data)
    }

    const channel = supabase
      .channel(`session:${sessionId}:laps`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "laps",
          filter: `session_id=eq.${sessionId}`,
        },
        () => {
          void refetch()
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "sectors",
        },
        () => {
          void refetch()
        }
      )
      .subscribe((status) => {
        setIsLive(status === "SUBSCRIBED")
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [sessionId])

  return { laps, isLive }
}
