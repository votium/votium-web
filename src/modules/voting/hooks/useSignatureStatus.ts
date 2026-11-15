import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../lib/errors'
import type { SignatureState } from '../types/voting.types'
import { status as statusService } from '../services/voting.service'

export function useSignatureStatus(electionId: string) {
  const [data, setData] = useState<{
    state: SignatureState
    retryAfter?: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(() => {
    setError(null)
    return statusService(electionId)
      .then(setData)
      .catch((e) => setError(errorMessage(e)))
  }, [electionId])

  useEffect(() => {
    let cancelled = false

    statusService(electionId)
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e))
      })

    return () => {
      cancelled = true
    }
  }, [electionId])
  return { data, error, refresh }
}
