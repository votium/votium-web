import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectorParticipationSummary } from '../services'
import type { ElectorParticipationSummary } from '../types'

/** Resumen de participación del votante autenticado. */
export function useElectorParticipationSummary() {
  const [summary, setSummary] = useState<ElectorParticipationSummary | null>(
    null,
  )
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

    getElectorParticipationSummary()
      .then((result) => {
        if (!active) return
        setSummary(result)
        setError(null)
      })
      .catch((caught: unknown) => {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) {
          setSummary(null)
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

  return { summary, isLoading, error, reload }
}
