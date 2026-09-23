import { Alert, Button, Skeleton, SkeletonText } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useElector } from '../hooks'
import { ElectorDetailCard } from './ElectorDetailCard'
import { ElectorElections } from './ElectorElections'

const ELECTOR_DETAIL_ERROR_MESSAGES: Record<string, string> = {}

function electorDetailErrorMessage(error: ApiError): string {
  if (error.code) {
    const mapped = ELECTOR_DETAIL_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 400) return ERROR_MESSAGES.electorInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.electorRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

interface ElectorDetailViewProps {
  electorId: string
}

export function ElectorDetailView({ electorId }: ElectorDetailViewProps) {
  const { elector, isLoading, error, reload } = useElector(electorId)

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-6">
        <p className="sr-only">Cargando votante…</p>
        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <Skeleton variant="text" height={20} width="40%" />
          <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {Array.from({ length: 9 }).map((_, index) => (
              <SkeletonText key={index} lines={2} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton variant="text" height={20} width="30%" />
          <Skeleton variant="rect" className="h-40 w-full" />
        </div>
      </div>
    )
  }

  if (error || !elector) {
    return (
      <>
        <Alert variant="error" title="No se pudo cargar el votante">
          {error ? electorDetailErrorMessage(error) : ''}
        </Alert>
        <div className="mt-3">
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      </>
    )
  }

  return (
    <div className="space-y-6">
      <ElectorDetailCard elector={elector} />
      <ElectorElections elections={elector.elections} />
    </div>
  )
}

export type { ElectorDetailViewProps }
