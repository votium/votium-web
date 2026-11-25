import { ShieldCheck } from 'lucide-react'
import { Modal, Spinner } from '@/shared/components/ui'
import { VOTE_STEP_TEXT, type ActiveVoteStep } from './vote.constants'

interface VoteNavigationBlockedDialogProps {
  open: boolean
  step: ActiveVoteStep | null
}

const noop = () => {}

export function VoteNavigationBlockedDialog({
  open,
  step,
}: VoteNavigationBlockedDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={noop}
      title="Tu voto se está procesando"
      description="No puedes salir mientras estamos registrando tu voto."
      role="alertdialog"
      size="sm"
      closeOnEscape={false}
      closeOnBackdrop={false}
      showCloseButton={false}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <span
          aria-hidden="true"
          className="bg-primary-50 text-primary-600 flex h-12 w-12 items-center justify-center rounded-full"
        >
          <ShieldCheck className="h-6 w-6" strokeWidth={1.5} />
        </span>
        <p
          role="status"
          aria-live="polite"
          className="text-primary-700 inline-flex items-center gap-2 rounded-full bg-neutral-50 px-4 py-2 text-sm font-medium"
        >
          <Spinner size="sm" />
          {step
            ? VOTE_STEP_TEXT[step]
            : 'Espera un momento, esto puede tardar unos segundos.'}
        </p>
      </div>
    </Modal>
  )
}

export type { VoteNavigationBlockedDialogProps }
