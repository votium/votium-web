import { cn } from '@/shared/utils/cn'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getPaginationItems } from '@/shared/utils/pagination'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  siblingCount?: number
  boundaryCount?: number
  disabled?: boolean
  labels?: {
    prev?: string
    next?: string
    first?: string
    last?: string
    of?: string
  }
  className?: string
}

const itemBaseClasses =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50'

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  siblingCount = 1,
  boundaryCount = 1,
  disabled = false,
  labels,
  className,
}: PaginationProps) {
  const items = getPaginationItems({
    currentPage,
    totalPages,
    siblingCount,
    boundaryCount,
  })

  const canPrev = currentPage > 1 && !disabled
  const canNext = currentPage < totalPages && !disabled

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex flex-wrap items-center gap-1', className)}
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={!canPrev}
        aria-label={labels?.prev ?? 'Previous page'}
        className={cn(itemBaseClasses, 'text-neutral-600 hover:bg-neutral-100')}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => {
          if (item === 'ellipsis-left' || item === 'ellipsis-right') {
            return (
              <span
                key={`${item}-${index}`}
                aria-hidden="true"
                className="inline-flex h-11 min-w-8 items-center justify-center px-1 text-sm text-neutral-400"
              >
                …
              </span>
            )
          }

          const isCurrent = item === currentPage
          return (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              disabled={disabled || isCurrent}
              aria-label={`Go to page ${item}`}
              aria-current={isCurrent ? 'page' : undefined}
              className={cn(
                itemBaseClasses,
                isCurrent
                  ? 'bg-primary-600 font-semibold text-white'
                  : 'text-neutral-700 hover:bg-neutral-100',
              )}
            >
              {item}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={!canNext}
        aria-label={labels?.next ?? 'Next page'}
        className={cn(itemBaseClasses, 'text-neutral-600 hover:bg-neutral-100')}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>

      <span
        role="status"
        aria-live="polite"
        className="ml-2 text-sm text-neutral-600"
      >
        {labels?.of ?? 'Page'} {currentPage} {labels?.of ?? 'of'} {totalPages}
      </span>
    </nav>
  )
}

export type { PaginationProps }
