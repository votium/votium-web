import { useId } from 'react'
import { useParams } from 'react-router-dom'
import { CandidateDetailView } from '@/modules/candidates'
import { usePage } from '@/shared/hooks/usePage'

export function CandidateShowPage() {
  const { id } = useParams<{ id: string }>()
  const titleId = useId()
  usePage('Candidato')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Candidato
      </h1>
      {id && <CandidateDetailView key={id} candidateId={id} />}
    </section>
  )
}
