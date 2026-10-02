import { ListChecks } from 'lucide-react'
import { Alert, Button, Skeleton } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import {
  ELECTION_STATUS_META,
  ELECTION_STATUS_ORDER,
} from '../dashboard.constants'
import { useElectionStatusCounts } from '../hooks'
import { DashboardSection } from './DashboardSection'
import type { ElectionStatusKey } from '../types'

interface StatusCardProps {
  status: ElectionStatusKey
  count: number
}

function StatusCard({ status, count }: StatusCardProps) {
  const meta = ELECTION_STATUS_META[status]
  const Icon = meta.icon

  return (
    <div
      className={`flex items-stretch overflow-hidden rounded-lg border ${meta.surface}`}
    >
      <span aria-hidden="true" className={`w-1.5 ${meta.bar}`} />
      <div className="flex flex-1 items-center gap-4 p-5">
        <span
          aria-hidden="true"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${meta.iconSurface}`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${meta.labelTone}`}>
            {meta.label}
          </p>
          <p className="mt-3 text-4xl leading-none font-semibold text-neutral-900 tabular-nums">
            {count}
          </p>
        </div>
      </div>
    </div>
  )
}

function BreakdownSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando elecciones por estado…</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} variant="rect" className="h-24 w-full" />
        ))}
      </div>
    </div>
  )
}

export function ElectionStatusBreakdown() {
  const { counts, isLoading, error, reload } = useElectionStatusCounts()

  return (
    <DashboardSection
      title="Elecciones por estado"
      description="Distribución de las elecciones registradas según su estado actual."
      icon={ListChecks}
      tone="muted"
    >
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ELECTION_STATUS_ORDER.map((status) => (
              <StatusCard key={status} status={status} count={counts[status]} />
            ))}
          </div>
        )
      )}
    </DashboardSection>
  )
}
