import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'

type BadgeVariant =
  'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'error' | 'info'

interface BadgeProps {
  variant?: BadgeVariant
  size?: 'sm' | 'md'
  icon?: ReactNode
  dot?: boolean
  className?: string
  children: ReactNode
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-neutral-100 text-neutral-700',
  primary: 'bg-primary-50 text-primary-700',
  accent: 'bg-accent-50 text-accent-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  error: 'bg-error-50 text-error-700',
  info: 'bg-info-50 text-info-700',
}

const dotClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-neutral-500',
  primary: 'bg-primary-500',
  accent: 'bg-accent-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
  info: 'bg-info-500',
}

const sizeClasses: Record<NonNullable<BadgeProps['size']>, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
}

export function Badge({
  variant = 'neutral',
  size = 'md',
  icon,
  dot = false,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('h-1.5 w-1.5 rounded-full', dotClasses[variant])}
        />
      )}
      {icon && (
        <span aria-hidden="true" className="h-auto w-auto">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}

export type { BadgeVariant, BadgeProps }
