import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { disableUser } from '../services'
import type { User } from '../types'

const AUDITOR_STATUS_ERROR_MESSAGES: Record<string, string> = {}

function auditorStatusErrorMessage(error: ApiError): string {
  if (error.code) {
    const mapped = AUDITOR_STATUS_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 409) return ERROR_MESSAGES.auditorLastActive
  if (error.status === 403) return ERROR_MESSAGES.userRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.userNotFound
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
  const { run, isLoading } = useAsyncAction(
    useCallback(async () => {
      await disableUser(auditor.id)
    }, [auditor.id]),
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success('Auditor desactivado')
        onSuccess()
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(auditorStatusErrorMessage(error))
      },
    },
  )

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Desactivar auditor"
      description={`La cuenta de ${auditor.firstName} ${auditor.lastName} no será eliminada: quedará desactivada y no podrá iniciar sesión en el portal de gestión.`}
      confirmLabel="Desactivar auditor"
      cancelLabel="Cancelar"
      destructive={false}
      isLoading={isLoading}
      loadingText="Desactivando…"
      onConfirm={() => void run()}
    />
  )
}

export type { AuditorStatusConfirmDialogProps }
