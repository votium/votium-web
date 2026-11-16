import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Users,
} from 'lucide-react'
import { Badge, Card } from '@/shared/components/ui'
import type { BadgeVariant } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { formatDate, formatDateTime } from '@/shared/utils/formatters'
import { routeTo } from '@/shared/utils/routes'
import { cn } from '@/shared/utils/cn'
import {
  canVoteInElection,
  ELECTOR_ELECTION_CATEGORY_META,
  isElectionResultsAvailable,
} from '../election.constants'
import type {
  ElectorElectionCategoryKey,
  ElectorElectionHistoryItem,
} from '../types'
import { ElectorParticipationIndicator } from './ElectorParticipationIndicator'

const primaryActionClasses =
  'focus-visible:ring-primary-500 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary-500 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-600 active:bg-primary-700 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto'

const secondaryActionClasses =
  'focus-visible:ring-primary-500 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-primary-500/20 bg-white px-4 text-sm font-medium text-primary-600 transition-colors hover:border-primary-500/30 hover:bg-primary-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto'

const iconTileClasses: Record<ElectorElectionCategoryKey, string> = {
  participations: 'bg-success-50 text-success-600 ring-success-700/10',
  available: 'bg-primary-50 text-primary-600 ring-primary-500/10',
  finished: 'bg-neutral-100 text-neutral-500 ring-neutral-200',
}

interface CategoryBadge {
  label: string
  variant: BadgeVariant
  dot?: boolean
}

function categoryBadge(
  election: ElectorElectionHistoryItem,
  category: ElectorElectionCategoryKey,
): CategoryBadge | null {
  if (category === 'available') {
    return election.currentStatus === 'ACTIVE'
      ? { label: 'En curso', variant: 'success', dot: true }
      : { label: 'Próximamente', variant: 'info' }
  }

  if (category === 'finished') {
    return { label: 'Finalizada', variant: 'neutral' }
  }

  return null
}

function parseDateTime(date: string, time: string): Date | null {
  const value = new Date(`${date}T${time}`)
  return Number.isNaN(value.getTime()) ? null : value
}

function formatElectionDateTime(date: string, time: string): string {
  const value = parseDateTime(date, time)
  return value ? formatDateTime(value) : 'Fecha no disponible'
}

function formatPeriod(election: ElectorElectionHistoryItem): string {
  const start = parseDateTime(election.startDate, election.startTime)
  const end = parseDateTime(election.endDate, election.endTime)
  if (!start || !end) return 'Periodo no disponible'
  return `${formatDate(start)} – ${formatDate(end)}`
}

function formatParticipationDate(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null
  return formatDateTime(date)
}

function candidaciesLabel(count: number): string {
  return `${count} ${count === 1 ? 'candidatura' : 'candidaturas'}`
}

interface ElectorElectionCardProps {
  election: ElectorElectionHistoryItem
  category: ElectorElectionCategoryKey
}

/**
 * Tarjeta horizontal de una elección del votante. No muestra candidaturas ni
 * ninguna información que permita inferir el sentido del voto.
 */
