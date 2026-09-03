import { cn } from '@/shared/utils/cn'
import { X } from 'lucide-react'
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

type AlertVariant = 'info' | 'success' | 'warning' | 'error'

interface AlertProps {
  variant?: AlertVariant
  title?: ReactNode
  icon?: ReactNode
  onDismiss?: () => void
  role?: 'alert' | 'status' | 'none'
  className?: string
  children: ReactNode
}

const variantIcon: Record<AlertVariant, ReactNode> = {
  info: <Info />,
  success: <CheckCircle2 />,
  warning: <TriangleAlert />,
  error: <AlertCircle />,
}

const variantClasses: Record<AlertVariant, string> = {
  info: 'border-info-700/20 bg-info-50 text-info-700',
  success: 'border-success-700/20 bg-success-50 text-success-700',
  warning: 'border-warning-700/20 bg-warning-50 text-warning-700',
  error: 'border-error-700/20 bg-error-50 text-error-700',
}

export function Alert({
  variant = 'info',
  title,
  icon,
  onDismiss,
  role = 'alert',
  className,
  children,
}: AlertProps) {
  const roleAttr = role === 'none' ? undefined : role

  return (
    <div
      role={roleAttr}
      className={cn(
        'flex items-start gap-3 rounded-md border p-4',
        variantClasses[variant],
        className,
      )}
    >
      <span aria-hidden="true" className="h-5 w-5 shrink-0">
        {icon ?? variantIcon[variant]}
      </span>
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold text-neutral-900">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="focus-visible:ring-ring rounded p-1 transition-colors hover:bg-neutral-900/10 focus-visible:ring-2 focus-visible:outline-none"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export type { AlertVariant, AlertProps }
