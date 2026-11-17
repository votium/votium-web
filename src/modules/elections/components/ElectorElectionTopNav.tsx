import { ArrowLeft, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'

const navLinkClasses =
  'focus-visible:ring-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto'

const backLinkClasses = `${navLinkClasses} border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50`
const guideLinkClasses = `${navLinkClasses} border-primary-200 bg-white text-primary-700 hover:bg-primary-50`

interface ElectorElectionTopNavProps {
  contextLabel?: string
}

export function ElectorElectionTopNav({
  contextLabel,
}: ElectorElectionTopNavProps) {
  return (
    <nav
      aria-label="Navegación de la elección"
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3"
    >
      <Link to={ROUTES.protected.elector.history} className={backLinkClasses}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a elecciones
      </Link>

      {contextLabel && (
        <p className="order-first w-full text-center text-[11px] font-semibold tracking-[0.18em] text-neutral-600 uppercase sm:order-none sm:w-auto">
          {contextLabel}
        </p>
      )}

      <Link to={ROUTES.protected.elector.guide} className={guideLinkClasses}>
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        Guía de usuario
      </Link>
    </nav>
  )
}

export type { ElectorElectionTopNavProps }
