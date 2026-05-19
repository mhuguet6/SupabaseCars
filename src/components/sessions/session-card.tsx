import Link from "next/link"
import { Calendar, MapPin } from "lucide-react"

import { SESSION_TYPE_LABELS, type SessionWithRefs } from "@/types/domain"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { WeatherBadge } from "./weather-badge"
import { CompoundBadge } from "./compound-badge"

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function SessionCard({
  session,
  showCar = true,
}: {
  session: SessionWithRefs
  showCar?: boolean
}) {
  return (
    <Link
      href={`/sessions/${session.id}`}
      className="group focus-visible:ring-ring focus-visible:ring-2 rounded-xl outline-none"
    >
      <Card className="hover:border-foreground/30 h-full transition-colors">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="truncate text-base">
              {session.track?.name ?? "Unknown track"}
            </CardTitle>
            <span className="text-muted-foreground text-xs">
              {SESSION_TYPE_LABELS[session.session_type]}
            </span>
          </div>
          {showCar && session.car && (
            <p className="text-muted-foreground truncate text-xs">
              {session.car.name}
            </p>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="text-muted-foreground flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1">
              <Calendar className="size-3" />
              {formatDate(session.started_at)}
            </span>
            {session.track?.country && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3" />
                {session.track.country}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <WeatherBadge weather={session.weather} />
            <CompoundBadge compound={session.tire_compound} />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
