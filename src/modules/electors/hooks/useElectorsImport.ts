import { useCallback, useRef, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import { importElectors } from '../services'
import type { ElectorImportSummary } from '../types'

export type ElectorsImportPhase =
  | 'idle'
  | 'uploading'
  | 'processing'
  | 'success'
  | 'error'

interface ElectorsImportState {
  phase: ElectorsImportPhase
  uploadProgress: number
  errorMessage: string | null
  result: ElectorImportSummary | null
  run: (file: File) => Promise<void>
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

export function useElectorsImport(): ElectorsImportState {
  const [phase, setPhase] = useState<ElectorsImportPhase>('idle')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [result, setResult] = useState<ElectorImportSummary | null>(null)
  const busyRef = useRef(false)

  const reset = useCallback(() => {
    busyRef.current = false
    setPhase('idle')
    setUploadProgress(0)
    setErrorMessage(null)
    setResult(null)
  }, [])

  const run = useCallback(async (file: File) => {
    if (busyRef.current) return
    busyRef.current = true
    setUploadProgress(0)
    setErrorMessage(null)
    setResult(null)
    setPhase('uploading')

    try {
      try {
        const summary = await importElectors(file, (percent) => {
          setUploadProgress(percent)
          if (percent >= 100) setPhase('processing')
        })
        setResult(summary)
        setPhase('success')
      } catch (caught: unknown) {
        setErrorMessage(importErrorMessage(caught))
        setPhase('error')
      }
    } finally {
      busyRef.current = false
    }
  }, [])

  return { phase, uploadProgress, errorMessage, result, run, reset }
}
