import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { activateElector, deactivateElector } from '../services'
import type { Elector } from '../types'

type StatusAction = 'deactivate' | 'activate'

const ELECTOR_STATUS_ERROR_MESSAGES: Record<string, string> = {}

function statusActionErrorMessage(
  action: StatusAction,
  error: ApiError,
): string {
  if (error.code) {
    const mapped = ELECTOR_STATUS_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 409) {
    return action === 'activate'
      ? ERROR_MESSAGES.electorAlreadyActive
      : ERROR_MESSAGES.electorInActiveElection
  }
  if (error.status === 400) return ERROR_MESSAGES.electorInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.electorRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

interface ElectorStatusConfirmDialogProps {
  elector: Elector
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function ElectorStatusConfirmDialog({
  elector,
  open,
  onOpenChange,
  onSuccess,
}: ElectorStatusConfirmDialogProps) {
  const action: StatusAction =
    elector.status === 'ACTIVE' ? 'deactivate' : 'activate'

  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      if (action === 'deactivate') {
        await deactivateElector(elector.id)
      } else {
        await activateElector(elector.id)
      }
    }, [action, elector.id]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success(
          action === 'deactivate' ? 'Votante desactivado' : 'Votante activado',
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
      title={isDeactivating ? 'Desactivar votante' : 'Activar votante'}
      description={
        isDeactivating
          ? 'El votante no será eliminado: quedará desactivado y no podrá ejercer su voto en elecciones activas o futuras. Podrás activarlo en cualquier momento.'
          : 'El votante volverá a estar habilitado para ejercer su voto en elecciones activas o futuras.'
      }
      confirmLabel={isDeactivating ? 'Desactivar votante' : 'Activar votante'}
      cancelLabel="Cancelar"
      destructive={false}
      isLoading={isLoading}
      loadingText={isDeactivating ? 'Desactivando…' : 'Activando…'}
      onConfirm={() => void run()}
    />
  )
}

export type { ElectorStatusConfirmDialogProps }
