import { useId } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ElectionElectoralRollTable } from '@/modules/elections'
import { ROUTES } from '@/shared/config/constants'
import { usePage } from '@/shared/hooks/usePage'
import { routeTo } from '@/shared/utils/routes'

export function ElectionElectoralRollPage() {
  const { id } = useParams<{ id: string }>()
  const titleId = useId()
  usePage('Padrón de votantes')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      {id && (
        <Link
          to={routeTo(ROUTES.protected.management.electionShow, { id })}
          className="text-primary-500 hover:text-primary-600 focus-visible:ring-primary-500 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a la elección
        </Link>
      )}
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Padrón de votantes
      </h1>
      {id ? (
        <ElectionElectoralRollTable key={id} electionId={id} />
      ) : (
        <p className="text-sm text-neutral-600">
          No se encontró la elección solicitada.
        </p>
      )}
    </section>
  )
}
