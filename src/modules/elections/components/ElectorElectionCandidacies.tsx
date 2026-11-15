import { useId } from 'react'
import { User } from 'lucide-react'
import { Badge, EmptyState } from '@/shared/components/ui'
import type { ElectionDetailCandidacy } from '../types'

interface ElectorElectionCandidaciesProps {
  candidacies: ElectionDetailCandidacy[]
}

function fullName(candidacy: ElectionDetailCandidacy): string {
  return `${candidacy.candidate.firstName} ${candidacy.candidate.lastName}`.trim()
}

export function ElectorElectionCandidacies({
  candidacies,
}: ElectorElectionCandidaciesProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Candidaturas
      </h2>

      {candidacies.length === 0 ? (
        <EmptyState
          title="Esta elección no tiene candidaturas registradas"
          description="Cuando se registren candidaturas, aparecerán en esta sección."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {candidacies.map((candidacy) => {
            const name = fullName(candidacy)
            return (
              <li
                key={candidacy.id}
                className="flex h-full items-center gap-4 rounded-lg border border-neutral-200 bg-white p-4"
              >
                {candidacy.imageUrl ? (
                  <img
                    src={candidacy.imageUrl}
                    alt={`Fotografía de ${name}`}
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-400"
                  >
                    <User className="h-6 w-6" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-neutral-900">
                    {name}
                  </span>
                  <span className="mt-1 block">
                    <Badge variant="primary" size="sm">
                      Posición {candidacy.positionNumber}
                    </Badge>
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export type { ElectorElectionCandidaciesProps }
