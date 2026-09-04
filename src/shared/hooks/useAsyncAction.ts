import { useCallback, useRef, useState } from 'react'
import { normalizeError } from '@/shared/lib/api/normalize'
import type { ApiError } from '@/shared/types/api.types'

interface AsyncActionOptions<T> {
  onSuccess?: (data: T) => void
  onError?: (error: ApiError) => void
}

interface AsyncActionState<T, TArgs extends unknown[]> {
  run: (...args: TArgs) => Promise<T | undefined>
  isLoading: boolean
  error: ApiError | null
  data: T | null
  isSuccess: boolean
  reset: () => void
}

export function useAsyncAction<T, TArgs extends unknown[] = unknown[]>(
  action: (...args: TArgs) => Promise<T>,
  options?: AsyncActionOptions<T>,
): AsyncActionState<T, TArgs> {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const [data, setData] = useState<T | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const loadingRef = useRef(false)
  const { onSuccess, onError } = options ?? {}

  const reset = useCallback(() => {
    setError(null)
    setData(null)
    setIsSuccess(false)
  }, [])

  const run = useCallback(
    async (...args: TArgs) => {
      if (loadingRef.current) return undefined
      loadingRef.current = true
      setIsLoading(true)
      setError(null)
      setIsSuccess(false)
      try {
        const result = await action(...args)
        setData(result)
        setIsSuccess(true)
        onSuccess?.(result)
        return result
      } catch (caught) {
        const normalized = normalizeError(caught)
        if (!normalized.causedByCancel) {
          setError(normalized)
          onError?.(normalized)
        }
        return undefined
      } finally {
        loadingRef.current = false
        setIsLoading(false)
      }
    },
    [action, onError, onSuccess],
  )

  return { run, isLoading, error, data, isSuccess, reset }
}
