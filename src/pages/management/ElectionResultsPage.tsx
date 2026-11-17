import { useId } from 'react'
import { useParams } from 'react-router-dom'
import { ElectionResultsView } from '@/modules/elections'
import { Alert } from '@/shared/components/ui'
import { usePage } from '@/shared/hooks/usePage'

export function ElectionResultsPage() {
  const { id } = useParams<{ id: string }>()
  const titleId = useId()
  usePage('Resultados electorales')

  return (
    <section aria-labelledby={titleId} className="space-y-6">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Resultados electorales
      </h1>
      {id ? (
        <ElectionResultsView key={id} electionId={id} />
      ) : (
        <Alert variant="error" title="No se pudieron cargar los resultados">
          No se pudo identificar la elección.
        </Alert>
      )}
    </section>
  )
}
