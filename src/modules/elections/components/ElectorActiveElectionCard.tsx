import { AlertCircle, ArrowRight, CheckCircle2, Vote } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { formatLongDateTime } from '@/shared/utils/formatters'
import { routeTo } from '@/shared/utils/routes'
import {
  canVoteInElection,
  ELECTION_STATUS_BADGE_META,
} from '../election.constants'
import { parseElectionDateTime } from '../lib/election-date-time'
import type { ElectorUpcomingElection } from '../types'

const titleLinkClasses =
  'focus-visible:ring-ring rounded-sm text-xl font-semibold break-words text-neutral-900 underline-offset-4 hover:text-primary-700 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:text-2xl'

const primaryLinkClasses =
  'focus-visible:ring-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary-500 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-600 active:bg-primary-700 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'

const secondaryLinkClasses =
  'focus-visible:ring-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-primary-500/20 bg-white px-4 text-sm font-medium text-primary-600 transition-colors hover:border-primary-500/30 hover:bg-primary-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'

function closingDate(election: ElectorUpcomingElection): string {
  const date = parseElectionDateTime(election.endDate, election.endTime)
  if (!date) return 'Fecha no disponible'
  return formatLongDateTime(date)
}

interface ElectorActiveElectionCardProps {
  election: ElectorUpcomingElection
}

export function ElectorActiveElectionCard({
  election,
}: ElectorActiveElectionCardProps) {
  const statusMeta = ELECTION_STATUS_BADGE_META[election.currentStatus]
  const description = election.description.trim()
  const electionCode = election.electionCode.trim()
  const detailPath = routeTo(ROUTES.protected.elector.election, {
    id: election.id,
  })
  const canVote = canVoteInElection(election.currentStatus, election.hasVoted)

  return (
    <Card className="overflow-hidden">
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3>
              <Link to={detailPath} className={titleLinkClasses}>
                {election.name}
              </Link>
            </h3>
            {description && (
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-neutral-600">
                {description}
              </p>
            )}
            {electionCode && (
              <p className="mt-1 font-mono text-xs break-all text-neutral-500">
                {electionCode}
              </p>
            )}
          </div>
          <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
            {statusMeta.label}
          </Badge>
        </div>

        <div className="flex items-center justify-between gap-4 border-y border-neutral-200 py-4">
          <div className="min-w-0">
            <p className="text-xs text-neutral-500">Estado de participación</p>
            <p className="mt-1 text-base font-semibold text-neutral-900">
              {election.hasVoted ? 'Ya participaste' : 'Pendiente de votar'}
            </p>
          </div>
          <span
            aria-hidden="true"
            className={
              election.hasVoted
                ? 'bg-success-50 text-success-700 flex h-9 w-9 shrink-0 items-center justify-center rounded-full'
                : 'bg-accent-50 text-accent-700 flex h-9 w-9 shrink-0 items-center justify-center rounded-full'
            }
          >
            {election.hasVoted ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
          </span>
        </div>

        <p className="text-sm text-neutral-600">
          Cierre de votaciones:{' '}
          <span className="font-medium text-neutral-900">
            {closingDate(election)}
          </span>
        </p>

        {canVote ? (
          <div className="flex flex-col gap-2">
            <Link
              to={routeTo(ROUTES.protected.elector.electionVote, {
                electionId: election.id,
              })}
              aria-label={`Votar ahora en ${election.name}`}
              className={primaryLinkClasses}
            >
              <Vote className="h-4 w-4" aria-hidden="true" />
              Votar ahora
            </Link>
            <Link to={detailPath} className={secondaryLinkClasses}>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              Ver detalle de la elección
            </Link>
          </div>
        ) : (
          <Link to={detailPath} className={primaryLinkClasses}>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            Ver detalle de la elección
          </Link>
        )}
      </div>
    </Card>
  )
}

export type { ElectorActiveElectionCardProps }
