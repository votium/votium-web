import { useCallback, useRef, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import { importElectoralRoll } from '../services'
import type { ElectoralRollImportSummary } from '../types'

export type ElectoralRollImportPhase =
  'idle' | 'uploading' | 'processing' | 'success' | 'error'

interface ElectoralRollImportState {
  phase: ElectoralRollImportPhase
  uploadProgress: number
  errorMessage: string | null
  result: ElectoralRollImportSummary | null
  /** Devuelve `true` si la importación terminó en la fase `success`. */
  run: (file: File) => Promise<boolean>
  reset: () => void
}

function importErrorMessage(error: unknown): string {
  const apiError = normalizeError(error)
  if (apiError.causedByCancel) return 'La operación fue cancelada.'
  if (apiError.status === 400 && apiError.rawMessage) {
    return apiError.rawMessage
  }
  return apiError.message
}

export function useElectoralRollImport(
  electionId: string,
): ElectoralRollImportState {
  const [phase, setPhase] = useState<ElectoralRollImportPhase>('idle')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [result, setResult] = useState<ElectoralRollImportSummary | null>(null)
  const busyRef = useRef(false)

  const reset = useCallback(() => {
    busyRef.current = false
    setPhase('idle')
    setUploadProgress(0)
    setErrorMessage(null)
    setResult(null)
  }, [])

  const run = useCallback(
    async (file: File): Promise<boolean> => {
      if (busyRef.current) return false
      busyRef.current = true
      setUploadProgress(0)
      setErrorMessage(null)
      setResult(null)
      setPhase('uploading')

      try {
        try {
          const summary = await importElectoralRoll(
            electionId,
            file,
            (percent) => {
              setUploadProgress(percent)
              if (percent >= 100) setPhase('processing')
            },
          )
          setResult(summary)
          setPhase('success')
          return true
        } catch (caught: unknown) {
          setErrorMessage(importErrorMessage(caught))
          setPhase('error')
          return false
        }
      } finally {
        busyRef.current = false
      }
    },
    [electionId],
  )

  return { phase, uploadProgress, errorMessage, result, run, reset }
}
