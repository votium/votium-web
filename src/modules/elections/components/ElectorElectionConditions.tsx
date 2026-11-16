import { useId } from 'react'
import { CalendarDays, CircleDot } from 'lucide-react'
import { Badge } from '@/shared/components/ui'
import { formatDateTime } from '@/shared/utils/formatters'
import { parseElectionDateTime } from '../lib/election-date-time'
import type { ElectionDetail } from '../types'

interface ElectorElectionConditionsProps {
  election: ElectionDetail
}

export function ElectorElectionConditions({
  election,
}: ElectorElectionConditionsProps) {
  const titleId = useId()
  const start = parseElectionDateTime(election.startDate, election.startTime)
  const end = parseElectionDateTime(election.endDate, election.endTime)
  const periodDescription =
    start && end
      ? `Desde el ${formatDateTime(start)} hasta el ${formatDateTime(end)}.`
      : 'Las fechas del periodo electoral no están disponibles.'

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-base font-semibold text-neutral-900">
        Condiciones de votación
      </h2>

      <div className="rounded-xl border border-neutral-200 bg-white">
        <ul className="divide-y divide-neutral-100">
          <li className="flex items-start gap-3 p-4 sm:p-5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-50 text-neutral-500 ring-1 ring-neutral-200"
            >
              <CalendarDays className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-neutral-900">
                Periodo habilitado para votar
              </p>
              <p className="mt-1 text-sm leading-6 text-neutral-600">
                {periodDescription}
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 p-4 sm:p-5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-50 text-neutral-500 ring-1 ring-neutral-200"
            >
              <CircleDot className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-neutral-900">
                  Voto en blanco
                </p>
                <Badge
                  variant={election.blankVoteEnabled ? 'success' : 'neutral'}
                  size="sm"
                >
                  {election.blankVoteEnabled ? 'Habilitado' : 'No habilitado'}
                </Badge>
              </div>
              <p className="mt-1 text-sm leading-6 text-neutral-600">
                {election.blankVoteEnabled
                  ? 'La urna incluye la opción de voto en blanco.'
                  : 'La urna no incluye la opción de voto en blanco.'}
              </p>
            </div>
          </li>
        </ul>
      </div>
    </section>
  )
}

export type { ElectorElectionConditionsProps }
