import { useId } from 'react'
import { cn } from '@/shared/utils/cn'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export type DashboardSectionTone = 'default' | 'muted' | 'primary'

const headerTones: Record<DashboardSectionTone, string> = {
  default: 'bg-white',
  muted: 'bg-neutral-50',
  primary: 'bg-primary-50',
}

const iconTones: Record<DashboardSectionTone, string> = {
  default: 'bg-neutral-100 text-primary-600',
  muted: 'bg-neutral-200 text-neutral-700',
  primary: 'bg-primary-500 text-white',
}

interface DashboardSectionProps {
  title: string
  description?: string
  icon: LucideIcon
  tone?: DashboardSectionTone
  /** Controles alineados a la derecha del encabezado (p. ej. pestañas). */
  aside?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Envoltura común de las secciones del panel. La separación entre secciones se
 * apoya en superficie, borde y jerarquía tipográfica, no en sombras
 * (`DESIGN_SYSTEM.md` §8).
 */
export function DashboardSection({
  title,
  description,
  icon: Icon,
  tone = 'default',
  aside,
  className,
  children,
}: DashboardSectionProps) {
  const titleId = useId()
  const headerTone = headerTones[tone]

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'overflow-hidden rounded-lg border border-neutral-200',
        className,
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-neutral-200 px-5 py-4',
          headerTone,
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              iconTones[tone],
            )}
          >
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold text-neutral-900"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-sm text-neutral-600">{description}</p>
            )}
          </div>
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
      <div className="bg-white px-5 py-5">{children}</div>
    </section>
  )
}
