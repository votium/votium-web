import { useId } from 'react'
import { ArrowLeft, BarChart3, BookOpen, Vote } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Note } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { routeTo } from '@/shared/utils/routes'
import {
  canVoteInElection,
  isElectionResultsAvailable,
} from '../election.constants'
import type {
  ElectionDetail,
  ElectionParticipation,
  ElectionStatusKey,
} from '../types'

function participationErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

function unavailableVoteMessage(status: ElectionStatusKey): string | null {
  if (status === 'PENDING' || status === 'CREATED') {
    return 'La votación aún no está disponible.'
  }
  if (status === 'CLOSED') {
    return 'La votación ya cerró. Los resultados se habilitarán cuando la elección sea publicada.'
  }
  if (status === 'PUBLISHED') {
    return 'La votación ya cerró y los resultados están publicados.'
  }
  if (status === 'CANCELLED') {
    return 'Esta elección fue cancelada.'
  }
  return null
}

interface ElectorElectionActionsProps {
  election: ElectionDetail
  participation: ElectionParticipation | null
  isParticipationLoading: boolean
  participationError: ApiError | null
  onRetryParticipation: () => void
}

export function ElectorElectionActions({
  election,
  participation,
  isParticipationLoading,
  participationError,
  onRetryParticipation,
}: ElectorElectionActionsProps) {
  const navigate = useNavigate()
  const titleId = useId()
  const canVote =
    participation !== null &&
    canVoteInElection(election.currentStatus, participation.hasVoted)
  const showResults = isElectionResultsAvailable(election.currentStatus)
  const unavailableMessage = unavailableVoteMessage(election.currentStatus)

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Acciones
      </h2>

      {isParticipationLoading && (
        <Note variant="info" title="Verificando participación">
          Comprobando si ya registraste tu voto en esta elección…
        </Note>
      )}

      {participationError && (
        <div className="space-y-3">
          <Alert variant="error" title="No se pudo verificar tu participación">
            {participationErrorMessage(participationError)}
          </Alert>
          <Button variant="secondary" onClick={onRetryParticipation}>
            Reintentar
          </Button>
        </div>
      )}

      {!isParticipationLoading &&
        !participationError &&
        participation?.hasVoted && (
          <Alert
            variant="success"
            title="Tu voto ya fue registrado"
            role="status"
          >
            Ya participaste en esta elección y no puedes volver a votar.
          </Alert>
        )}

      {!isParticipationLoading &&
        !participationError &&
        participation !== null &&
        !participation.hasVoted &&
        election.currentStatus !== 'ACTIVE' &&
        unavailableMessage && <Note variant="info">{unavailableMessage}</Note>}

      <div
        role="group"
        aria-label="Acciones de la elección"
        className="flex flex-wrap gap-2"
      >
        {canVote && (
          <Button
            icon={<Vote className="h-4 w-4" />}
            onClick={() =>
              navigate(
                routeTo(ROUTES.protected.elector.electionVote, {
                  electionId: election.id,
                }),
              )
            }
          >
            Votar
          </Button>
        )}

        {showResults && (
          <Button
            variant="secondary"
            icon={<BarChart3 className="h-4 w-4" />}
            onClick={() =>
              navigate(
                routeTo(ROUTES.protected.elector.electionResults, {
                  id: election.id,
                }),
              )
            }
          >
            Ver resultados
          </Button>
        )}

        <Button
          variant="secondary"
          icon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.protected.elector.index)}
        >
          Volver al inicio
        </Button>

        <Button
          variant="ghost"
          icon={<BookOpen className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.protected.elector.guide)}
        >
          Ver guía de usuario
        </Button>
      </div>
    </section>
  )
}

export type { ElectorElectionActionsProps }
