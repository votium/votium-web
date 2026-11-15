import { useId } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ChevronRight, CircleHelp, ExternalLink } from 'lucide-react'
import { ROUTES } from '@/shared/config/constants'
import { envConfig } from '@/shared/config/env.config'
import { cn } from '@/shared/utils/cn'

const rowBaseClasses = 'flex items-center gap-4 px-4 py-4 sm:px-5'

const rowLinkClasses = cn(
  rowBaseClasses,
  'focus-visible:ring-ring transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none',
)

const iconWrapperClasses =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600'

export function ElectorInformationOfInterest() {
  const titleId = useId()
  const regulationUrl = envConfig.electorRegulationUrl?.trim() ?? ''

  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <h2 id={titleId} className="text-base font-semibold text-neutral-900">
        Información de interés
      </h2>

      <div className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {regulationUrl ? (
          <a
            href={regulationUrl}
            target="_blank"
            rel="noreferrer noopener"
            className={rowLinkClasses}
          >
            <span aria-hidden="true" className={iconWrapperClasses}>
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900">
                Reglamento electoral
                <ExternalLink
                  className="h-3.5 w-3.5 text-neutral-400"
                  aria-hidden="true"
                />
                <span className="sr-only">(se abre en una nueva pestaña)</span>
              </span>
              <span className="mt-0.5 block text-sm text-neutral-600">
                Consulta las normas de votación
              </span>
            </span>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-neutral-400"
              aria-hidden="true"
            />
          </a>
        ) : (
          <div className={rowBaseClasses} aria-disabled="true">
            <span aria-hidden="true" className={iconWrapperClasses}>
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-neutral-900">
                Reglamento electoral
              </span>
              <span className="mt-0.5 block text-sm text-neutral-500">
                Enlace no disponible
              </span>
            </span>
          </div>
        )}

        <Link to={ROUTES.protected.elector.guide} className={rowLinkClasses}>
          <span aria-hidden="true" className={iconWrapperClasses}>
            <CircleHelp className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-neutral-900">
              Centro de ayuda
            </span>
            <span className="mt-0.5 block text-sm text-neutral-600">
              Guía paso a paso para votar
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-neutral-400"
            aria-hidden="true"
          />
        </Link>
      </div>
    </section>
  )
}
