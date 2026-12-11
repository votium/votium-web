import { Skeleton } from '@/shared/components/ui'

export function ReportSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando reporte…</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} variant="rect" className="h-24 w-full" />
        ))}
      </div>
      <Skeleton variant="rect" className="h-64 w-full" />
    </div>
  )
}
