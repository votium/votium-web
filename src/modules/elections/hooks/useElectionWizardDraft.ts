import { useCallback, useEffect, useState } from 'react'
import {
  readSession,
  removeSession,
  writeSession,
} from '@/shared/lib/sessionStorage'
import {
  ELECTION_WIZARD_SESSION_KEY,
  ELECTION_WIZARD_STEPS,
} from '../election.constants'
import { EMPTY_BASIC_INFO } from '../schemas'
import type { ElectionWizardDraft } from '../types'

function clampStep(step: number): number {
  if (!Number.isFinite(step)) return 0
  return Math.min(
    Math.max(Math.trunc(step), 0),
    ELECTION_WIZARD_STEPS.length - 1,
  )
}

/** Lee el borrador almacenado sin filtrar por id: conserva los valores escritos. */
function readStoredDraft(): ElectionWizardDraft | null {
  const stored = readSession<ElectionWizardDraft>(ELECTION_WIZARD_SESSION_KEY)
  if (!stored || typeof stored !== 'object') return null
  const values = stored.values
  if (!values || typeof values !== 'object') return null
  return {
    electionId:
      typeof stored.electionId === 'string' ? stored.electionId : null,
    currentStep: clampStep(stored.currentStep),
    values: { ...EMPTY_BASIC_INFO, ...values },
  }
}

/**
 * Descarta el borrador si no tiene la forma esperada o si pertenece a otra
 * elección. En el modo create (`electionId` ausente) el borrador sí se acepta
 * aunque traiga un `electionId`: es lo que permite retomar con `PATCH` una
 * elección creada antes de recargar la página.
 */
function readDraft(electionId: string | undefined): ElectionWizardDraft | null {
  const stored = readStoredDraft()
  if (!stored) return null
  if (electionId && stored.electionId !== electionId) return null
  return stored
}

/**
 * Limpieza del borrador al salir del wizard. El temporizador es de módulo porque
 * vive en el documento actual y sobrevive a los cambios de ruta, pero no a una
 * recarga: así `F5` conserva el borrador (reanudación con `PATCH`) y salir al
 * panel lo borra (la siguiente entrada a "Crear elección" empieza vacía).
 *
 * Se difiere a un macrotask porque React StrictMode, en desarrollo, monta →
 * desmonta → vuelve a montar el mismo componente en la misma tarea: sin la
 * demora, ese desmontaje de prueba borraría el borrador recién restaurado.
 */
let pendingClearTimer: ReturnType<typeof setTimeout> | null = null

function scheduleClear(): void {
  if (pendingClearTimer !== null) return
  pendingClearTimer = setTimeout(() => {
    pendingClearTimer = null
    removeSession(ELECTION_WIZARD_SESSION_KEY)
  }, 0)
}

function cancelClear(): void {
  if (pendingClearTimer === null) return
  clearTimeout(pendingClearTimer)
  pendingClearTimer = null
}

/**
 * Persiste el borrador del wizard en `sessionStorage` para que una recarga no
 * pierda el paso ni los datos ya escritos.
 *
 * El borrador se lee de forma síncrona en el primer render (el formulario lo
 * necesita para `defaultValues`), por lo que el consumidor debe montar el
 * wizard con `key={electionId}`: así el cambio de id produce un remontaje en
 * lugar de conservar el borrador de la elección anterior.
 */
export function useElectionWizardDraft(electionId: string | undefined) {
  const [draft, setDraft] = useState<ElectionWizardDraft | null>(() =>
    readDraft(electionId),
  )

  useEffect(() => {
    cancelClear()
    return scheduleClear
  }, [])

  const persist = useCallback((next: ElectionWizardDraft) => {
    writeSession(ELECTION_WIZARD_SESSION_KEY, next)
    setDraft(next)
  }, [])

  /**
   * `idToPersist` es el id efectivo del guardado: tras el primer `POST` existe
   * un id aunque la ruta siga en `/elections/new`, y debe quedar en el borrador
   * para que los siguientes guardados usen `PATCH`.
   */
  const saveDraft = useCallback(
    (
      values: ElectionWizardDraft['values'],
      currentStep: number,
      idToPersist?: string,
    ) => {
      persist({
        electionId: idToPersist ?? electionId ?? null,
        currentStep: clampStep(currentStep),
        values,
      })
    },
    [electionId, persist],
  )

  const setStep = useCallback(
    (currentStep: number) => {
      const stored = readStoredDraft()
      persist({
        electionId: electionId ?? stored?.electionId ?? null,
        currentStep: clampStep(currentStep),
        values: stored?.values ?? EMPTY_BASIC_INFO,
      })
    },
    [electionId, persist],
  )

  const clearDraft = useCallback(() => {
    removeSession(ELECTION_WIZARD_SESSION_KEY)
    setDraft(null)
  }, [])

  return { draft, saveDraft, setStep, clearDraft }
}
