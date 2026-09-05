import { cn } from '@/shared/utils/cn'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-neutral-200 bg-white px-6 py-12 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-400"
      >
        <span className="h-6 w-6">{icon ?? <Inbox />}</span>
      </span>
      <div className="space-y-1">
        <p className="text-base font-semibold text-neutral-900">{title}</p>
        {description && (
          <div className="mx-auto max-w-md text-sm leading-relaxed text-neutral-600">
            {description}
          </div>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}

export type { EmptyStateProps }
