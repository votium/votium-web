import type { ReactNode } from 'react'
import { useId } from 'react'
import { cn } from '@/shared/utils/cn'

type ProgressVariant = 'primary' | 'success' | 'warning' | 'accent'

type ProgressSize = 'sm' | 'md'

interface ProgressProps {
  value: number
  label: ReactNode
  variant?: ProgressVariant
  size?: ProgressSize
  showValue?: boolean
  className?: string
}

const barClasses: Record<ProgressVariant, string> = {
  primary: 'bg-primary-500',
  success: 'bg-success-600',
  warning: 'bg-warning-600',
  accent: 'bg-accent-500',
}

const trackClasses: Record<ProgressSize, string> = {
  sm: 'h-1',
  md: 'h-2',
}

function clamp(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
}

function Progress({
  value,
  label,
  variant = 'primary',
  size = 'md',
  showValue = true,
  className,
}: ProgressProps) {
  const labelId = useId()
  const clamped = clamp(value)

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center justify-between gap-2">
        <span id={labelId} className="text-sm text-neutral-700">
          {label}
        </span>
        {showValue && (
          <span className="text-sm font-medium text-neutral-900 tabular-nums">
            {Math.round(clamped)} %
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby={labelId}
        className={cn(
          'mt-1.5 w-full overflow-hidden rounded-full bg-neutral-200',
          trackClasses[size],
        )}
      >
        <div
          className={cn('h-full rounded-full', barClasses[variant])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

export { Progress }
export type { ProgressProps, ProgressVariant, ProgressSize }
