import { Alert, Button } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { isElectionResultsAvailable } from '../election.constants'
import { useElectionDetail, useElectionResults } from '../hooks'
import { ElectionResultsInfoCard } from './ElectionResultsInfoCard'
import { ElectionResultsSection } from './ElectionResultsSection'
import { ElectionResultsSkeleton } from './ElectionResultsSkeleton'
import { ElectionResultsUnavailable } from './ElectionResultsUnavailable'
import { ElectorElectionDetailSkeleton } from './ElectorElectionDetailSkeleton'
import { ElectorElectionTopNav } from './ElectorElectionTopNav'

function resultsErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

interface ElectorElectionResultsViewProps {
  electionId: string
}

/**
 * Vista de resultados del portal del votante. Solo consulta el endpoint cuando
 * la elección está publicada.
 */
export function ElectorElectionResultsView({
  electionId,
}: ElectorElectionResultsViewProps) {
  const { election, isLoading, error, reload } = useElectionDetail(electionId)
  const isAvailable = election
    ? isElectionResultsAvailable(election.currentStatus)
    : false
  const {
    results,
    isLoading: isResultsLoading,
    error: resultsError,
    reload: reloadResults,
  } = useElectionResults(electionId, isAvailable)

  return (
    <div className="space-y-8">
      <ElectorElectionTopNav contextLabel="Resultados electorales" />

      {isLoading ? (
        <ElectorElectionDetailSkeleton />
      ) : error || !election ? (
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold text-neutral-900">
            Resultados electorales
          </h1>
          <Alert variant="error" title="No se pudo cargar la elección">
            {error ? resultsErrorMessage(error) : ''}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : (
        <>
          <ElectionResultsInfoCard election={election} />

          {!isAvailable ? (
            <ElectionResultsUnavailable status={election.currentStatus} />
          ) : isResultsLoading ? (
            <ElectionResultsSkeleton />
          ) : resultsError ? (
            <div className="space-y-4">
              <Alert
                variant="error"
                title="No se pudieron cargar los resultados"
              >
                {resultsErrorMessage(resultsError)}
              </Alert>
              <Button variant="secondary" onClick={reloadResults}>
                Reintentar
              </Button>
            </div>
          ) : results ? (
            <ElectionResultsSection results={results} />
          ) : null}
        </>
      )}
    </div>
  )
}

export type { ElectorElectionResultsViewProps }
