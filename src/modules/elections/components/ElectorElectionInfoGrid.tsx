import { useId } from 'react'
import { CalendarDays, Clock, UserCheck, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { formatElectionDateTime } from '../lib/election-date-time'
import type { ElectionDetail } from '../types'

const numberFormatter = new Intl.NumberFormat('es-ES')

interface InfoItemProps {
  icon: LucideIcon
  label: string
  value: string
  numeric?: boolean
}

function InfoItem({ icon: Icon, label, value, numeric }: InfoItemProps) {
  return (
    <div className="flex h-full gap-3 rounded-xl border border-neutral-200 bg-white p-4">
      <span
        aria-hidden="true"
        className="bg-primary-50 text-primary-600 ring-primary-500/10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-neutral-500 uppercase">
          {label}
        </p>
        <p
          className={cn(
            'mt-1 text-sm font-semibold break-words text-neutral-900',
            numeric && 'tabular-nums',
          )}
        >
          {value}
        </p>
      </div>
    </div>
  )
}

interface ElectorElectionInfoGridProps {
  election: ElectionDetail
}

export function ElectorElectionInfoGrid({
  election,
}: ElectorElectionInfoGridProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Información de la elección
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InfoItem
          icon={CalendarDays}
          label="Inicio de votaciones"
          value={formatElectionDateTime(election.startDate, election.startTime)}
          numeric
        />
        <InfoItem
          icon={Clock}
          label="Cierre de votaciones"
          value={formatElectionDateTime(election.endDate, election.endTime)}
          numeric
        />
        <InfoItem
          icon={Users}
          label="Candidaturas registradas"
          value={numberFormatter.format(election.candidacies.length)}
          numeric
        />
        <InfoItem
          icon={UserCheck}
          label="Electores registrados"
          value={numberFormatter.format(election.registeredVoters)}
          numeric
        />
      </div>
    </section>
  )
}

export type { ElectorElectionInfoGridProps }
