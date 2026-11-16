import { Skeleton, SkeletonText } from '@/shared/components/ui'

export function ElectorElectionDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <h1 className="sr-only">Elección</h1>
      <p className="sr-only">Cargando elección…</p>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
        <Skeleton variant="text" height={12} width="32%" />
        <Skeleton variant="text" height={30} width="62%" className="mt-4" />
        <SkeletonText lines={2} className="mt-4 max-w-2xl" />
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Skeleton variant="rect" className="h-11 w-11 shrink-0" />
          <div className="w-full space-y-3">
            <Skeleton variant="text" height={18} width="45%" />
            <SkeletonText lines={2} />
            <Skeleton variant="rect" className="h-11 w-full sm:w-56" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Skeleton variant="text" height={18} width="28%" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="rect"
              className="h-24 w-full rounded-xl"
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <Skeleton variant="text" height={18} width="22%" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="rect"
              className="h-24 w-full rounded-xl"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
