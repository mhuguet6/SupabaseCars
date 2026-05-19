import { Cloud, CloudRain, Droplets, Sun } from "lucide-react"
import { WEATHER_LABELS, type Weather } from "@/types/domain"

const ICONS: Record<Weather, React.ComponentType<{ className?: string }>> = {
  dry: Sun,
  damp: Droplets,
  wet: CloudRain,
  mixed: Cloud,
}

export function WeatherBadge({ weather }: { weather: Weather }) {
  const Icon = ICONS[weather]
  return (
    <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs">
      <Icon className="size-3" />
      {WEATHER_LABELS[weather]}
    </span>
  )
}
