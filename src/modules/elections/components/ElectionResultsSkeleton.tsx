import { Card, Skeleton } from '@/shared/components/ui'

/** Carga de resultados con la misma estructura que el contenido final. */
export function ElectionResultsSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-8">
      <p className="sr-only">Cargando resultados…</p>

      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton variant="text" height={24} width="28%" />
          <Skeleton variant="text" height={14} width="42%" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card
              key={index}
              className={
                index === 2 ? 'p-5 sm:col-span-2 lg:col-span-1' : 'p-5'
              }
            >
              <div className="flex items-start justify-between gap-3">
                <Skeleton variant="text" height={14} width="42%" />
                <Skeleton variant="rect" className="h-9 w-9" />
              </div>
              <Skeleton
                variant="text"
                height={28}
                width="52%"
                className="mt-4"
              />
              <Skeleton
                variant="text"
                height={12}
                width="82%"
                className="mt-3"
              />
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton variant="text" height={24} width="32%" />
          <Skeleton variant="text" height={14} width="46%" />
        </div>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
            <Skeleton variant="text" height={14} width="24%" />
            <Skeleton variant="text" height={12} width="18%" />
          </div>
          <div className="p-5">
            <Skeleton variant="rect" className="h-[360px] w-full" />
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton variant="text" height={24} width="32%" />
          <Skeleton variant="text" height={14} width="50%" />
        </div>
        <Card className="overflow-hidden">
          <div className="bg-neutral-50 px-5 py-3">
            <Skeleton variant="text" height={12} width="100%" />
          </div>
          <div className="space-y-4 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton variant="circle" className="h-9 w-9 shrink-0" />
                <Skeleton variant="text" height={14} width="34%" />
                <Skeleton
                  variant="text"
                  height={14}
                  width={56}
                  className="ml-auto"
                />
                <Skeleton variant="text" height={14} width={56} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
