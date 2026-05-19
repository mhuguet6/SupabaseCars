import { Skeleton } from "@/components/ui/skeleton"
import { TopBar } from "@/components/layout/top-bar"

export function CardGridSkeleton({
  title,
  count = 6,
}: {
  title: string
  count?: number
}) {
  return (
    <>
      <TopBar title={title} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: count }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      </main>
    </>
  )
}

export function TableSkeleton({
  title,
  rows = 8,
}: {
  title: string
  rows?: number
}) {
  return (
    <>
      <TopBar title={title} />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-6 w-40" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full" />
        <div className="text-muted-foreground text-center text-xs">
          Loading {rows} rows…
        </div>
      </main>
    </>
  )
}

export function SessionDetailSkeleton() {
  return (
    <>
      <TopBar title="Loading session…" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-4 w-32" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
        <Skeleton className="h-[300px] w-full" />
      </main>
    </>
  )
}

export function TelemetrySkeleton() {
  return (
    <>
      <TopBar title="Loading telemetry…" />
      <main className="flex flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-4 w-32" />
        <div className="flex justify-between">
          <Skeleton className="h-6 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      </main>
    </>
  )
}
