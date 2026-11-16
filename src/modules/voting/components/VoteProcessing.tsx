import { useEffect, useId, useRef } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Spinner } from '@/shared/components/ui'
import { VOTE_STEP_TEXT, type ActiveVoteStep } from './vote.constants'

interface VoteProcessingProps {
  step: ActiveVoteStep
}

export function VoteProcessing({ step }: VoteProcessingProps) {
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section
      aria-labelledby={titleId}
      aria-busy="true"
      className="rounded-2xl border border-neutral-200 bg-white px-6 py-10 text-center sm:px-10"
    >
      <span
        aria-hidden="true"
        className="bg-primary-50 text-primary-600 mx-auto flex h-14 w-14 items-center justify-center rounded-full"
      >
        <ShieldCheck className="h-7 w-7" strokeWidth={1.5} />
      </span>

      <h1
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="mt-5 text-xl font-semibold text-neutral-900 focus:outline-none sm:text-2xl"
      >
        Procesando tu voto
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-600">
        Estamos procesando tu solicitud. No cierres esta ventana.
      </p>

      <p
        role="status"
        aria-live="polite"
        className="text-primary-700 mt-6 inline-flex items-center gap-2 rounded-full bg-neutral-50 px-4 py-2 text-sm font-medium"
      >
        <Spinner size="sm" />
        {VOTE_STEP_TEXT[step]}
      </p>
    </section>
  )
}

export type { VoteProcessingProps }
