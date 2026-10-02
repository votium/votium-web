import { useId } from 'react'
import { Alert, Badge, Button, Card, Skeleton } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { ELECTION_STATUS_META } from '../dashboard.constants'
import { useElectionStatusCounts } from '../hooks'
import type { ElectionStatusCounts, ElectionStatusKey } from '../types'

interface StatusTileProps {
  status: ElectionStatusKey
  count: number
}

function StatusTile({ status, count }: StatusTileProps) {
  const meta = ELECTION_STATUS_META[status] ?? {
    variant: 'neutral' as const,
    label: status,
  }

  return (
    <Card className="flex flex-col items-start gap-2 p-5">
      <Badge variant={meta.variant}>{meta.label}</Badge>
      <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
        {count}
      </p>
    </Card>
  )
}

function statusOrder(counts: ElectionStatusCounts): ElectionStatusKey[] {
  const keys: ElectionStatusKey[] = ['created', 'published', 'active', 'closed']
  if (typeof counts.pending === 'number') {
    keys.push('pending')
  }
  return keys
}

function BreakdownSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando elecciones por estado…</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} variant="rect" className="h-20 w-full" />
        ))}
      </div>
    </div>
  )
}

export function ElectionStatusBreakdown() {
  const titleId = useId()
  const { counts, isLoading, error, reload } = useElectionStatusCounts()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Elecciones por estado
      </h2>
      {isLoading ? (
        <BreakdownSkeleton />
      ) : error ? (
        <div className="space-y-3">
          <Alert
            variant="error"
            title="No se pudo cargar el resumen de elecciones"
          >
            {error.status === 403 ? ERROR_MESSAGES.forbidden : error.message}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : (
        counts && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statusOrder(counts).map((status) => (
              <StatusTile
                key={status}
                status={status}
                count={counts[status] ?? 0}
              />
            ))}
          </div>
        )
      )}
    </section>
  )
}
