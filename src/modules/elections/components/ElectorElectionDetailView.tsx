import { Alert, Button } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useElectionDetail, useElectionParticipation } from '../hooks'
import { ElectorElectionCandidacies } from './ElectorElectionCandidacies'
import { ElectorElectionConditions } from './ElectorElectionConditions'
import { ElectorElectionDetailHeader } from './ElectorElectionDetailHeader'
import { ElectorElectionDetailSkeleton } from './ElectorElectionDetailSkeleton'
import { ElectorElectionInfoGrid } from './ElectorElectionInfoGrid'
import { ElectorElectionParticipationCard } from './ElectorElectionParticipationCard'
import { ElectorElectionTopNav } from './ElectorElectionTopNav'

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

  return (
    <div className="space-y-6">
      <ElectorElectionTopNav />

      {isLoading ? (
        <ElectorElectionDetailSkeleton />
      ) : error || !election ? (
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold text-neutral-900">Elección</h1>
          <Alert variant="error" title="No se pudo cargar la elección">
            {error ? electionDetailErrorMessage(error) : ''}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : (
        <>
          <ElectorElectionDetailHeader election={election} />
          <ElectorElectionParticipationCard
            election={election}
            participation={participation}
            isParticipationLoading={isParticipationLoading}
            participationError={participationError}
            onRetryParticipation={reloadParticipation}
          />
          <ElectorElectionInfoGrid election={election} />
          <ElectorElectionCandidacies candidacies={election.candidacies} />
          <ElectorElectionConditions election={election} />
        </>
      )}
    </div>
  )
}

export type { ElectorElectionDetailViewProps }
