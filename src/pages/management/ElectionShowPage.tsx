import { useId } from 'react'
import { useParams } from 'react-router-dom'
import { ElectionDetailView } from '@/modules/elections'
import { usePage } from '@/shared/hooks/usePage'

export function ElectionShowPage() {
  const { id } = useParams<{ id: string }>()
  const titleId = useId()
  usePage('Elección')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Elección
      </h1>
      {id && <ElectionDetailView key={id} electionId={id} />}
    </section>
  )
}
