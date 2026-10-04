import { Gauge, UserCheck, Users, Vote } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Alert, Button, Card, Skeleton } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useDashboardSummary } from '../hooks'
import { DashboardSection } from './DashboardSection'

interface StatCardProps {
  label: string
  value: number
  icon: LucideIcon
  surface: string
  iconSurface: string
}

function StatCard({
  label,
  value,
  icon: Icon,
  surface,
  iconSurface,
}: StatCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className={`flex h-full items-center gap-4 p-5 ${surface}`}>
        <span
          aria-hidden="true"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${iconSurface}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-neutral-700">{label}</p>
          <p className="mt-1 text-3xl leading-none font-semibold text-neutral-900 tabular-nums">
            {value}
          </p>
        </div>
      </div>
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
  const { summary, isLoading, error, reload } = useDashboardSummary()

  return (
    <DashboardSection
      title="Métricas generales"
      description="Totales registrados en el portal de gestión."
      icon={Gauge}
      tone="primary"
    >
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
              surface="border-primary-200 bg-primary-50"
              iconSurface="bg-primary-500/15 text-primary-700"
            />
            <StatCard
              label="Total de votantes"
              value={summary.electorsCount}
              icon={UserCheck}
              surface="border-accent-200 bg-accent-50"
              iconSurface="bg-accent-500/15 text-accent-700"
            />
            <StatCard
              label="Total de candidatos"
              value={summary.candidatesCount}
              icon={Users}
              surface="border-info-500/30 bg-info-50"
              iconSurface="bg-info-500/15 text-info-700"
            />
          </div>
        )
      )}
    </DashboardSection>
  )
}
