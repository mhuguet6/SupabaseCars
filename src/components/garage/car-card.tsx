import Link from "next/link"
import { Car as CarIcon, Gauge, Weight } from "lucide-react"

import { powerToWeight, type Car } from "@/types/domain"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function CarCard({ car }: { car: Car }) {
  const subtitle = [car.manufacturer, car.model, car.year]
    .filter(Boolean)
    .join(" ")
  const pwr = powerToWeight(car)

  return (
    <Link
      href={`/garage/${car.id}`}
      className="group focus-visible:ring-ring focus-visible:ring-2 rounded-xl outline-none"
    >
      <Card className="hover:border-foreground/30 h-full transition-colors">
        <CardHeader>
          <div className="bg-muted text-muted-foreground mb-3 flex size-10 items-center justify-center rounded-md">
            <CarIcon className="size-5" />
          </div>
          <CardTitle className="truncate">{car.name}</CardTitle>
          {subtitle && (
            <CardDescription className="truncate">{subtitle}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {car.category && <span>{car.category}</span>}
            {car.drivetrain && (
              <span className="bg-muted rounded px-1.5 py-0.5 font-medium">
                {car.drivetrain}
              </span>
            )}
            {car.color && <span>{car.color}</span>}
          </div>
          <div className="flex items-center gap-4 text-xs">
            {car.power_hp != null && (
              <span className="flex items-center gap-1">
                <Gauge className="size-3" />
                {car.power_hp} hp
              </span>
            )}
            {car.weight_kg != null && (
              <span className="flex items-center gap-1">
                <Weight className="size-3" />
                {car.weight_kg} kg
              </span>
            )}
            {pwr != null && (
              <span className="text-muted-foreground">
                {pwr} hp/t
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
