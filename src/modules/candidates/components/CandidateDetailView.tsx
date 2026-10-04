import { Alert, Button, Skeleton, SkeletonText } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useCandidate } from '../hooks'
import { CandidateDetailCard } from './CandidateDetailCard'
import { CandidateElections } from './CandidateElections'

function candidateDetailErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.candidateInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.candidateRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.candidateNotFound
  return error.message
}

interface CandidateDetailViewProps {
  candidateId: string
}

export function CandidateDetailView({ candidateId }: CandidateDetailViewProps) {
  const { candidate, isLoading, error, reload } = useCandidate(candidateId)

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-6">
        <p className="sr-only">Cargando candidato…</p>
        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <Skeleton variant="text" height={20} width="40%" />
          <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonText key={index} lines={2} />
            ))}
          </div>
          <div className="mt-6 border-t border-neutral-200 pt-5">
            <Skeleton variant="text" height={16} width="30%" />
            <div className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <SkeletonText key={index} lines={2} />
              ))}
            </div>
          </div>
          <div className="mt-6 border-t border-neutral-200 pt-5">
            <Skeleton variant="text" height={16} width="30%" />
            <div className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonText key={index} lines={2} />
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton variant="text" height={20} width="30%" />
          <Skeleton variant="rect" className="h-40 w-full" />
        </div>
      </div>
    )
  }

  if (error || !candidate) {
    return (
      <>
        <Alert variant="error" title="No se pudo cargar el candidato">
          {error ? candidateDetailErrorMessage(error) : ''}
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
      <CandidateDetailCard candidate={candidate} />
      <CandidateElections elections={candidate.elections} />
    </div>
  )
}

export type { CandidateDetailViewProps }
