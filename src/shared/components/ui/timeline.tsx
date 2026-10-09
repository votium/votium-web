import type { ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

interface TimelineProps {
  children: ReactNode
  /** Etiqueta accesible de la lista (p. ej. "Historial de estados"). */
  ariaLabel?: string
  className?: string
}

/**
 * Línea de tiempo vertical (`<ol>` semántico). Cada `TimelineItem` dibuja su
 * propio tramo de conector hasta el siguiente marcador; los marcadores son
 * decorativos (`aria-hidden`) y el significado se transmite con el contenido.
 */
export function Timeline({ children, ariaLabel, className }: TimelineProps) {
  return (
    <ol
      aria-label={ariaLabel}
      className={cn('relative space-y-6 pl-6', className)}
    >
      {children}
    </ol>
  )
}

interface TimelineItemProps {
  title: ReactNode
  timestamp?: ReactNode
  description?: ReactNode
  /** Resalta el ítem como vigente: marcador relleno + etiqueta textual. */
  current?: boolean
  /** Último ítem: no dibuja conector (evita un tramo suelto al final). */
  last?: boolean
  className?: string
}

export function TimelineItem({
  title,
  timestamp,
  description,
  current = false,
  last = false,
  className,
}: TimelineItemProps) {
  return (
    <li className={cn('relative', className)}>
      {!last && (
        <span
          aria-hidden="true"
          className="absolute top-3 -left-[18px] h-[calc(100%+1.5rem)] w-px bg-neutral-200"
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1.5 -left-6 h-3 w-3 rounded-full',
          current ? 'bg-primary-500 ring-primary-50 ring-4' : 'bg-neutral-300',
        )}
      />
      <div className="flex flex-wrap items-center gap-2">
        {title}
        {current && (
          <span className="text-primary-700 text-xs font-medium">
            Estado actual
          </span>
        )}
      </div>
      {timestamp && (
        <p className="mt-1 text-sm text-neutral-600">{timestamp}</p>
      )}
      {description && (
        <p className="mt-1 text-sm text-neutral-600">{description}</p>
      )}
    </li>
  )
}

export type { TimelineProps, TimelineItemProps }
