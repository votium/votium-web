export type PaginationItem = number | 'ellipsis-left' | 'ellipsis-right'

export interface GetPaginationItemsOptions {
  currentPage: number
  totalPages: number
  siblingCount?: number
  boundaryCount?: number
}

const range = (start: number, end: number): number[] => {
  const length = end - start + 1
  return Array.from({ length }, (_, i) => start + i)
}

export function getPaginationItems({
  currentPage,
  totalPages,
  siblingCount = 1,
  boundaryCount = 1,
}: GetPaginationItemsOptions): PaginationItem[] {
  if (totalPages <= 0) return []

  const totalPageNumbers = boundaryCount * 2 + siblingCount * 2 + 3

  if (totalPages <= totalPageNumbers) {
    return range(1, totalPages)
  }

  const leftSiblingIndex = Math.max(currentPage - siblingCount, 1)
  const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages)

  const shouldShowLeftDots = leftSiblingIndex > boundaryCount + 2
  const shouldShowRightDots =
    rightSiblingIndex < totalPages - (boundaryCount - 1)

  if (!shouldShowLeftDots && shouldShowRightDots) {
    const leftItemCount = 3 + 2 * siblingCount
    const leftRange = range(1, leftItemCount)
    return [
      ...leftRange,
      'ellipsis-right',
      ...range(totalPages - boundaryCount + 1, totalPages),
    ]
  }

  if (shouldShowLeftDots && !shouldShowRightDots) {
    const rightItemCount = 3 + 2 * siblingCount
    const rightRange = range(totalPages - rightItemCount + 1, totalPages)
    return [...range(1, boundaryCount), 'ellipsis-left', ...rightRange]
  }

  return [
    ...range(1, boundaryCount),
    'ellipsis-left',
    ...range(leftSiblingIndex, rightSiblingIndex),
    'ellipsis-right',
    ...range(totalPages - boundaryCount + 1, totalPages),
  ]
}
