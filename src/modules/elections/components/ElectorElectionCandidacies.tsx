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

function candidaciesLabel(count: number): string {
  return `${count} ${count === 1 ? 'candidatura' : 'candidaturas'}`
}

export function ElectorElectionCandidacies({
  candidacies,
}: ElectorElectionCandidaciesProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
          Candidaturas
        </h2>
        {candidacies.length > 0 && (
          <p className="text-xs font-medium text-neutral-500">
            {candidaciesLabel(candidacies.length)}
          </p>
        )}
      </div>

      <p className="text-sm leading-6 text-neutral-600">
        Conoce a los candidatos que participan en este proceso electoral.
      </p>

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
                className="hover:border-primary-500/20 flex h-full items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4 transition-colors"
              >
                {candidacy.imageUrl ? (
                  <img
                    src={candidacy.imageUrl}
                    alt={`Fotografía de ${name}`}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-14 shrink-0 rounded-full object-cover ring-1 ring-neutral-200"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200"
                  >
                    <User className="h-6 w-6" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold break-words text-neutral-900">
                    {name}
                  </span>
                  <span className="mt-1.5 block">
                    <Badge variant="neutral" size="sm">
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
