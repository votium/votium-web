import { useId } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, User } from 'lucide-react'
import { Badge, EmptyState } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { routeTo } from '@/shared/utils/routes'
import type { ElectionDetailCandidacy } from '../types'

interface ElectionCandidaciesProps {
  candidacies: ElectionDetailCandidacy[]
}

function fullName(candidacy: ElectionDetailCandidacy): string {
  return `${candidacy.candidate.firstName} ${candidacy.candidate.lastName}`
}

export function ElectionCandidacies({ candidacies }: ElectionCandidaciesProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Candidaturas
      </h2>

      {candidacies.length === 0 ? (
        <EmptyState
          title="La elección no tiene candidaturas registradas"
          description="Las candidaturas se agregan desde el asistente de creación de la elección."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {candidacies.map((candidacy) => (
            <li key={candidacy.id}>
              <Link
                to={routeTo(ROUTES.protected.management.candidateShow, {
                  id: candidacy.candidate.id,
                })}
                className="focus-visible:ring-primary-500 flex h-full min-h-11 items-center gap-4 rounded-lg border border-neutral-200 bg-white p-4 transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:outline-none"
              >
                {candidacy.imageUrl ? (
                  <img
                    src={candidacy.imageUrl}
                    alt=""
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
                    {fullName(candidacy)}
                  </span>
                  <span className="mt-1 block">
                    <Badge variant="primary" size="sm">
                      Posición {candidacy.positionNumber}
                    </Badge>
                  </span>
                </span>
                <ArrowUpRight
                  className="text-primary-600 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export type { ElectionCandidaciesProps }
