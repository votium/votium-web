import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { activateCandidate, deactivateCandidate } from '../services'
import type { Candidate } from '../types'

type StatusAction = 'deactivate' | 'activate'

const CANDIDATE_STATUS_ERROR_MESSAGES: Record<string, string> = {}

function statusActionErrorMessage(
  action: StatusAction,
  error: ApiError,
): string {
  if (error.code) {
    const mapped = CANDIDATE_STATUS_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 409) {
    return action === 'activate'
      ? ERROR_MESSAGES.candidateAlreadyActive
      : ERROR_MESSAGES.candidateInActiveElection
  }
  if (error.status === 400) return ERROR_MESSAGES.candidateInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.candidateRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.candidateNotFound
  return error.message
}

interface CandidateStatusConfirmDialogProps {
  candidate: Candidate
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function CandidateStatusConfirmDialog({
  candidate,
  open,
  onOpenChange,
  onSuccess,
}: CandidateStatusConfirmDialogProps) {
  const action: StatusAction =
    candidate.status === 'ACTIVE' ? 'deactivate' : 'activate'

  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      if (action === 'deactivate') {
        await deactivateCandidate(candidate.id)
      } else {
        await activateCandidate(candidate.id)
      }
    }, [action, candidate.id]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success(
          action === 'deactivate'
            ? 'Candidato desactivado'
            : 'Candidato activado',
        )
        onSuccess()
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(statusActionErrorMessage(action, error))
      },
    },
  )

  const isDeactivating = action === 'deactivate'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isDeactivating ? 'Desactivar candidato' : 'Activar candidato'}
      description={
        isDeactivating
          ? 'El candidato no será eliminado: quedará desactivado y dejará de estar disponible para ser asignado o seleccionado en elecciones activas o futuras. Podrás reactivarlo en cualquier momento.'
          : 'El candidato volverá a estar disponible para ser asignado o seleccionado en elecciones activas o futuras.'
      }
      confirmLabel={
        isDeactivating ? 'Desactivar candidato' : 'Activar candidato'
      }
      cancelLabel="Cancelar"
      destructive={false}
      isLoading={isLoading}
      loadingText={isDeactivating ? 'Desactivando…' : 'Activando…'}
      onConfirm={() => void run()}
    />
  )
}

export type { CandidateStatusConfirmDialogProps }
