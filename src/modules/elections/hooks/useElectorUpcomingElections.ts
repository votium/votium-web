import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectorUpcomingElections } from '../services'
import type { ElectorUpcomingElection } from '../types'

/** Elecciones activas en las que el votante autenticado puede participar. */
export function useElectorUpcomingElections() {
  const [elections, setElections] = useState<ElectorUpcomingElection[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setError(null)
    setIsLoading(true)
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true

    getElectorUpcomingElections()
      .then((result) => {
        if (!active) return
        setElections(result)
        setError(null)
      })
      .catch((caught: unknown) => {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) {
          setElections([])
          setError(apiError)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  return { elections, isLoading, error, reload }
}
