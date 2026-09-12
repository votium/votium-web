import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getCandidates } from '../services'
import type { Candidate, CandidateFilters, CandidateStatus } from '../types'

const FILTER_DEBOUNCE_MS = 300

const INITIAL_FILTERS: CandidateFilters = {
  studentCode: '',
  programCode: '',
  status: '',
}

export function useCandidates() {
  const [filters, setFilters] = useState<CandidateFilters>(INITIAL_FILTERS)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const updateStudentCode = useCallback((studentCode: string) => {
    setFilters((current) => ({ ...current, studentCode }))
  }, [])

  const updateProgramCode = useCallback((programCode: string) => {
    setFilters((current) => ({ ...current, programCode }))
  }, [])

  const updateStatus = useCallback((status: string) => {
    setFilters((current) => ({
      ...current,
      status: status as CandidateStatus | '',
    }))
  }, [])

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      setIsLoading(true)
      setError(null)
      getCandidates(filters)
        .then((result) => {
          if (active) setCandidates(result)
        })
        .catch((caught: unknown) => {
          if (!active) return
          const apiError = normalizeError(caught)
          if (!apiError.causedByCancel) setError(apiError)
        })
        .finally(() => {
          if (active) setIsLoading(false)
        })
    }, FILTER_DEBOUNCE_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [filters, reloadKey])

  const clearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS)
  }, [])

  return {
    candidates,
    total: candidates.length,
    isLoading,
    error,
    reload,
    filters,
    updateStudentCode,
    updateProgramCode,
    updateStatus,
    clearFilters,
  }
}
