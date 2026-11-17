import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert, Button } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { routeTo } from '@/shared/utils/routes'
import { isElectionResultsAvailable } from '../election.constants'
import { useElectionDetail, useElectionResults } from '../hooks'
import { ElectionResultsInfoCard } from './ElectionResultsInfoCard'
import { ElectionResultsSection } from './ElectionResultsSection'
import { ElectionResultsSkeleton } from './ElectionResultsSkeleton'
import { ElectionResultsUnavailable } from './ElectionResultsUnavailable'

function errorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.electionRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

interface ElectionResultsViewProps {
  electionId: string
}

/**
 * Vista de resultados del portal de gestión. Comparte la presentación de
 * resultados con el portal del votante y conserva el enlace al detalle.
 */
export function ElectionResultsView({ electionId }: ElectionResultsViewProps) {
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

  if (isLoading) {
    return <ElectionResultsSkeleton />
  }

  if (error || !election) {
    return (
      <div className="space-y-4">
        <Alert variant="error" title="No se pudo cargar la elección">
          {error ? errorMessage(error) : ''}
        </Alert>
        <Button variant="secondary" onClick={reload}>
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to={routeTo(ROUTES.protected.management.electionShow, {
          id: election.id,
        })}
        className="text-primary-600 hover:text-primary-700 focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a la elección
      </Link>

      <ElectionResultsInfoCard election={election} headingLevel="h2" />

      {!isAvailable ? (
        <ElectionResultsUnavailable status={election.currentStatus} />
      ) : isResultsLoading ? (
        <ElectionResultsSkeleton />
      ) : resultsError ? (
        <div className="space-y-4">
          <Alert variant="error" title="No se pudieron cargar los resultados">
            {errorMessage(resultsError)}
          </Alert>
          <Button variant="secondary" onClick={reloadResults}>
            Reintentar
          </Button>
        </div>
      ) : results ? (
        <ElectionResultsSection results={results} />
      ) : null}
    </div>
  )
}

export type { ElectionResultsViewProps }
