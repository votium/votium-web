import { ArrowLeft, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'

const navLinkClasses =
  'focus-visible:ring-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto'

const backLinkClasses = `${navLinkClasses} border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100`
const guideLinkClasses = `${navLinkClasses} border-primary-500/20 bg-white text-primary-600 hover:border-primary-500/30 hover:bg-primary-50`

export function ElectorElectionTopNav() {
  return (
    <nav
      aria-label="Navegación de la elección"
      className="flex flex-wrap items-center justify-between gap-2"
    >
      <Link to={ROUTES.protected.elector.history} className={backLinkClasses}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a elecciones
      </Link>
      <Link to={ROUTES.protected.elector.guide} className={guideLinkClasses}>
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        Guía de usuario
      </Link>
    </nav>
  )
}
