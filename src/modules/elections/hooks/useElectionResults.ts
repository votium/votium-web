import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectionResults } from '../services'
import type { ElectionResults } from '../types'

interface ResultsRequestState {
  key: string
  results: ElectionResults | null
  error: ApiError | null
}

/**
 * Resultados de una elección. Solo consulta cuando `enabled` es `true` para no
 * llamar al endpoint antes de que la elección esté publicada.
 */
export function useElectionResults(
  electionId: string | undefined,
  enabled: boolean,
) {
  const [requestState, setRequestState] = useState<ResultsRequestState | null>(
    null,
  )
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  const requestKey = `${electionId ?? ''}:${reloadKey}`

  useEffect(() => {
    if (!electionId || !enabled) return

    let active = true

    getElectionResults(electionId)
      .then((result) => {
        if (!active) return
        setRequestState({ key: requestKey, results: result, error: null })
      })
      .catch((caught: unknown) => {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) {
          setRequestState({ key: requestKey, results: null, error: apiError })
        }
      })

    return () => {
      active = false
    }
  }, [electionId, enabled, requestKey])

  const currentState =
    enabled && requestState?.key === requestKey ? requestState : null

  return {
    results: currentState?.results ?? null,
    isLoading: Boolean(electionId && enabled && !currentState),
    error: currentState?.error ?? null,
    reload,
  }
}
