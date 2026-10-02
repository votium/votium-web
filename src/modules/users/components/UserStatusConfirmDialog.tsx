import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { deactivateUser } from '../services'
import type { User } from '../types'

const USER_STATUS_ERROR_MESSAGES: Record<string, string> = {}

function disableErrorMessage(error: ApiError): string {
  if (error.code) {
    const mapped = USER_STATUS_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 409) return ERROR_MESSAGES.userSelfDisable
  if (error.status === 403) return ERROR_MESSAGES.userRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.userNotFound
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
  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      await deactivateUser(user.id)
    }, [user.id]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success('Usuario desactivado')
        onSuccess()
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(disableErrorMessage(error))
      },
    },
  )

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Desactivar usuario"
      description={`La cuenta de ${user.firstName} ${user.lastName} no será eliminada: quedará desactivada y no podrá iniciar sesión en el portal de gestión. Podrás reactivarla cuando exista esa funcionalidad.`}
      confirmLabel="Desactivar usuario"
      cancelLabel="Cancelar"
      destructive={false}
      isLoading={isLoading}
      loadingText="Desactivando…"
      onConfirm={() => void run()}
    />
  )
}

export type { UserStatusConfirmDialogProps }
