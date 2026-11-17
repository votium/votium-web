import { Clock3 } from 'lucide-react'
import { Badge, Card } from '@/shared/components/ui'
import {
  ELECTION_RESULTS_UNAVAILABLE_MESSAGE,
  ELECTION_RESULTS_UNAVAILABLE_TITLE,
  ELECTION_STATUS_BADGE_META,
} from '../election.constants'
import type { ElectionStatusKey } from '../types'

interface ElectionResultsUnavailableProps {
  status: ElectionStatusKey
}

/**
 * Estado informativo previo a la publicación. No muestra cifras ni una
 * gráfica vacía porque todavía no existen resultados oficiales.
 */
export function ElectionResultsUnavailable({
  status,
}: ElectionResultsUnavailableProps) {
  const statusMeta = ELECTION_STATUS_BADGE_META[status]
  const isCancelled = status === 'CANCELLED'

  return (
    <Card className="px-6 py-10 text-center sm:px-10 sm:py-12">
      <div className="mx-auto flex max-w-xl flex-col items-center">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-500"
        >
          <Clock3 className="h-6 w-6" />
        </span>
        <div className="mt-4">
          <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
            {statusMeta.label}
          </Badge>
        </div>
        <h2 className="mt-4 text-xl font-semibold text-neutral-900">
          {ELECTION_RESULTS_UNAVAILABLE_TITLE}
        </h2>
        <p className="mt-2 text-sm leading-6 text-neutral-600">
          {isCancelled
            ? 'Este proceso electoral fue cancelado, por lo que no se publicarán resultados.'
            : ELECTION_RESULTS_UNAVAILABLE_MESSAGE}
        </p>
      </div>
    </Card>
  )
}

export type { ElectionResultsUnavailableProps }
