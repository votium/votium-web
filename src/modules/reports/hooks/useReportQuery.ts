import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'

interface ReportRequestState<T> {
  key: string
  data: T | null
  error: ApiError | null
}

/**
 * Carga de un reporte por elección (mismo criterio que `useElectionResults`).
 * Con `enabled = false` no se hace la petición: evita un 409 conocido de
 * antemano cuando la elección todavía no finalizó.
 */
export function useReportQuery<T>(
  load: (electionId: string) => Promise<T>,
  electionId: string | undefined,
  enabled = true,
) {
  const [requestState, setRequestState] =
    useState<ReportRequestState<T> | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  const requestKey = `${electionId ?? ''}:${reloadKey}`

  useEffect(() => {
    if (!electionId || !enabled) return

    let active = true

    load(electionId)
      .then((data) => {
        if (!active) return
        setRequestState({ key: requestKey, data, error: null })
      })
      .catch((caught: unknown) => {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) {
          setRequestState({ key: requestKey, data: null, error: apiError })
        }
      })

    return () => {
      active = false
    }
  }, [load, electionId, enabled, requestKey])

  const currentState =
    enabled && requestState?.key === requestKey ? requestState : null

  return {
    data: currentState?.data ?? null,
    isLoading: Boolean(electionId && enabled && !currentState),
    error: currentState?.error ?? null,
    reload,
  }
}
