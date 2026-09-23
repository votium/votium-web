import { useId } from 'react'
import { useParams } from 'react-router-dom'
import { ElectorDetailView } from '@/modules/electors'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorShowPage() {
  const { id } = useParams<{ id: string }>()
  const titleId = useId()
  usePage('Votante')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Votante
      </h1>
      {id && <ElectorDetailView key={id} electorId={id} />}
    </section>
  )
}
