import { Vote } from 'lucide-react'
import { Badge } from '@/shared/components/ui'
import { ELECTION_STATUS_BADGE_META } from '../election.constants'
import type { ElectionDetail, ElectionStatusKey } from '../types'

const STATUS_DESCRIPTORS: Record<ElectionStatusKey, string> = {
  PENDING: 'Configuración inicial',
  FINALIZING: 'Finalizando la configuración',
  SYNC_ERROR: 'Configuración no completada',
  CREATED: 'Aún no ha comenzado',
  ACTIVE: 'Votación abierta',
  CLOSED: 'Votación finalizada',
  PUBLISHED: 'Resultados publicados',
  CANCELLED: 'Proceso cancelado',
}

interface ElectorElectionDetailHeaderProps {
  election: ElectionDetail
}

export function ElectorElectionDetailHeader({
  election,
}: ElectorElectionDetailHeaderProps) {
  const title = election.name.trim() || 'Elección'
  const description = election.description.trim()
  const electionCode = election.electionCode.trim()
  const statusMeta = ELECTION_STATUS_BADGE_META[election.currentStatus]

  return (
    <header className="border-primary-500/10 bg-primary-50/60 rounded-2xl border p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="border-primary-500/10 text-primary-600 inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-[11px] font-semibold tracking-[0.16em] uppercase">
            <Vote className="h-3.5 w-3.5" aria-hidden="true" />
            Detalle del proceso electoral
          </p>

          <h1 className="text-primary-700 mt-4 max-w-[65ch] text-[30px] leading-[1.1] font-bold tracking-[-0.02em] break-words sm:text-[32px]">
            {title}
          </h1>

          {description && (
            <p className="mt-3 max-w-[65ch] text-sm leading-6 text-neutral-600 sm:text-[15px]">
              {description}
            </p>
          )}

          {electionCode && (
            <p className="mt-3 text-xs text-neutral-500">
              <span className="font-medium text-neutral-600">
                Código de elección:
              </span>{' '}
              <span className="font-mono break-all">{electionCode}</span>
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
            {statusMeta.label}
          </Badge>
          <p className="text-xs font-medium text-neutral-500">
            {STATUS_DESCRIPTORS[election.currentStatus]}
          </p>
        </div>
      </div>
    </header>
  )
}

export type { ElectorElectionDetailHeaderProps }
