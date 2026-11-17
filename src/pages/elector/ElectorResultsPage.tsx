import { useParams } from 'react-router-dom'
import { ElectorElectionResultsView } from '@/modules/elections'
import { Alert } from '@/shared/components/ui'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorResultsPage() {
  const { id } = useParams<{ id: string }>()
  usePage('Resultados electorales')

  if (!id) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-neutral-900">
          Resultados electorales
        </h1>
        <Alert variant="error" title="No se pudieron cargar los resultados">
          No se pudo identificar la elección.
        </Alert>
      </section>
    )
  }

  return <ElectorElectionResultsView key={id} electionId={id} />
}
