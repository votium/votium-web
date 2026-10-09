import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { getElectionDetail } from '../services'
import type { ElectionDetail } from '../types'

export function useElectionDetail(electionId: string) {
  const [election, setElection] = useState<ElectionDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }, [])

  /**
   * Refetch silencioso: mantiene los datos en pantalla (sin skeleton) y
   * traga los errores — sirve para sincronizar el historial tras una
   * transición de ciclo de vida, cuya respuesta no lo incluye.
   */
  const refresh = useCallback(() => {
    getElectionDetail(electionId)
      .then((result) => {
        setElection(result)
        setError(null)
      })
      .catch(() => {
        // Sincronización de fondo: no se sustituye la vista cargada.
      })
  }, [electionId])

  /**
   * Aplica la respuesta de una transición de ciclo de vida: solo los campos
   * escalares cambian (`currentStatus` y compañía); `candidacies`,
   * `statusHistory` y `registeredVoters` se conservan hasta que `refresh()`
   * traiga el detalle completo.
   */
  const applyElection = useCallback((updated: ElectionDetail) => {
    setElection((current) =>
      current
        ? {
            ...current,
            id: updated.id,
            name: updated.name,
            description: updated.description,
            currentStatus: updated.currentStatus,
            startDate: updated.startDate,
            startTime: updated.startTime,
            endDate: updated.endDate,
            endTime: updated.endTime,
            blankVoteEnabled: updated.blankVoteEnabled,
            createdAt: updated.createdAt,
          }
        : updated,
    )
    setError(null)
  }, [])

  useEffect(() => {
    let active = true
    getElectionDetail(electionId)
      .then((result) => {
        if (active) {
          setElection(result)
          setError(null)
        }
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
  }, [electionId, reloadKey])

  return { election, isLoading, error, reload, refresh, applyElection }
}
