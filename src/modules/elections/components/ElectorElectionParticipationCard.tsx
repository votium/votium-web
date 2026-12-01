import { useId } from 'react'
import type { ReactNode } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Vote,
  XCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { cn } from '@/shared/utils/cn'
import { formatLongDateTime } from '@/shared/utils/formatters'
import { routeTo } from '@/shared/utils/routes'
import {
  canVoteInElection,
  isElectionResultsAvailable,
} from '../election.constants'
import { parseElectionDateTime } from '../lib/election-date-time'
import type {
  ElectionDetail,
  ElectionParticipation,
  ElectionStatusKey,
} from '../types'

const primaryActionClasses =
  'focus-visible:ring-primary-500 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary-500 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-600 active:bg-primary-700 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto'

const secondaryActionClasses =
  'focus-visible:ring-primary-500 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-primary-500/20 bg-white px-4 text-sm font-medium text-primary-600 transition-colors hover:border-primary-500/30 hover:bg-primary-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto'

type StateTone = 'primary' | 'success' | 'neutral' | 'error'

const toneClasses: Record<StateTone, string> = {
  primary: 'border-primary-500/15 bg-primary-50/50',
  success: 'border-success-700/20 bg-success-50',
  neutral: 'border-neutral-200 bg-neutral-50',
  error: 'border-error-700/20 bg-error-50',
}

const iconTileClasses: Record<StateTone, string> = {
  primary: 'bg-white text-primary-600 ring-primary-500/10',
  success: 'bg-white text-success-600 ring-success-700/10',
  neutral: 'bg-white text-neutral-500 ring-neutral-200',
  error: 'bg-white text-error-600 ring-error-700/10',
}

function participationErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

function votedStatusNote(status: ElectionStatusKey): string | null {
  if (status === 'CLOSED') return 'El periodo de votación ha finalizado.'
  if (status === 'CANCELLED') {
    return 'La elección fue cancelada después de tu participación.'
  }
  if (
    status === 'PENDING' ||
    status === 'FINALIZING' ||
    status === 'SYNC_ERROR' ||
    status === 'CREATED'
  ) {
    return 'La votación aún no ha comenzado.'
  }
  return null
}

interface StateCardProps {
  tone: StateTone
  icon: LucideIcon
  title: string
  description: ReactNode
  titleId: string
  role?: 'status' | 'alert'
  children?: ReactNode
}

