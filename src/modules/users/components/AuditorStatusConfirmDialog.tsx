import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { activateUser, deactivateUser } from '../services'
import type { User } from '../types'

function statusErrorMessage(
  error: ApiError,
  action: 'activate' | 'deactivate',
) {
  if (error.status === 400) return ERROR_MESSAGES.userInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.userRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.userNotFound
  if (error.status === 409) {
    return action === 'activate'
      ? ERROR_MESSAGES.auditorNotActivatable
      : ERROR_MESSAGES.auditorLastActive
  }
  return error.message
}

interface AuditorStatusConfirmDialogProps {
  auditor: User
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AuditorStatusConfirmDialog({
  auditor,
  open,
  onOpenChange,
  onSuccess,
}: AuditorStatusConfirmDialogProps) {
  const isActive = auditor.status === 'ACTIVE'
  const action = isActive ? 'deactivate' : 'activate'
  const fullName = `${auditor.firstName} ${auditor.lastName}`.trim()

  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      if (isActive) {
        await deactivateUser(auditor.id)
      } else {
        await activateUser(auditor.id)
      }
    }, [auditor.id, isActive]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success(isActive ? 'Auditor desactivado' : 'Auditor activado')
        onSuccess()
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(statusErrorMessage(error, action))
      },
    },
  )

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isActive ? 'Desactivar auditor' : 'Activar auditor'}
      description={
        isActive ? (
          <>
            La cuenta de {fullName} no será eliminada: quedará desactivada y no
            podrá iniciar sesión en el portal de gestión.
          </>
        ) : (
          <>
            {fullName} podrá volver a iniciar sesión en el portal de gestión con
            sus credenciales actuales.
          </>
        )
      }
      confirmLabel={isActive ? 'Desactivar auditor' : 'Activar auditor'}
      cancelLabel="Cancelar"
      destructive={false}
      isLoading={isLoading}
      loadingText={isActive ? 'Desactivando…' : 'Activando…'}
      onConfirm={() => void run()}
    />
  )
}

export type { AuditorStatusConfirmDialogProps }
