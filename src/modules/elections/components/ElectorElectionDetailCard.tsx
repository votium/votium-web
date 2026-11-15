import { useId } from 'react'
import { Badge } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import { formatDateTime } from '@/shared/utils/formatters'
import { ELECTION_STATUS_BADGE_META } from '../election.constants'
import type { ElectionDetail } from '../types'

interface DetailFieldProps {
  label: string
  value: string
  numeric?: boolean
  fullWidth?: boolean
}

function DetailField({ label, value, numeric, fullWidth }: DetailFieldProps) {
  return (
    <div className={cn(fullWidth && 'sm:col-span-2')}>
      <dt className="text-sm text-neutral-600">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-medium break-words text-neutral-900',
          numeric && 'tabular-nums',
        )}
      >
        {value.trim() ? value : '—'}
      </dd>
    </div>
  )
}

/** `YYYY-MM-DD` + `HH:mm:ss` → fecha/hora local (sin desfase horario). */
function localDateTime(date: string, time: string): string {
  return formatDateTime(new Date(`${date}T${time}`))
}

interface ElectorElectionDetailCardProps {
  election: ElectionDetail
}

export function ElectorElectionDetailCard({
  election,
}: ElectorElectionDetailCardProps) {
  const titleId = useId()
  const statusMeta = ELECTION_STATUS_BADGE_META[election.currentStatus]

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-lg border border-neutral-200 bg-white p-6"
    >
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Información de la elección
      </h2>

      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <DetailField label="Nombre" value={election.name} fullWidth />
        <DetailField
          label="Código de elección"
          value={election.electionCode}
          numeric
        />
        <div>
          <dt className="text-sm text-neutral-600">Estado</dt>
          <dd className="mt-1">
            <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
              {statusMeta.label}
            </Badge>
          </dd>
        </div>
        <DetailField
          label="Descripción"
          value={election.description}
          fullWidth
        />
        <DetailField
          label="Inicio"
          value={localDateTime(election.startDate, election.startTime)}
          numeric
        />
        <DetailField
          label="Fin"
          value={localDateTime(election.endDate, election.endTime)}
          numeric
        />
        <DetailField
          label="Voto en blanco"
          value={election.blankVoteEnabled ? 'Sí' : 'No'}
        />
        <DetailField
          label="Votantes registrados"
          value={String(election.registeredVoters)}
          numeric
        />
      </dl>
    </section>
  )
}

export type { ElectorElectionDetailCardProps }
