import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Elector } from '@/modules/electors'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import { ELECTORAL_ROLL_REGISTERED_FETCH_LIMIT } from '../election.constants'
import {
  getElectoralRollElectors,
  registerElectoralRoll,
  removeElectoralRollElector,
} from '../services'
import type { ElectoralRollImportSummary } from '../types'

interface ElectoralRollSelectionOptions {
  /** El set de registrados solo se carga con la pestaña manual activa. */
  enabled: boolean
}

/**
 * Padrón registrado + selección manual del Paso 3.
 *
 * - `registeredIds` viene de `GET …/electoral-roll/electors` (bucle de páginas)
 *   y marca/protege los votantes ya inscritos (incluidos los del CSV).
 * - La selección pendiente (`pending`) vive en memoria en el step: sobrevive a
 *   cambios de página, filtros y pestañas, y se pierde al desmontar el paso.
 * - Des-seleccionar un registrado no aplica el cambio: abre `pendingRemoval`
 *   para que el componente confirme y ejecute el `DELETE`.
 */
export function useElectoralRollSelection(
  electionId: string,
  { enabled }: ElectoralRollSelectionOptions,
) {
  const [registered, setRegistered] = useState<Elector[]>([])
  const [isLoadingRegistered, setIsLoadingRegistered] = useState(enabled)
  const [registeredError, setRegisteredError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [pending, setPending] = useState<Map<string, Elector>>(() => new Map())
  const [pendingRemoval, setPendingRemoval] = useState<Elector | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)
  const [mutationError, setMutationError] = useState<ApiError | null>(null)

  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<ApiError | null>(null)
  const [saveResult, setSaveResult] =
    useState<ElectoralRollImportSummary | null>(null)

  const removeBusyRef = useRef(false)
  const saveBusyRef = useRef(false)

  const registeredIds = useMemo(
    () => new Set(registered.map((elector) => elector.id)),
    [registered],
  )

  /** Pendientes que aún no están en el padrón (los que se envían al guardar). */
  const pendingSelection = useMemo(
    () =>
      [...pending.values()].filter((elector) => !registeredIds.has(elector.id)),
    [pending, registeredIds],
  )

  const selectedKeys = useMemo(
    () => [...registeredIds, ...pendingSelection.map((elector) => elector.id)],
    [registeredIds, pendingSelection],
  )

  const selectedCount = registeredIds.size + pendingSelection.length
  const pendingCount = pendingSelection.length

  const reloadRegistered = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true
    const run = async () => {
      setIsLoadingRegistered(true)
      setRegisteredError(null)
      try {
        const collected: Elector[] = []
        let current = 1
        let totalPages = 1
        while (current <= totalPages) {
          const result = await getElectoralRollElectors(
            electionId,
            current,
            ELECTORAL_ROLL_REGISTERED_FETCH_LIMIT,
          )
          if (!active) return
          collected.push(...result.electors)
          totalPages = result.totalPages
          current += 1
        }
        if (!active) return
        setRegistered(collected)
      } catch (caught: unknown) {
        if (!active) return
        const apiError = normalizeError(caught)
        if (!apiError.causedByCancel) setRegisteredError(apiError)
      } finally {
        if (active) setIsLoadingRegistered(false)
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [electionId, enabled, reloadKey])

  /**
   * Aplica el cambio de la tabla salvo que intente quitar un registrado: en
   * ese caso no se modifica nada y se propone el objetivo para el diálogo.
   */
  const handleSelectionChange = useCallback(
    (nextKeys: (string | number)[], visibleRows: Elector[]) => {
      const next = new Set(nextKeys.map(String))
      const removedRegistered = [...registeredIds].find((id) => !next.has(id))
      if (removedRegistered !== undefined) {
        const target = registered.find(
          (elector) => elector.id === removedRegistered,
        )
        if (target) {
          setPendingRemoval(target)
          return
        }
      }

      const visibleById = new Map(
        visibleRows.map((elector) => [elector.id, elector]),
      )
      const updated = new Map(pending)
      for (const id of [...updated.keys()]) {
        if (!next.has(id)) updated.delete(id)
      }
      for (const id of next) {
        if (registeredIds.has(id) || updated.has(id)) continue
        const row = visibleById.get(id)
        if (row) updated.set(id, row)
      }
      setPending(updated)
    },
    [pending, registered, registeredIds],
  )

  const clearPending = useCallback(() => {
    setPending(new Map())
  }, [])

  const clearPendingRemoval = useCallback(() => {
    setPendingRemoval(null)
    setMutationError(null)
  }, [])

  const confirmRemoveRegistered = useCallback(async (): Promise<boolean> => {
    const target = pendingRemoval
    if (!target || removeBusyRef.current) return false
    removeBusyRef.current = true
    setMutationError(null)
    setIsRemoving(true)
    try {
      await removeElectoralRollElector(electionId, target.id)
      setPendingRemoval(null)
      setPending((current) => {
        if (!current.has(target.id)) return current
        const next = new Map(current)
        next.delete(target.id)
        return next
      })
      reloadRegistered()
      return true
    } catch (caught: unknown) {
      const apiError = normalizeError(caught)
      if (!apiError.causedByCancel) setMutationError(apiError)
      return false
    } finally {
      removeBusyRef.current = false
      setIsRemoving(false)
    }
  }, [electionId, pendingRemoval, reloadRegistered])

  const save = useCallback(async (): Promise<boolean> => {
    if (saveBusyRef.current || pendingSelection.length === 0) return false
    saveBusyRef.current = true
    setSaveError(null)
    setSaveResult(null)
    setIsSaving(true)
    try {
      const summary = await registerElectoralRoll(electionId, {
        electors: pendingSelection.map(({ studentCode, programCode }) => ({
          studentCode,
          programCode,
        })),
      })
      setSaveResult(summary)
      setPending(new Map())
      reloadRegistered()
      return true
    } catch (caught: unknown) {
      const apiError = normalizeError(caught)
      if (!apiError.causedByCancel) setSaveError(apiError)
      return false
    } finally {
      saveBusyRef.current = false
      setIsSaving(false)
    }
  }, [electionId, pendingSelection, reloadRegistered])

  const clearSaveResult = useCallback(() => {
    setSaveResult(null)
    setSaveError(null)
  }, [])

  const clearSaveError = useCallback(() => {
    setSaveError(null)
  }, [])

  return {
    registeredIds,
    isLoadingRegistered,
    registeredError,
    reloadRegistered,
    selectedKeys,
    selectedCount,
    pendingCount,
    handleSelectionChange,
    clearPending,
    pendingRemoval,
    clearPendingRemoval,
    confirmRemoveRegistered,
    isRemoving,
    mutationError,
    save,
    isSaving,
    saveError,
    clearSaveError,
    saveResult,
    clearSaveResult,
  }
}

export type { ElectoralRollSelectionOptions }
