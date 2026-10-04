import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { activateUser, deactivateUser } from '../services'
import type { User } from '../types'

function statusErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.userInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.userRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.userNotFound
  if (error.status === 409) return ERROR_MESSAGES.userSelfDisable
  return error.message
}

interface UserStatusConfirmDialogProps {
  user: User
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function UserStatusConfirmDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: UserStatusConfirmDialogProps) {
  const isActive = user.status === 'ACTIVE'
  const fullName = `${user.firstName} ${user.lastName}`.trim()

  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      if (isActive) {
        await deactivateUser(user.id)
      } else {
        await activateUser(user.id)
      }
    }, [user.id, isActive]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success(isActive ? 'Usuario desactivado' : 'Usuario activado')
        onSuccess()
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(statusErrorMessage(error))
      },
    },
  )

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isActive ? 'Desactivar usuario' : 'Activar usuario'}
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
      confirmLabel={isActive ? 'Desactivar usuario' : 'Activar usuario'}
      cancelLabel="Cancelar"
      destructive={false}
      isLoading={isLoading}
      loadingText={isActive ? 'Desactivando…' : 'Activando…'}
      onConfirm={() => void run()}
    />
  )
}

export type { UserStatusConfirmDialogProps }
