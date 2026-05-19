import Link from "next/link"
import { Car as CarIcon } from "lucide-react"

import type { Car } from "@/types/domain"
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
        <CardContent>
          {car.notes ? (
            <p className="text-muted-foreground line-clamp-2 text-sm">
              {car.notes}
            </p>
          ) : (
            <p className="text-muted-foreground/60 text-sm italic">No notes</p>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
