import { useId } from 'react'
import { useParams } from 'react-router-dom'
import { ElectorElectionDetailView } from '@/modules/elections'
import { Alert } from '@/shared/components/ui'
import { useAuth } from '@/shared/hooks/useAuth'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorElectionPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const titleId = useId()
  usePage('Elección')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Elección
      </h1>
      {id && user ? (
        <ElectorElectionDetailView
          key={`${id}-${user.id}`}
          electionId={id}
          electorId={user.id}
        />
      ) : (
        <Alert variant="error" title="No se pudo cargar la elección">
          No se pudo identificar la elección o al votante autenticado.
        </Alert>
      )}
    </section>
  )
}
