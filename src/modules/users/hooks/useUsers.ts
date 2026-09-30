import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import type { UserRole } from '@/shared/types/auth.types'
import { getUsers } from '../services'
import type { User, UserFilters, UserStatusFilter } from '../types'

const FILTER_DEBOUNCE_MS = 300
const DEFAULT_LIMIT = 10

export const PAGE_SIZE_OPTIONS: number[] = [10, 25, 50, 100]

const INITIAL_FILTERS: UserFilters = {
  search: '',
  status: '',
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  const value = Number.parseInt(raw ?? '', 10)
  return Number.isFinite(value) && value >= 1 ? value : fallback
}

function parseLimit(raw: string | null): number {
  const value = Number.parseInt(raw ?? '', 10)
  return PAGE_SIZE_OPTIONS.includes(value) ? value : DEFAULT_LIMIT
}

function sameFilters(a: UserFilters, b: UserFilters): boolean {
  return a.search === b.search && a.status === b.status
}

export function useUsers(role: UserRole) {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInt(searchParams.get('page'), 1)
  const limit = parseLimit(searchParams.get('limit'))

  const [filters, setFilters] = useState<UserFilters>(INITIAL_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<UserFilters>(INITIAL_FILTERS)
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const updateSearch = useCallback((search: string) => {
    setFilters((current) => ({ ...current, search }))
  }, [])

  const updateStatus = useCallback((status: string) => {
    setFilters((current) => ({
      ...current,
      status: status as UserStatusFilter | '',
    }))
  }, [])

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
  }, [])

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
        const result = await getUsers(debouncedFilters, page, limit, role)
        if (!active) return
        setUsers(result.users)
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
  }, [debouncedFilters, page, limit, reloadKey, role, setPage])

  return {
    users,
    total,
    totalPages,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateSearch,
    updateStatus,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  }
}
