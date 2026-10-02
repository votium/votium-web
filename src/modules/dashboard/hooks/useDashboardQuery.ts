import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'

interface DashboardQueryResult<T> {
  data: T | null
  isLoading: boolean
  error: ApiError | null
  reload: () => void
}

/**
 * Esqueleto común de carga de los recursos del dashboard. Encapsula
 * `useState`/`useEffect`, la normalización de errores y el reintento manual
 * (mismo criterio que `useCandidate`). `load` debe ser una función estable
 * (React Compiler la memoiza) para no repetir la petición en cada render.
 */
export function useDashboardQuery<T>(
  load: () => Promise<T>,
): DashboardQueryResult<T> {
  const [data, setData] = useState<T | null>(null)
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
    load()
      .then((result) => {
        if (!active) return
        setData(result)
        setError(null)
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
  }, [load, reloadKey])

  return { data, isLoading, error, reload }
}
