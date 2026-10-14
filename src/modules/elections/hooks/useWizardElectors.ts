import { useCallback, useEffect, useState } from 'react'
import { getElectors } from '@/modules/electors'
import type { Elector, ElectorStatus } from '@/modules/electors'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { PAGE_SIZE_OPTIONS } from './useElections'

const FILTER_DEBOUNCE_MS = 300
const DEFAULT_LIMIT = 10

export interface WizardElectorFilters {
  name: string
  studentCode: string
  programCode: string
  status: ElectorStatus | ''
}

/** Estado por defecto del filtro de estado: solo votantes activos. */
const INITIAL_FILTERS: WizardElectorFilters = {
  name: '',
  studentCode: '',
  programCode: '',
  status: 'ACTIVE',
}

/** Sin ningún filtro activo (lo que restablece «Limpiar filtros»). */
const EMPTY_FILTERS: WizardElectorFilters = {
  name: '',
  studentCode: '',
  programCode: '',
  status: '',
}

function sameFilters(a: WizardElectorFilters, b: WizardElectorFilters) {
  return (
    a.name === b.name &&
    a.studentCode === b.studentCode &&
    a.programCode === b.programCode &&
    a.status === b.status
  )
}

/**
 * Listado paginado de electores para la selección manual del Paso 3.
 *
 * La paginación vive en estado local: usar `useSearchParams` escribiría
 * `page`/`limit` en la ruta del wizard (mismo criterio que
 * `useWizardCandidates`). El estado inicia en `ACTIVE` y los cambios de
 * filtro reinician la página a 1.
 */
export function useWizardElectors() {
  const [filters, setFilters] = useState<WizardElectorFilters>(INITIAL_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<WizardElectorFilters>(INITIAL_FILTERS)
  const [page, setPage] = useState(1)
  const [limit, setLimitState] = useState(DEFAULT_LIMIT)
  const [electors, setElectors] = useState<Elector[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  const updateFilter = useCallback(
    (field: keyof WizardElectorFilters, value: string) => {
      setFilters((current) => ({ ...current, [field]: value }))
    },
    [],
  )

  const updateName = useCallback(
    (value: string) => updateFilter('name', value),
    [updateFilter],
  )
  const updateStudentCode = useCallback(
    (value: string) => updateFilter('studentCode', value),
    [updateFilter],
  )
  const updateProgramCode = useCallback(
    (value: string) => updateFilter('programCode', value),
    [updateFilter],
  )
  const updateStatus = useCallback(
    (value: string) => updateFilter('status', value),
    [updateFilter],
  )

  const setLimit = useCallback((nextLimit: number) => {
    setLimitState(nextLimit)
    setPage(1)
  }, [])

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }, [])

  const hasActiveFilters = !sameFilters(filters, EMPTY_FILTERS)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (sameFilters(debouncedFilters, filters)) return
      setDebouncedFilters(filters)
      setPage(1)
    }, FILTER_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [filters, debouncedFilters])

  useEffect(() => {
    let active = true
    const run = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await getElectors(debouncedFilters, page, limit)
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
  }, [debouncedFilters, page, limit, reloadKey])

  return {
    electors,
    total,
    totalPages,
    page,
    limit,
    setPage,
    setLimit,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    isLoading,
    error,
    reload,
    filters,
    updateName,
    updateStudentCode,
    updateProgramCode,
    updateStatus,
    clearFilters,
    hasActiveFilters,
  }
}
