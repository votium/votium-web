import { Hash } from 'lucide-react'
import { Badge, Card } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import { ELECTION_STATUS_BADGE_META } from '../election.constants'
import type { ElectionDetail, ElectionStatusKey } from '../types'

const RESULTS_STATUS_LABELS: Record<ElectionStatusKey, string> = {
  PENDING: 'Pendiente',
  FINALIZING: 'Finalizando',
  SYNC_ERROR: 'Error de sincronización',
  CREATED: 'Creada',
  ACTIVE: 'Activa',
  CLOSED: 'Cerrada',
  PUBLISHED: 'Resultados publicados',
  CANCELLED: 'Cancelada',
}

interface ElectionResultsInfoCardProps {
  election: ElectionDetail
  headingLevel?: 'h1' | 'h2'
  className?: string
}

/**
 * Tarjeta principal de la página de resultados. Agrupa la identidad del
 * proceso y su estado sin competir con la gráfica.
 */
export function ElectionResultsInfoCard({
  election,
  headingLevel = 'h1',
  className,
}: ElectionResultsInfoCardProps) {
  const Heading = headingLevel
  const title = election.name.trim() || 'Elección'
  const description = election.description.trim()
  const electionCode = election.electionCode.trim()
  const statusMeta = ELECTION_STATUS_BADGE_META[election.currentStatus]

  return (
    <Card className={cn('p-6 shadow-sm sm:p-8', className)}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <Heading className="max-w-[32ch] text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance text-neutral-900 sm:text-3xl">
            {title}
          </Heading>
          {description && (
            <p className="mt-3 max-w-[68ch] text-sm leading-6 text-neutral-600 sm:text-[15px]">
              {description}
            </p>
          )}
        </div>

        <div className="order-first self-start sm:order-none">
          <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
            {RESULTS_STATUS_LABELS[election.currentStatus]}
          </Badge>
        </div>
      </div>

      {electionCode && (
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4 text-xs text-neutral-600">
          <Hash className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
          <span className="font-medium text-neutral-600">
            Código de elección
          </span>
          <span className="font-mono break-all text-neutral-600">
            {electionCode}
          </span>
        </div>
      )}
    </Card>
  )
}

export type { ElectionResultsInfoCardProps }
