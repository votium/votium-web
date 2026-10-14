import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectoralRollSummary } from '../services'
import type { ElectoralRollSummary } from '../types'

/**
 * Votantes registrados del padrón (Paso 3): consulta
 * `GET /api/v1/elections/{id}/electoral-roll` al montar y permite
 * re-consultar tras un import (`reload`). Un error no bloquea el paso:
 * el componente simplemente omite el contador.
 */
export function useElectoralRollSummary(electionId: string) {
  const [summary, setSummary] = useState<ElectoralRollSummary | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true
    const run = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await getElectoralRollSummary(electionId)
        if (!active) return
        setSummary(result)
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
  }, [electionId, reloadKey])

  return { summary, error, isLoading, reload }
}
