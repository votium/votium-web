import { useId } from 'react'
import { useParams } from 'react-router-dom'
import { ElectionReportsView } from '@/modules/reports'
import { Alert } from '@/shared/components/ui'
import { usePage } from '@/shared/hooks/usePage'

export function ElectionReportsPage() {
  const { id } = useParams<{ id: string }>()
  const titleId = useId()
  usePage('Reportes de la elección')

  return (
    <section aria-labelledby={titleId} className="space-y-6">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Reportes de la elección
      </h1>
      {id ? (
        <ElectionReportsView key={id} electionId={id} />
      ) : (
        <Alert variant="error" title="No se pudieron cargar los reportes">
          No se pudo identificar la elección.
        </Alert>
      )}
    </section>
  )
}
