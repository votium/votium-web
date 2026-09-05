import { cn } from '@/shared/utils/cn'
import { useReducedMotion } from '@/shared/hooks/useReducedMotion'

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Accessible label shown to screen readers. Omit when the spinner is
   * decorative — for example inside a button that already announces
   * its busy state. */
  label?: string
}

const sizeClasses: Record<NonNullable<SpinnerProps['size']>, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-5 w-5 border-2',
  lg: 'h-6 w-6 border-[3px]',
}

export function Spinner({ size = 'md', className, label }: SpinnerProps) {
  const reducedMotion = useReducedMotion()

  if (label) {
    return (
      <span
        role="status"
        className={cn('inline-flex items-center gap-2', className)}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block shrink-0 animate-spin rounded-full border-current border-t-transparent opacity-80',
            sizeClasses[size],
          )}
          style={reducedMotion ? { animation: 'none' } : undefined}
        />
        <span className="sr-only">{label}</span>
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block shrink-0 animate-spin rounded-full border-current border-t-transparent opacity-80',
        sizeClasses[size],
        className,
      )}
      style={reducedMotion ? { animation: 'none' } : undefined}
    />
  )
}
