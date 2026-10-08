import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElection } from '../services'
import type { ElectionDraft } from '../types'

export function useElection(electionId: string | undefined) {
  const [election, setElection] = useState<ElectionDraft | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    if (!electionId) return
    let active = true
    getElection(electionId)
      .then((result) => {
        if (active) {
          setElection(result)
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
  }, [electionId, reloadKey])

  return { election, isLoading, error, reload }
}
