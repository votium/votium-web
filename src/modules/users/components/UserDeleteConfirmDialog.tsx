import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { deleteUser } from '../services'
import type { User } from '../types'

function deleteErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.userInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.userRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.userNotFound
  return error.message
}

interface UserDeleteConfirmDialogProps {
  user: User
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function UserDeleteConfirmDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: UserDeleteConfirmDialogProps) {
  const fullName = `${user.firstName} ${user.lastName}`.trim()

  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      await deleteUser(user.id)
    }, [user.id]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success('Usuario eliminado')
        onSuccess()
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(deleteErrorMessage(error))
      },
    },
  )

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Eliminar usuario"
      description={
        <>
          Esta acción es permanente y no se puede deshacer. La cuenta de{' '}
          {fullName} y todos sus datos serán eliminados del sistema. Si solo
          quieres impedir su acceso, desactívalo en lugar de eliminarlo.
        </>
      }
      confirmLabel="Eliminar usuario"
      cancelLabel="Cancelar"
      destructive
      isLoading={isLoading}
      loadingText="Eliminando…"
      onConfirm={() => void run()}
    />
  )
}

export type { UserDeleteConfirmDialogProps }
