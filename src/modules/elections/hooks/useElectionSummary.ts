import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectionCandidacies, getElectoralRollSummary } from '../services'
import type { ElectionDetailCandidacy, ElectoralRollSummary } from '../types'

const SUMMARY_CANDIDACIES_LIMIT = 100

/**
 * Datos del Paso 4 (resumen): candidaturas y padrón en paralelo, con estado
 * de error independiente por sección (un fallo no oculta la otra). El paso
 * se desmonta al no estar activo, de modo que re-entrar re-monta y re-fetchea.
 */
export function useElectionSummary(electionId: string) {
  const [candidacies, setCandidacies] = useState<ElectionDetailCandidacy[]>([])
  const [candidaciesTotal, setCandidaciesTotal] = useState(0)
  const [candidaciesError, setCandidaciesError] = useState<ApiError | null>(
    null,
  )
  const [roll, setRoll] = useState<ElectoralRollSummary | null>(null)
  const [rollError, setRollError] = useState<ApiError | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true
    const run = async () => {
      setIsLoading(true)
      setCandidaciesError(null)
      setRollError(null)
      await Promise.all([
        (async () => {
          try {
            const result = await getElectionCandidacies(
              electionId,
              1,
              SUMMARY_CANDIDACIES_LIMIT,
            )
            if (!active) return
            setCandidacies(result.candidacies)
            setCandidaciesTotal(result.total)
          } catch (caught: unknown) {
            if (!active) return
            const apiError = normalizeError(caught)
            if (!apiError.causedByCancel) setCandidaciesError(apiError)
          }
        })(),
        (async () => {
          try {
            const result = await getElectoralRollSummary(electionId)
            if (!active) return
            setRoll(result)
          } catch (caught: unknown) {
            if (!active) return
            const apiError = normalizeError(caught)
            if (!apiError.causedByCancel) setRollError(apiError)
          }
        })(),
      ])
      if (active) setIsLoading(false)
    }
    void run()
    return () => {
      active = false
    }
  }, [electionId, reloadKey])

  return {
    candidacies,
    candidaciesTotal,
    candidaciesError,
    roll,
    rollError,
    isLoading,
    reload,
  }
}
