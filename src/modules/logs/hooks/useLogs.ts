import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getLogs } from '../services'
import type { LogEntry, LogFilters } from '../types'

const FILTER_DEBOUNCE_MS = 300
const DEFAULT_LIMIT = 10

export const PAGE_SIZE_OPTIONS: number[] = [10, 25, 50, 100]

const INITIAL_FILTERS: LogFilters = {
  userId: '',
  startDate: '',
  endDate: '',
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  const value = Number.parseInt(raw ?? '', 10)
  return Number.isFinite(value) && value >= 1 ? value : fallback
}

function parseLimit(raw: string | null): number {
  const value = Number.parseInt(raw ?? '', 10)
  return PAGE_SIZE_OPTIONS.includes(value) ? value : DEFAULT_LIMIT
}

function sameFilters(a: LogFilters, b: LogFilters): boolean {
  return (
    a.userId === b.userId &&
    a.startDate === b.startDate &&
    a.endDate === b.endDate
  )
}

export function useLogs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInt(searchParams.get('page'), 1)
  const limit = parseLimit(searchParams.get('limit'))

  const [filters, setFilters] = useState<LogFilters>(INITIAL_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<LogFilters>(INITIAL_FILTERS)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const updateFilter = useCallback((field: keyof LogFilters, value: string) => {
    setError(null)
    setFilters((current) => ({ ...current, [field]: value }))
  }, [])

  const updateUserId = useCallback(
    (value: string) => updateFilter('userId', value),
    [updateFilter],
  )
  const updateStartDate = useCallback(
    (value: string) => updateFilter('startDate', value),
    [updateFilter],
  )
  const updateEndDate = useCallback(
    (value: string) => updateFilter('endDate', value),
    [updateFilter],
  )

  const setPage = useCallback(
    (nextPage: number) => {
      setError(null)
      setIsLoading(true)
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
      setError(null)
      setIsLoading(true)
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
    setError(null)
    setReloadKey((key) => key + 1)
  }, [])

  const clearFilters = useCallback(() => {
    setError(null)
    setFilters(INITIAL_FILTERS)
  }, [])

  const hasActiveFilters = !sameFilters(filters, INITIAL_FILTERS)
  const isFiltering = !sameFilters(filters, debouncedFilters)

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
        const result = await getLogs(debouncedFilters, page, limit)
        if (!active) return
        setLogs(result.logs)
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
  }, [debouncedFilters, page, limit, reloadKey, setPage])

  return {
    logs,
    total,
    totalPages,
    page,
    limit,
    isLoading: isLoading || isFiltering,
    error,
    reload,
    filters,
    updateUserId,
    updateStartDate,
    updateEndDate,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    appliedFilters: debouncedFilters,
  }
}
