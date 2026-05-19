// Hand-written domain types. Later phases can generate from Supabase via
// `npx supabase gen types typescript` if we want full DB type safety.

export const DRIVETRAINS = ["RWD", "FWD", "AWD", "4WD"] as const
export type Drivetrain = (typeof DRIVETRAINS)[number]

export type Car = {
  id: string
  user_id: string
  name: string
  manufacturer: string | null
  model: string
  year: number | null
  color: string | null
  category: string | null
  drivetrain: Drivetrain | null
  power_hp: number | null
  weight_kg: number | null
  notes: string | null
  created_at: string
}

// Power-to-weight in hp/tonne, rounded to one decimal.
export function powerToWeight(car: Car): number | null {
  if (car.power_hp == null || car.weight_kg == null) return null
  return Math.round((car.power_hp / car.weight_kg) * 1000 * 10) / 10
}
