import { useCallback, useEffect, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { createCandidacy, deleteCandidacy, getElection } from '../services'
import type { ElectionCandidacy } from '../types'

/**
 * Candidaturas de la elección del wizard (Paso 2).
 *
 * - En modo reanudación el wizard ya hizo `GET /elections/{id}`: se pasan las
 *   `initialCandidacies` y no se repite la petición.
 * - En modo creación (o tras un F5 con `electionId` en el borrador) se hace el
 *   `GET` al montar el paso para precargar lo ya guardado.
 * - El alta y la baja son inmediatas (un candidato por llamada); la lista local
 *   se actualiza con la respuesta del backend.
 */
export function useElectionCandidacies(
  electionId: string | undefined,
  initialCandidacies?: ElectionCandidacy[],
) {
  const [candidacies, setCandidacies] = useState<ElectionCandidacy[]>(
    () => initialCandidacies ?? [],
  )
  const [isLoading, setIsLoading] = useState(
    () => electionId !== undefined && initialCandidacies === undefined,
  )
  const [error, setError] = useState<ApiError | null>(null)
  const [mutationError, setMutationError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setMutationError(null)
    setReloadKey((key) => key + 1)
  }, [])

  const clearMutationError = useCallback(() => {
    setMutationError(null)
  }, [])

  useEffect(() => {
    // Sin elección no hay nada que cargar; el estado inicial ya refleja eso.
    if (!electionId) return
    // Reanudación: las candidaturas llegan en el `GET` ya hecho por el wizard.
    if (initialCandidacies !== undefined && reloadKey === 0) return
    let active = true
    const run = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await getElection(electionId)
        if (!active) return
        setCandidacies(result.candidacies)
        setError(null)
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
  }, [electionId, initialCandidacies, reloadKey])

  const addCandidacy = useCallback(
    async (candidateId: string): Promise<boolean> => {
      if (!electionId) return false
      setMutationError(null)
      try {
        const created = await createCandidacy(electionId, candidateId)
        setCandidacies((current) => [
          ...current,
          {
            id: created.id,
            candidateId: created.candidateId,
            positionNumber: created.positionNumber,
            imageUrl: created.imageUrl ?? null,
            createdAt: new Date(created.createdAt),
          },
        ])
        return true
      } catch (caught: unknown) {
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) setMutationError(apiError)
        return false
      }
    },
    [electionId],
  )

  const removeCandidacy = useCallback(
    async (candidacyId: string): Promise<boolean> => {
      if (!electionId) return false
      setMutationError(null)
      try {
        await deleteCandidacy(electionId, candidacyId)
        setCandidacies((current) =>
          current.filter((item) => item.id !== candidacyId),
        )
        return true
      } catch (caught: unknown) {
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) setMutationError(apiError)
        return false
      }
    },
    [electionId],
  )

  return {
    candidacies,
    isLoading,
    error,
    mutationError,
    reload,
    clearMutationError,
    addCandidacy,
    removeCandidacy,
  }
}
