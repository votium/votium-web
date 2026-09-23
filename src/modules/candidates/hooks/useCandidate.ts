import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getCandidate } from '../services'
import type { CandidateDetail } from '../types'

export function useCandidate(candidateId: string) {
  const [candidate, setCandidate] = useState<CandidateDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true
    getCandidate(candidateId)
      .then((result) => {
        if (active) {
          setCandidate(result)
          setError(null)
        }
      })
      .catch((caught: unknown) => {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) setError(apiError)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [candidateId, reloadKey])

  return { candidate, isLoading, error, reload }
}
