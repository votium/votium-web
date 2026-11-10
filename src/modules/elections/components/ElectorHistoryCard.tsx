import { Link } from 'react-router-dom'
import { ArrowUpRight, BarChart3, CalendarCheck2 } from 'lucide-react'
import { Badge, Card } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { formatDateTime } from '@/shared/utils/formatters'
import { routeTo } from '@/shared/utils/routes'
import {
  ELECTION_STATUS_BADGE_META,
  isElectionResultsAvailable,
} from '../election.constants'
import type { ElectorElectionHistoryItem } from '../types'

const actionLinkClasses =
  'focus-visible:ring-ring inline-flex h-9 items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'

/** `YYYY-MM-DD` + `HH:mm:ss` → fecha/hora local (sin desfase horario). */
function localDateTime(date: string, time: string): string {
  return formatDateTime(new Date(`${date}T${time}`))
}

function participationLabel(election: ElectorElectionHistoryItem): string {
  const date = election.participationDate
  if (!date || Number.isNaN(date.getTime())) {
    return 'Participación registrada'
  }
  return formatDateTime(date)
}

interface HistoryFieldProps {
  label: string
  value: string
  numeric?: boolean
}

function HistoryField({ label, value, numeric }: HistoryFieldProps) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
        {label}
      </dt>
      <dd
        className={
          numeric
            ? 'mt-0.5 text-sm font-medium text-neutral-900 tabular-nums'
            : 'mt-0.5 text-sm font-medium break-words text-neutral-900'
        }
      >
        {value.trim() ? value : '—'}
      </dd>
    </div>
  )
}

interface ElectorHistoryCardProps {
  election: ElectorElectionHistoryItem
}

/**
 * Tarjeta de una elección pasada del votante. No muestra candidaturas ni
 * ninguna información que permita inferir el sentido del voto.
 */
export function ElectorHistoryCard({ election }: ElectorHistoryCardProps) {
  const statusMeta = ELECTION_STATUS_BADGE_META[election.currentStatus]
  const description = election.description.trim()
  const showResults = isElectionResultsAvailable(election.currentStatus)

  return (
    <Card className="h-full">
      <div className="flex h-full flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={routeTo(ROUTES.protected.elector.election, {
                id: election.id,
              })}
              className="focus-visible:ring-ring text-primary-700 inline-flex items-start gap-1.5 rounded-sm text-base font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <span className="break-words">{election.name}</span>
              <ArrowUpRight
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            </Link>
            {election.electionCode.trim() && (
              <p className="mt-1 font-mono text-xs break-all text-neutral-500">
                {election.electionCode}
              </p>
            )}
          </div>
          <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
            {statusMeta.label}
          </Badge>
        </div>

        {description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-neutral-600">
            {description}
          </p>
        )}

        <div className="border-primary-100 bg-primary-50 rounded-md border p-3">
          <p className="text-primary-700 text-xs font-semibold tracking-wide uppercase">
            Tu participación
          </p>
          <p className="text-primary-700 mt-1 flex items-center gap-1.5 text-sm font-semibold">
            <CalendarCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{participationLabel(election)}</span>
          </p>
        </div>

        <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
          <HistoryField
            label="Inicio"
            value={localDateTime(election.startDate, election.startTime)}
            numeric
          />
          <HistoryField
            label="Fin"
            value={localDateTime(election.endDate, election.endTime)}
            numeric
          />
          <HistoryField
            label="Votantes registrados"
            value={election.registeredVoters.toLocaleString('es-ES')}
            numeric
          />
        </dl>

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Link
            to={routeTo(ROUTES.protected.elector.election, {
              id: election.id,
            })}
            className={actionLinkClasses}
          >
            Ver detalle
          </Link>
          {showResults && (
            <Link
              to={routeTo(ROUTES.protected.elector.electionResults, {
                id: election.id,
              })}
              className={actionLinkClasses}
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Ver resultados
            </Link>
          )}
        </div>
      </div>
    </Card>
  )
}

export type { ElectorHistoryCardProps }
