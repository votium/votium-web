import { cn } from '@/shared/utils/cn'

interface SkeletonProps {
  className?: string
  variant?: 'text' | 'rect' | 'circle'
  width?: string | number
  height?: string | number
}

const variantClasses: Record<NonNullable<SkeletonProps['variant']>, string> = {
  text: 'rounded-sm',
  rect: 'rounded-md',
  circle: 'rounded-full',
}

function Skeleton({
  className,
  variant = 'rect',
  width,
  height,
}: SkeletonProps) {
  const style: React.CSSProperties = {}
  if (width !== undefined) {
    style.width = typeof width === 'number' ? `${width}px` : width
  }
  if (height !== undefined) {
    style.height = typeof height === 'number' ? `${height}px` : height
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'block animate-pulse bg-neutral-200',
        variantClasses[variant],
        className,
      )}
      style={style}
    />
  )
}

interface SkeletonTextProps {
  lines?: number
  className?: string
}

function SkeletonText({ lines = 1, className }: SkeletonTextProps) {
  return (
    <span aria-hidden="true" className={cn('block space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          height={14}
          className={i === lines - 1 && lines > 1 ? 'w-3/4' : 'w-full'}
        />
      ))}
    </span>
  )
}

export { Skeleton, SkeletonText }
export type { SkeletonProps, SkeletonTextProps }
