import { Badge } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import {
  formatResultCount,
  formatResultPercentage,
  getCandidacyInitials,
  getUniqueTopCandidacy,
  sortCandidaciesByVotes,
} from '../lib/election-results'
import type { ElectionCandidacyResult } from '../types'

interface ElectionResultsTableProps {
  candidacies: ElectionCandidacyResult[]
  caption?: string
  className?: string
}

/**
 * Representación tabular completa de los resultados. Es la alternativa
 * accesible de la gráfica y comparte su mismo orden por votos.
 */
export function ElectionResultsTable({
  candidacies,
  caption = 'Resultados por candidatura',
  className,
}: ElectionResultsTableProps) {
  const sortedCandidacies = sortCandidaciesByVotes(candidacies)
  const topCandidacy = getUniqueTopCandidacy(sortedCandidacies)

  return (
    <div className={cn('min-w-0 overflow-x-auto', className)}>
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-neutral-50">
            <th
              scope="col"
              className="px-5 py-3 text-left text-xs font-semibold tracking-wide text-neutral-600 uppercase sm:px-6"
            >
              Candidatura
            </th>
            <th
              scope="col"
              className="px-5 py-3 text-right text-xs font-semibold tracking-wide text-neutral-600 uppercase sm:px-6"
            >
              Votos
            </th>
            <th
              scope="col"
              className="px-5 py-3 text-right text-xs font-semibold tracking-wide text-neutral-600 uppercase sm:px-6"
            >
              Porcentaje
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 bg-white">
          {sortedCandidacies.map((candidacy, index) => {
            const isTop = topCandidacy?.candidateId === candidacy.candidateId

            return (
              <tr key={`${candidacy.candidateId}-${index}`}>
                <th
                  scope="row"
                  className="px-5 py-4 text-left font-normal sm:px-6"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="bg-primary-50 text-primary-700 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                    >
                      {getCandidacyInitials(candidacy.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium break-words text-neutral-900">
                        {candidacy.name}
                      </span>
                      {isTop && (
                        <Badge
                          variant="primary"
                          size="sm"
                          className="mt-1 font-medium"
                        >
                          Mayor votación
                        </Badge>
                      )}
                    </span>
                  </span>
                </th>
                <td className="px-5 py-4 text-right font-medium text-neutral-700 tabular-nums sm:px-6">
                  {formatResultCount(candidacy.votes)}
                </td>
                <td className="px-5 py-4 text-right font-medium text-neutral-700 tabular-nums sm:px-6">
                  {formatResultPercentage(candidacy.percentage)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export type { ElectionResultsTableProps }
