import { LockKeyhole } from 'lucide-react'
import { Button, Modal } from '@/shared/components/ui'
import type { BallotCandidate } from '../types/voting.types'

interface VoteConfirmationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  electionName: string
  candidate: BallotCandidate | null
  busy: boolean
  onConfirm: () => void
}

export function VoteConfirmationDialog({
  open,
  onOpenChange,
  electionName,
  candidate,
  busy,
  onConfirm,
}: VoteConfirmationDialogProps) {
  if (!candidate) return null

  const position = candidate.position.trim()

  const handleOpenChange = (nextOpen: boolean) => {
    if (busy) return
    onOpenChange(nextOpen)
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Confirma tu voto"
      role="alertdialog"
      size="md"
      closeOnEscape={!busy}
      closeOnBackdrop={!busy}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => handleOpenChange(false)}
            disabled={busy}
            className="w-full sm:w-auto"
          >
            Revisar selección
          </Button>
          <Button
            onClick={onConfirm}
            isLoading={busy}
            loadingText="Emitiendo voto…"
            className="w-full sm:w-auto"
          >
            Confirmar y emitir voto
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-lg border border-neutral-200 p-4">
          <p className="text-xs font-medium text-neutral-500">Elección</p>
          <p className="mt-1 text-sm font-medium break-words text-neutral-900">
            {electionName}
          </p>

          <div className="mt-4 border-t border-neutral-200 pt-4">
            <p className="text-xs font-medium text-neutral-500">Tu selección</p>
            <p className="mt-1 text-base font-semibold break-words text-neutral-900">
              {candidate.name}
            </p>
            {position && (
              <p className="mt-1 text-sm leading-5 break-words text-neutral-600">
                {position}
              </p>
            )}
          </div>
        </div>

        <p className="flex items-start gap-2.5 text-sm leading-6 text-neutral-600">
          <LockKeyhole
            className="mt-1 h-4 w-4 shrink-0 text-neutral-400"
            aria-hidden="true"
          />
          <span>
            Tu voto es secreto y no se puede modificar una vez emitido.
          </span>
        </p>
      </div>
    </Modal>
  )
}

export type { VoteConfirmationDialogProps }
