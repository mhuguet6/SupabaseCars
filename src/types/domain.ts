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

// ---------- Sessions domain ----------

export const SESSION_TYPES = [
  "practice",
  "qualifying",
  "race",
  "test",
] as const
export type SessionType = (typeof SESSION_TYPES)[number]

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  practice: "Practice",
  qualifying: "Qualifying",
  race: "Race",
  test: "Test",
}

export const WEATHERS = ["dry", "damp", "wet", "mixed"] as const
export type Weather = (typeof WEATHERS)[number]

export const WEATHER_LABELS: Record<Weather, string> = {
  dry: "Dry",
  damp: "Damp",
  wet: "Wet",
  mixed: "Mixed",
}

export type Track = {
  id: string
  name: string
  country: string | null
  length_m: number | null
  sector_count: number
}

export type TireCompound = {
  id: string
  name: string
  color: string | null
}

export type Session = {
  id: string
  user_id: string
  car_id: string
  track_id: string
  tire_compound_id: string | null
  session_type: SessionType
  weather: Weather
  track_temp_c: number | null
  air_temp_c: number | null
  started_at: string
  notes: string | null
  created_at: string
}

// Session row joined with track + compound + car summary, for list/detail views.
export type SessionWithRefs = Session & {
  track: Pick<Track, "id" | "name" | "country"> | null
  tire_compound: Pick<TireCompound, "id" | "name" | "color"> | null
  car: Pick<Car, "id" | "name" | "manufacturer" | "model"> | null
}

// ---------- Laps ----------

export type Sector = {
  id: string
  lap_id: string
  sector_number: number
  sector_time_ms: number
}

export type Lap = {
  id: string
  session_id: string
  user_id: string
  lap_number: number
  lap_time_ms: number
  top_speed_kmh: number | null
  is_valid: boolean
  created_at: string
}

export type LapWithSectors = Lap & {
  sectors: Sector[]
}

// ---------- Telemetry ----------

export type TelemetrySample = {
  id?: number
  lap_id: string
  user_id: string
  t_ms: number
  speed_kmh: number | null
  throttle_pct: number | null
  brake_pct: number | null
  rpm: number | null
  gear: number | null
  tire_temp_fl: number | null
  tire_temp_fr: number | null
  tire_temp_rl: number | null
  tire_temp_rr: number | null
  fuel_l: number | null
}

// Rows we INSERT — no id, no user_id (set by action).
export type TelemetrySampleInsert = Omit<TelemetrySample, "id">

// ---------- Records / leaderboard ----------

export type TrackBest = {
  user_id: string
  track_id: string
  track_name: string
  track_country: string | null
  track_length_m: number | null
  lap_id: string
  best_lap_time_ms: number
  top_speed_kmh: number | null
  created_at: string
  session_id: string
  session_started_at: string
  car_id: string
  car_name: string
  car_manufacturer: string | null
  car_model: string
}

export type Goal = {
  id: string
  user_id: string
  car_id: string
  track_id: string
  target_lap_time_ms: number
  created_at: string
}

export type TrackCarBest = {
  user_id: string
  track_id: string
  car_id: string
  car_name: string
  car_manufacturer: string | null
  car_model: string
  car_color: string | null
  power_hp: number | null
  weight_kg: number | null
  lap_id: string
  best_lap_time_ms: number
  top_speed_kmh: number | null
  created_at: string
  session_id: string
  session_started_at: string
}