function StateCard({
  tone,
  icon: Icon,
  title,
  description,
  titleId,
  role,
  children,
}: StateCardProps) {
  return (
    <div className={cn('rounded-2xl border p-5 sm:p-6', toneClasses[tone])}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
        <span
          aria-hidden="true"
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1',
            iconTileClasses[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div role={role}>
            <h2
              id={titleId}
              className="text-base font-semibold text-neutral-900 sm:text-lg"
            >
              {title}
            </h2>
            <div className="mt-1 text-sm leading-6 text-neutral-600">
              {description}
            </div>
          </div>
          {children && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface VoteLinkProps {
  electionId: string
}

function VoteLink({ electionId }: VoteLinkProps) {
  return (
    <Link
      to={routeTo(ROUTES.protected.elector.electionVote, { electionId })}
      className={primaryActionClasses}
    >
      <Vote className="h-4 w-4" aria-hidden="true" />
      Participar en la votación
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  )
}

interface ResultsLinkProps {
  electionId: string
  secondary?: boolean
}

function ResultsLink({ electionId, secondary = false }: ResultsLinkProps) {
  return (
    <Link
      to={routeTo(ROUTES.protected.elector.electionResults, {
        id: electionId,
      })}
      className={secondary ? secondaryActionClasses : primaryActionClasses}
    >
      <BarChart3 className="h-4 w-4" aria-hidden="true" />
      Ver resultados
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  )
}

interface ElectorElectionParticipationCardProps {
  election: ElectionDetail
  participation: ElectionParticipation | null
  isParticipationLoading: boolean
  participationError: ApiError | null
  onRetryParticipation: () => void
}

export function ElectorElectionParticipationCard({
  election,
  participation,
  isParticipationLoading,
  participationError,
  onRetryParticipation,
}: ElectorElectionParticipationCardProps) {
  const titleId = useId()
  const hasVoted = participation?.hasVoted === true
  const canVote =
    participation !== null &&
    canVoteInElection(election.currentStatus, participation.hasVoted)
  const showResults = isElectionResultsAvailable(election.currentStatus)
  const closesAt = parseElectionDateTime(election.endDate, election.endTime)
  const closeLabel = closesAt ? formatLongDateTime(closesAt) : null
  const statusNote = hasVoted ? votedStatusNote(election.currentStatus) : null

  let content: ReactNode

  if (isParticipationLoading) {
    content = (
      <StateCard
        tone="neutral"
        icon={Clock}
        title="Verificando participación"
        titleId={titleId}
        role="status"
        description="Comprobando si ya registraste tu voto en esta elección…"
      >
        {showResults && <ResultsLink electionId={election.id} secondary />}
      </StateCard>
    )
  } else if (participationError) {
    content = (
      <StateCard
        tone="error"
        icon={AlertCircle}
        title="No se pudo verificar tu participación"
        titleId={titleId}
        role="alert"
        description={participationErrorMessage(participationError)}
      >
        <Button variant="secondary" onClick={onRetryParticipation}>
          Reintentar
        </Button>
        {showResults && <ResultsLink electionId={election.id} secondary />}
      </StateCard>
    )
  } else if (hasVoted) {
    content = (
      <StateCard
        tone="success"
        icon={CheckCircle2}
        title="¡Tu participación ha sido registrada!"
        titleId={titleId}
        role="status"
        description={
          <>
            <p>
              Has participado correctamente en este proceso electoral. Gracias
              por formar parte de esta elección.
            </p>
            {statusNote && (
              <p className="mt-2 text-neutral-500">{statusNote}</p>
            )}
          </>
        }
      >
        {showResults && <ResultsLink electionId={election.id} />}
      </StateCard>
    )
  } else if (canVote) {
    content = (
      <StateCard
        tone="primary"
        icon={Vote}
        title="¡Tu participación cuenta!"
        titleId={titleId}
        description={
          <>
            <p>
              Esta elección se encuentra habilitada. Revisa las candidaturas y
              participa antes de que finalice el periodo de votación.
            </p>
            <p className="mt-2 flex items-start gap-2 text-xs font-medium text-neutral-600">
              <Clock
                className="text-primary-500 mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                Cierre de votaciones:{' '}
                <span className="tabular-nums">
                  {closeLabel ?? 'Fecha no disponible'}
                </span>
              </span>
            </p>
          </>
        }
      >
        <VoteLink electionId={election.id} />
      </StateCard>
    )
  } else if (showResults) {
    content = (
      <StateCard
        tone="primary"
        icon={BarChart3}
        title="Resultados disponibles"
        titleId={titleId}
        description="Los resultados oficiales de este proceso electoral ya han sido publicados. Consulta la información correspondiente a esta elección."
      >
        <ResultsLink electionId={election.id} />
      </StateCard>
    )
  } else if (election.currentStatus === 'CLOSED') {
    content = (
      <StateCard
        tone="neutral"
        icon={CalendarCheck2}
        title="El proceso electoral ha finalizado"
        titleId={titleId}
        description="El periodo de votación ha concluido. Los resultados estarán disponibles cuando sean publicados oficialmente."
      />
    )
  } else if (
    election.currentStatus === 'PENDING' ||
    election.currentStatus === 'FINALIZING' ||
    election.currentStatus === 'SYNC_ERROR' ||
    election.currentStatus === 'CREATED'
  ) {
    content = (
      <StateCard
        tone="neutral"
        icon={Clock}
        title="La votación aún no está disponible"
        titleId={titleId}
        description="Este proceso electoral todavía no ha comenzado. Podrás participar cuando se habilite."
      />
    )
  } else if (election.currentStatus === 'CANCELLED') {
    content = (
      <StateCard
        tone="neutral"
        icon={XCircle}
        title="Esta elección fue cancelada"
        titleId={titleId}
        description="El proceso electoral fue cancelado y no se publicarán resultados."
      />
    )
  } else {
    content = (
      <StateCard
        tone="neutral"
        icon={Clock}
        title="No se pudo confirmar tu participación"
        titleId={titleId}
        description="Vuelve a intentarlo para consultar si ya registraste tu voto."
      >
        <Button variant="secondary" onClick={onRetryParticipation}>
          Reintentar
        </Button>
      </StateCard>
    )
  }

  return <section aria-labelledby={titleId}>{content}</section>
}

export type { ElectorElectionParticipationCardProps }
