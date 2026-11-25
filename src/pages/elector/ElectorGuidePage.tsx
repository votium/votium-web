import { useId } from 'react'
import { ListOrdered } from 'lucide-react'
import {
  GUIDE_CONCEPTS,
  getGuideSteps,
  VotingGuideConcepts,
  VotingGuideSteps,
} from '@/modules/voting-guide'
import { envConfig } from '@/shared/config/env.config'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorGuidePage() {
  const titleId = useId()
  const stepsHeadingId = useId()
  const conceptsHeadingId = useId()
  usePage('Guía de usuario')

  return (
    <section aria-labelledby={titleId} className="space-y-8">
      <div className="space-y-2">
        <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
          Guía de usuario para votar
        </h1>
        <p className="text-neutral-600">
          Sigue estos pasos para emitir tu voto de forma correcta y segura.
          Expande cada paso para ver el detalle; puedes avanzar con los botones
          «Anterior» y «Siguiente».
        </p>
      </div>

      <section
        aria-labelledby={stepsHeadingId}
        className="border-primary-200 bg-primary-50 space-y-4 rounded-xl border p-4 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="bg-primary-500 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
          >
            <ListOrdered className="h-5 w-5" />
          </span>
          <h2
            id={stepsHeadingId}
            className="text-primary-900 text-xl font-semibold"
          >
            Pasos para votar
          </h2>
        </div>
        <VotingGuideSteps steps={getGuideSteps(envConfig.electorDirectLogin)} />
      </section>

      <section aria-labelledby={conceptsHeadingId} className="space-y-4">
        <h2
          id={conceptsHeadingId}
          className="text-lg font-semibold text-neutral-900"
        >
          Conceptos relevantes
        </h2>
        <p className="text-neutral-600">
          Estos son los estados que puede tener una elección y lo que significan
          para ti.
        </p>
        <VotingGuideConcepts concepts={GUIDE_CONCEPTS} />
      </section>
    </section>
  )
}
