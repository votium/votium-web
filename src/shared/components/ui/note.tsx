import { cn } from '@/shared/utils/cn'
import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

type NoteVariant = 'info' | 'success' | 'warning' | 'error'

interface NoteProps {
  variant?: NoteVariant
  title?: ReactNode
  icon?: ReactNode
  className?: string
  children: ReactNode
}

const variantClasses: Record<NoteVariant, string> = {
  info: 'text-info-700',
  success: 'text-success-700',
  warning: 'text-warning-700',
  error: 'text-error-700',
}

const iconClasses: Record<NoteVariant, string> = {
  info: 'text-info-500',
  success: 'text-success-500',
  warning: 'text-warning-500',
  error: 'text-error-500',
}

export function Note({
  variant = 'info',
  title,
  icon,
  className,
  children,
}: NoteProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-md bg-neutral-50 p-3 text-sm',
        variantClasses[variant],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-5 w-4 shrink-0 items-center [&_svg]:h-4 [&_svg]:w-4',
          iconClasses[variant],
        )}
      >
        {icon ?? <Info />}
      </span>
      <div className="min-w-0">
        {title && <p className="font-semibold text-neutral-900">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
    </div>
  )
}

export type { NoteVariant, NoteProps }
