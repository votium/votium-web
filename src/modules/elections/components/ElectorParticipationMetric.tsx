import { Vote } from 'lucide-react'
import { Alert, Button, Card, Skeleton } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useElectorParticipationSummary } from '../hooks'
import { ElectorMetricCard } from './ElectorMetricCard'

function participationErrorMessage(error: ApiError): string {
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  return error.message
}

function ParticipationMetricSkeleton() {
  return (
    <Card className="h-full">
      <div
        role="status"
        aria-live="polite"
        className="flex h-full flex-col gap-3 p-5"
      >
        <p className="sr-only">Cargando tu participación…</p>
        <Skeleton variant="circle" className="h-11 w-11" />
        <Skeleton variant="text" className="h-4 w-32" />
        <Skeleton variant="text" className="h-8 w-16" />
        <Skeleton variant="text" className="h-4 w-40" />
      </div>
    </Card>
  )
}

export function ElectorParticipationMetric() {
  const { summary, isLoading, error, reload } = useElectorParticipationSummary()

  if (isLoading) return <ParticipationMetricSkeleton />

  if (error) {
    return (
      <Card className="h-full">
        <div className="flex h-full flex-col gap-3 p-5">
          <Alert variant="error" title="No se pudo cargar tu participación">
            {participationErrorMessage(error)}
          </Alert>
          <Button size="sm" variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <ElectorMetricCard
      label="Mi participación"
      value={summary?.participatedElections ?? 0}
      description="Elecciones completadas"
      icon={Vote}
      tone="success"
    />
  )
}
