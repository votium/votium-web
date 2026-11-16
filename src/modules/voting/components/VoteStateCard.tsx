import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

type VoteStateVariant = 'neutral' | 'info' | 'success' | 'warning' | 'error'

interface VoteStateCardProps {
  title: string
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  variant?: VoteStateVariant
  headingLevel?: 'h1' | 'h2'
  focusOnMount?: boolean
}

const variantClasses: Record<VoteStateVariant, string> = {
  neutral: 'bg-neutral-100 text-neutral-500',
  info: 'bg-info-50 text-info-700',
  success: 'bg-success-50 text-success-600',
  warning: 'bg-warning-50 text-warning-700',
  error: 'bg-error-50 text-error-600',
}

export function VoteStateCard({
  title,
  description,
  icon,
  action,
  variant = 'neutral',
  headingLevel = 'h1',
  focusOnMount = false,
}: VoteStateCardProps) {
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const Heading = headingLevel

  useEffect(() => {
    if (focusOnMount) titleRef.current?.focus({ preventScroll: true })
  }, [focusOnMount])

  return (
    <section
      role={variant === 'error' ? 'alert' : 'status'}
      aria-labelledby={titleId}
      className="mx-auto max-w-[42rem] rounded-2xl border border-neutral-200 bg-white px-6 py-10 text-center sm:px-10"
    >
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            'mx-auto flex h-14 w-14 items-center justify-center rounded-full [&_svg]:h-7 [&_svg]:w-7',
            variantClasses[variant],
          )}
        >
          {icon}
        </span>
      )}

      <Heading
        id={titleId}
        ref={titleRef}
        tabIndex={focusOnMount ? -1 : undefined}
        className={cn(
          'text-xl font-semibold text-neutral-900 focus:outline-none sm:text-2xl',
          icon ? 'mt-5' : '',
        )}
      >
        {title}
      </Heading>

      {description && (
        <div className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-600">
          {description}
        </div>
      )}

      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </section>
  )
}

export type { VoteStateCardProps, VoteStateVariant }
