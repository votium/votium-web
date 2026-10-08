import { useId } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ElectionWizard } from '@/modules/elections'
import { ROUTES } from '@/shared/config/constants'
import { usePage } from '@/shared/hooks/usePage'

export function ElectionEditPage() {
  const titleId = useId()
  usePage('Editar elección')
  const { id } = useParams<{ id: string }>()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <Link
        to={ROUTES.protected.management.elections}
        className="text-primary-500 hover:text-primary-600 focus-visible:ring-primary-500 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a la lista de elecciones
      </Link>
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Editar elección
      </h1>
      {id ? (
        <ElectionWizard key={id} electionId={id} />
      ) : (
        <p className="text-sm text-neutral-600">
          No se encontró la elección a editar.
        </p>
      )}
    </section>
  )
}
