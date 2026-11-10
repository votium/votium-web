import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Elector } from '@/modules/electors'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectoralRollElectors } from '../services'
import type { ElectoralRollElectorFilters } from '../types'
import { PAGE_SIZE_OPTIONS } from './useElections'

const FILTER_DEBOUNCE_MS = 300
const DEFAULT_LIMIT = 10

const INITIAL_FILTERS: ElectoralRollElectorFilters = {
  studentCode: '',
  programCode: '',
  identification: '',
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  const value = Number.parseInt(raw ?? '', 10)
  return Number.isFinite(value) && value >= 1 ? value : fallback
}

function parseLimit(raw: string | null): number {
  const value = Number.parseInt(raw ?? '', 10)
  return PAGE_SIZE_OPTIONS.includes(value) ? value : DEFAULT_LIMIT
}

function sameFilters(
  a: ElectoralRollElectorFilters,
  b: ElectoralRollElectorFilters,
): boolean {
  return (
    a.studentCode === b.studentCode &&
    a.programCode === b.programCode &&
    a.identification === b.identification
  )
}

export function useElectoralRollElectors(electionId: string) {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInt(searchParams.get('page'), 1)
  const limit = parseLimit(searchParams.get('limit'))

  const [filters, setFilters] =
    useState<ElectoralRollElectorFilters>(INITIAL_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<ElectoralRollElectorFilters>(INITIAL_FILTERS)
  const [electors, setElectors] = useState<Elector[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const updateFilter = useCallback(
    (field: keyof ElectoralRollElectorFilters, value: string) => {
      setFilters((current) => ({ ...current, [field]: value }))
    },
    [],
  )

  const updateStudentCode = useCallback(
    (value: string) => updateFilter('studentCode', value),
    [updateFilter],
  )

  const updateProgramCode = useCallback(
    (value: string) => updateFilter('programCode', value),
    [updateFilter],
  )

  const updateIdentification = useCallback(
    (value: string) => updateFilter('identification', value),
    [updateFilter],
  )

  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('page', String(nextPage))
        return next
      })
    },
    [setSearchParams],
  )

  const setPageSize = useCallback(
    (nextLimit: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('limit', String(nextLimit))
        next.set('page', '1')
        return next
      })
    },
    [setSearchParams],
  )

  const resetPage = useCallback(() => {
    const currentPage = searchParams.get('page')
    if (currentPage === '1' || currentPage === null) {
      return
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('page', '1')
      return next
    })
  }, [searchParams, setSearchParams])

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  const clearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS)
    resetPage()
  }, [resetPage])

  const hasActiveFilters = !sameFilters(debouncedFilters, INITIAL_FILTERS)

  const debouncedFiltersRef = useRef(debouncedFilters)
  useEffect(() => {
    debouncedFiltersRef.current = debouncedFilters
  }, [debouncedFilters])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (sameFilters(debouncedFiltersRef.current, filters)) return
      debouncedFiltersRef.current = filters
      setDebouncedFilters(filters)
      resetPage()
    }, FILTER_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [filters, resetPage])

  useEffect(() => {
    let active = true
    const run = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await getElectoralRollElectors(
          electionId,
          page,
          limit,
          debouncedFilters,
        )
        if (!active) return
        setElectors(result.electors)
        setTotal(result.total)
        setTotalPages(result.totalPages)
        if (page > result.totalPages && result.totalPages >= 1) {
          setPage(result.totalPages)
        }
      } catch (caught: unknown) {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) setError(apiError)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [electionId, debouncedFilters, page, limit, reloadKey, setPage])

  return {
    electors,
    total,
    totalPages,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateStudentCode,
    updateProgramCode,
    updateIdentification,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  }
}
