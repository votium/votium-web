import { useCallback } from 'react'
import { ConfirmDialog, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import {
  ELECTION_LIFECYCLE_CONFIRMATIONS,
  type ElectionLifecycleAction,
} from '../election.constants'
import {
  cancelElection,
  closeElection,
  publishElection,
  startElection,
} from '../services'
import type { ElectionDetail } from '../types'

type LifecycleKey = ElectionLifecycleAction['key']

const ELECTION_LIFECYCLE_ERROR_MESSAGES: Record<string, string> = {}

const TRANSITIONS: Record<
  LifecycleKey,
  (id: string) => Promise<ElectionDetail>
> = {
  start: startElection,
  close: closeElection,
  publish: publishElection,
  cancel: cancelElection,
}

function lifecycleErrorMessage(error: ApiError): string {
  if (error.code) {
    const mapped = ELECTION_LIFECYCLE_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 409) return ERROR_MESSAGES.electionInvalidState
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.electionRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

interface ElectionLifecycleConfirmDialogProps {
  election: ElectionDetail
  action: LifecycleKey
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Recibe la elección devuelta por la transición (solo escalares). */
  onSuccess: (election: ElectionDetail) => void
  /** El estado real cambió en el backend (409/404): re-sincronizar la vista. */
  onConflict: () => void
}

export function ElectionLifecycleConfirmDialog({
  election,
  action,
  open,
  onOpenChange,
  onSuccess,
  onConflict,
}: ElectionLifecycleConfirmDialogProps) {
  const copy = ELECTION_LIFECYCLE_CONFIRMATIONS[action]
  const transition = TRANSITIONS[action]

  const { run, isLoading } = useAsyncAction(
    useCallback(() => transition(election.id), [transition, election.id]),
    {
      onSuccess: (updated) => {
        onOpenChange(false)
        notify.success(copy.successMessage)
        onSuccess(updated)
      },
      onError: (error) => {
        onOpenChange(false)
        notify.error(lifecycleErrorMessage(error))
        if (error.status === 409 || error.status === 404) onConflict()
      },
    },
  )

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.confirmLabel}
      cancelLabel="Cancelar"
      destructive={copy.destructive}
      isLoading={isLoading}
      loadingText={copy.loadingText}
      onConfirm={() => void run()}
    />
  )
}

export type { ElectionLifecycleConfirmDialogProps }
