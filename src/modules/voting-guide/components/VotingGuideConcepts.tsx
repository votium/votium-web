import type { GuideConcept, GuideStepState } from '../types'
import { Badge } from '@/shared/components/ui/badge'
import { Note } from '@/shared/components/ui/note'
import { GuideText } from './GuideText'

export interface VotingGuideConceptsProps {
  concepts: GuideConcept[]
}

const stateBadgeVariant: Record<
  GuideStepState,
  'warning' | 'success' | 'primary'
> = {
  draft: 'warning',
  active: 'success',
  published: 'primary',
}

export function VotingGuideConcepts({ concepts }: VotingGuideConceptsProps) {
  if (concepts.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      <ul className="grid gap-3 sm:grid-cols-3">
        {concepts.map((concept) => (
          <li
            key={concept.id}
            className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm"
          >
            <Badge variant={stateBadgeVariant[concept.state]} dot>
              {concept.title}
            </Badge>
            <p className="mt-3 text-sm leading-relaxed text-neutral-700">
              <GuideText segments={concept.description} />
            </p>
          </li>
        ))}
      </ul>
      <Note variant="info" title="¿Cuándo consulto los resultados?">
        Cuando una elección esté <strong>finalizada</strong>, podrás consultar
        los resultados desde el menú <strong>Resultados</strong> del portal.
      </Note>
    </div>
  )
}
