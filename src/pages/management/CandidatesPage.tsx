import { useId } from 'react'
import { CandidatesTable } from '@/modules/candidates'
import { usePage } from '@/shared/hooks/usePage'

export function CandidatesPage() {
  const titleId = useId()
  usePage('Candidatos')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Candidatos
      </h1>
      <CandidatesTable />
    </section>
  )
}
