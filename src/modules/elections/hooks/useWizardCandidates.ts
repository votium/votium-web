import { useCallback, useEffect, useMemo, useState } from 'react'
import { getCandidates } from '@/modules/candidates'
import type { Candidate } from '@/modules/candidates'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'

const FILTER_DEBOUNCE_MS = 300
const PAGE_LIMIT = 10

export interface WizardCandidateFilters {
  name: string
  studentCode: string
}

const EMPTY_FILTERS: WizardCandidateFilters = { name: '', studentCode: '' }

function sameFilters(a: WizardCandidateFilters, b: WizardCandidateFilters) {
  return a.name === b.name && a.studentCode === b.studentCode
}

function matchesName(candidate: Candidate, name: string): boolean {
  if (!name.trim()) return true
  const query = name.trim().toLowerCase()
  return (
    candidate.firstName.toLowerCase().includes(query) ||
    candidate.lastName.toLowerCase().includes(query) ||
    `${candidate.firstName} ${candidate.lastName}`.toLowerCase().includes(query)
  )
}

/**
 * Listado paginado de candidatos `ACTIVE` para el Paso 2 del wizard.
 *
 * A diferencia de `useCandidates` (módulo de candidatos), la paginación vive en
 * estado local: usar `useSearchParams` escribiría `page`/`limit` en la ruta del
 * wizard. El backend no expone filtro por nombre, así que `name` se aplica
 * sobre la página cargada en cliente.
 */
export function useWizardCandidates() {
  const [filters, setFilters] = useState<WizardCandidateFilters>(EMPTY_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<WizardCandidateFilters>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  const updateName = useCallback((name: string) => {
    setFilters((current) => ({ ...current, name }))
  }, [])

  const updateStudentCode = useCallback((studentCode: string) => {
    setFilters((current) => ({ ...current, studentCode }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }, [])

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
        const result = await getCandidates(
          {
            studentCode: debouncedFilters.studentCode,
            programCode: '',
            status: 'ACTIVE',
          },
          page,
          PAGE_LIMIT,
        )
        if (!active) return
        setCandidates(result.candidates)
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
  }, [debouncedFilters, page, reloadKey])

  const visibleCandidates = useMemo(
    () =>
      candidates.filter((candidate) =>
        matchesName(candidate, debouncedFilters.name),
      ),
    [candidates, debouncedFilters.name],
  )

  return {
    candidates: visibleCandidates,
    total,
    totalPages,
    page,
    isLoading,
    error,
    reload,
    filters,
    updateName,
    updateStudentCode,
    clearFilters,
    hasActiveFilters:
      debouncedFilters.name !== '' || debouncedFilters.studentCode !== '',
    setPage,
  }
}
