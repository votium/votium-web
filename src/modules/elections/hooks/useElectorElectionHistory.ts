import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectorElectionHistory } from '../services'
import type {
  ElectorElectionHistoryFilters,
  ElectorElectionHistoryItem,
  ElectionStatusKey,
} from '../types'
import { PAGE_SIZE_OPTIONS } from './useElections'

const FILTER_DEBOUNCE_MS = 300
const DEFAULT_LIMIT = 10

const INITIAL_FILTERS: ElectorElectionHistoryFilters = {
  electionCode: '',
  status: '',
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

function sameFilters(
  a: ElectorElectionHistoryFilters,
  b: ElectorElectionHistoryFilters,
): boolean {
  return (
    a.electionCode === b.electionCode &&
    a.status === b.status &&
    a.startDate === b.startDate &&
    a.endDate === b.endDate
  )
}

/**
 * Listado paginado de elecciones en las que participó el votante autenticado.
 * Los filtros se procesan en backend y la página/límite viven en la URL.
 */
export function useElectorElectionHistory(electorId: string) {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInt(searchParams.get('page'), 1)
  const limit = parseLimit(searchParams.get('limit'))

  const [filters, setFilters] =
    useState<ElectorElectionHistoryFilters>(INITIAL_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<ElectorElectionHistoryFilters>(INITIAL_FILTERS)
  const [elections, setElections] = useState<ElectorElectionHistoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const updateFilter = useCallback(
    (field: keyof ElectorElectionHistoryFilters, value: string) => {
      setError(null)
      setFilters((current) => ({ ...current, [field]: value }))
    },
    [],
  )

  const updateElectionCode = useCallback(
    (value: string) => updateFilter('electionCode', value),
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
  const updateStatus = useCallback((value: string) => {
    setError(null)
    setFilters((current) => ({
      ...current,
      status: value as ElectionStatusKey | '',
    }))
  }, [])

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
    if (!electorId) return undefined

    let active = true
    const run = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await getElectorElectionHistory(
          electorId,
          debouncedFilters,
          page,
          limit,
        )
        if (!active) return
        setElections(result.elections)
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
  }, [electorId, debouncedFilters, page, limit, reloadKey, setPage])

  return {
    elections,
    total,
    totalPages,
    page,
    limit,
    isLoading: isLoading || isFiltering,
    error,
    reload,
    filters,
    updateElectionCode,
    updateStartDate,
    updateEndDate,
    updateStatus,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  }
}
