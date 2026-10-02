import { useId } from 'react'
import { UserCheck, Users, Vote } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Alert, Button, Card, Skeleton } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useDashboardSummary } from '../hooks'

interface StatCardProps {
  label: string
  value: number
  icon: LucideIcon
}

function StatCard({ label, value, icon: Icon }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-sm text-neutral-600">
        <Icon
          className="text-primary-600 h-4 w-4 shrink-0"
          aria-hidden="true"
        />
        <span>{label}</span>
      </div>
      <p className="mt-2 text-3xl font-semibold text-neutral-900 tabular-nums">
        {value}
      </p>
    </Card>
  )
}

function SummarySkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando métricas generales…</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} variant="rect" className="h-24 w-full" />
        ))}
      </div>
    </div>
  )
}

export function DashboardSummary() {
  const titleId = useId()
  const { summary, isLoading, error, reload } = useDashboardSummary()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Métricas generales
      </h2>
      {isLoading ? (
        <SummarySkeleton />
      ) : error ? (
        <div className="space-y-3">
          <Alert variant="error" title="No se pudieron cargar las métricas">
            {error.status === 403 ? ERROR_MESSAGES.forbidden : error.message}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : (
        summary && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Total de elecciones"
              value={summary.electionsCount}
              icon={Vote}
            />
            <StatCard
              label="Total de votantes"
              value={summary.electorsCount}
              icon={UserCheck}
            />
            <StatCard
              label="Total de candidatos"
              value={summary.candidatesCount}
              icon={Users}
            />
          </div>
        )
      )}
    </section>
  )
}