export function ElectorElectionCard({
  election,
  category,
}: ElectorElectionCardProps) {
  const meta = ELECTOR_ELECTION_CATEGORY_META[category]
  const Icon = meta.icon
  const badge = categoryBadge(election, category)
  const description = election.description.trim()
  const canVote = canVoteInElection(election.currentStatus, election.hasVoted)
  const resultsAvailable = isElectionResultsAvailable(election.currentStatus)
  const participationDate = formatParticipationDate(election.participationDate)
  const detailPath = routeTo(ROUTES.protected.elector.election, {
    id: election.id,
  })

  return (
    <Card
      className={cn(
        'h-full transition-[border-color,box-shadow] duration-200 hover:shadow-sm',
        category === 'available'
          ? 'border-primary-500/15 hover:border-primary-500/30'
          : 'hover:border-primary-500/20',
      )}
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-5">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1',
              iconTileClasses[category],
            )}
          >
            <Icon className="h-5 w-5" />
          </span>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={detailPath}
                aria-label={`Ver detalle de ${election.name}`}
                className="focus-visible:ring-primary-500 hover:text-primary-600 rounded-sm text-base leading-snug font-semibold break-words text-neutral-900 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {election.name}
              </Link>
              {badge && (
                <Badge size="sm" variant={badge.variant} dot={badge.dot}>
                  {badge.label}
                </Badge>
              )}
            </div>

            {category === 'available' && description && (
              <p className="line-clamp-2 text-sm leading-relaxed text-neutral-600">
                {description}
              </p>
            )}

            <p className="text-xs text-neutral-500">
              <span className="font-medium text-neutral-600">
                Periodo electoral:
              </span>{' '}
              <span className="tabular-nums">{formatPeriod(election)}</span>
            </p>

            {category === 'participations' && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                <ElectorParticipationIndicator election={election} />
                {participationDate && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                    <CalendarCheck2
                      className="text-success-600 h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    <span>
                      Participaste el{' '}
                      <span className="font-medium text-neutral-700 tabular-nums">
                        {participationDate}
                      </span>
                    </span>
                  </span>
                )}
              </div>
            )}

            {category === 'available' && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  Inicio:{' '}
                  <span className="font-medium text-neutral-700 tabular-nums">
                    {formatElectionDateTime(
                      election.startDate,
                      election.startTime,
                    )}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800">
                  <Clock
                    className="text-primary-500 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  Cierre:{' '}
                  <span className="tabular-nums">
                    {formatElectionDateTime(election.endDate, election.endTime)}
                  </span>
                </span>
                {election.candidaciesCount !== null && (
                  <span className="inline-flex items-center gap-1.5">
                    <Users
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    {candidaciesLabel(election.candidaciesCount)}
                  </span>
                )}
                {election.electionCode.trim() && (
                  <span className="font-mono break-all text-neutral-400">
                    {election.electionCode}
                  </span>
                )}
              </div>
            )}

            {category === 'finished' && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  Finalizó el{' '}
                  <span className="font-medium text-neutral-700 tabular-nums">
                    {formatElectionDateTime(election.endDate, election.endTime)}
                  </span>
                </span>
                {resultsAvailable ? (
                  <span className="text-success-700 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Resultados publicados
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Resultados pendientes de publicación
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:w-auto sm:items-stretch">
          {category === 'available' &&
            (canVote ? (
              <Link
                to={routeTo(ROUTES.protected.elector.electionVote, {
                  electionId: election.id,
                })}
                aria-label={`Votar en ${election.name}`}
                className={primaryActionClasses}
              >
                Votar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to={detailPath}
                aria-label={`Ver elección ${election.name}`}
                className={secondaryActionClasses}
              >
                Ver elección
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ))}

          {category !== 'available' && category !== 'participations' && (
            <Link
              to={detailPath}
              aria-label={`Ver detalle de ${election.name}`}
              className={secondaryActionClasses}
            >
              Ver detalle
            </Link>
          )}

          {category === 'finished' && resultsAvailable && (
            <Link
              to={routeTo(ROUTES.protected.elector.electionResults, {
                id: election.id,
              })}
              aria-label={`Consultar resultados de ${election.name}`}
              className={secondaryActionClasses}
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Consultar resultados
            </Link>
          )}

          {category === 'participations' && (
            <Link
              to={detailPath}
              aria-label={`Ver detalle de ${election.name}`}
              className={secondaryActionClasses}
            >
              Ver detalle
            </Link>
          )}

          {category === 'available' && canVote && (
            <Link
              to={detailPath}
              aria-label={`Ver detalle de ${election.name}`}
              className={secondaryActionClasses}
            >
              Ver detalle
            </Link>
          )}
        </div>
      </div>
    </Card>
  )
}

export type { ElectorElectionCardProps }
