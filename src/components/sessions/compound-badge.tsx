import type { TireCompound } from "@/types/domain"

export function CompoundBadge({
  compound,
}: {
  compound: Pick<TireCompound, "name" | "color"> | null
}) {
  if (!compound) return null
  return (
    <span className="bg-muted inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs">
      <span
        aria-hidden
        className="border-foreground/20 inline-block size-2.5 rounded-full border"
        style={{ backgroundColor: compound.color ?? "transparent" }}
      />
      {compound.name}
    </span>
  )
}
