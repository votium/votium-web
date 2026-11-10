import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectionParticipation } from '../services'
import type { ElectionParticipation } from '../types'

export function useElectionParticipation(
  electorId: string,
  electionId: string,
) {
  const [participation, setParticipation] =
    useState<ElectionParticipation | null>(null)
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
    getElectionParticipation(electorId, electionId)
      .then((result) => {
        if (active) {
          setParticipation(result)
          setError(null)
        }
      })
      .catch((caught: unknown) => {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) {
          setParticipation(null)
          setError(apiError)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [electorId, electionId, reloadKey])

  return { participation, isLoading, error, reload }
}
