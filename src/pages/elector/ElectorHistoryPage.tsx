import { useId } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { ElectorHistoryView } from '@/modules/elections'
import { Alert } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorHistoryPage() {
  const { user } = useAuth()
  const titleId = useId()
  usePage('Historial de votaciones')

  return (
    <section aria-labelledby={titleId} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
            Historial de votaciones
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Consulta las elecciones en las que has participado.
          </p>
        </div>
        <Link
          to={ROUTES.protected.elector.guide}
          className="focus-visible:ring-ring inline-flex h-9 items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Ver guía de usuario
        </Link>
      </div>

      {user ? (
        <ElectorHistoryView key={user.id} electorId={user.id} />
      ) : (
        <Alert variant="error" title="No se pudo cargar tu historial">
          No se pudo identificar al votante autenticado. Vuelve a iniciar sesión
          e inténtalo de nuevo.
        </Alert>
      )}
    </section>
  )
}
