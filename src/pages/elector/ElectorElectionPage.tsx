import { Link, useParams } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { PagePlaceholder } from '@/shared/components/PagePlaceholder'
import { ROUTES } from '@/shared/config/constants'

export function ElectorElectionPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <PagePlaceholder
      title="Election detail"
      description={`Elector view of election ${id}.`}
    >
      {/* TODO(Tareas 17-22): conservar este acceso a la guía al construir la vista real. */}
      <Link
        to={ROUTES.protected.elector.guide}
        className="focus-visible:ring-primary-500 inline-flex h-11 items-center gap-2 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        Ver guía de usuario
      </Link>
    </PagePlaceholder>
  )
}
