import { Alert, Button, Skeleton, SkeletonText } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useElectionDetail, useElectionParticipation } from '../hooks'
import { ElectorElectionActions } from './ElectorElectionActions'
import { ElectorElectionCandidacies } from './ElectorElectionCandidacies'
import { ElectorElectionDetailCard } from './ElectorElectionDetailCard'

function electionDetailErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

interface ElectorElectionDetailViewProps {
  electionId: string
  electorId: string
}

export function ElectorElectionDetailView({
  electionId,
  electorId,
}: ElectorElectionDetailViewProps) {
  const { election, isLoading, error, reload } = useElectionDetail(electionId)
  const {
    participation,
    isLoading: isParticipationLoading,
    error: participationError,
    reload: reloadParticipation,
  } = useElectionParticipation(electorId, electionId)

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-6">
        <p className="sr-only">Cargando elección…</p>
        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <Skeleton variant="text" height={20} width="40%" />
          <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {Array.from({ length: 7 }).map((_, index) => (
              <SkeletonText
                key={index}
                lines={2}
                className={index < 2 ? 'sm:col-span-2' : undefined}
              />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton variant="text" height={20} width="30%" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} variant="rect" className="h-20 w-full" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !election) {
    return (
      <>
        <Alert variant="error" title="No se pudo cargar la elección">
          {error ? electionDetailErrorMessage(error) : ''}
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
      <ElectorElectionActions
        election={election}
        participation={participation}
        isParticipationLoading={isParticipationLoading}
        participationError={participationError}
        onRetryParticipation={reloadParticipation}
      />
      <ElectorElectionDetailCard election={election} />
      <ElectorElectionCandidacies candidacies={election.candidacies} />
    </div>
  )
}

export type { ElectorElectionDetailViewProps }
