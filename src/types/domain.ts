// Hand-written domain types. Later phases can generate from Supabase via
// `npx supabase gen types typescript` if we want full DB type safety.

export type Car = {
  id: string
  user_id: string
  name: string
  manufacturer: string | null
  model: string | null
  year: number | null
  notes: string | null
  created_at: string
}
