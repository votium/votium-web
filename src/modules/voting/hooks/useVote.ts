// hooks/useVote.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { runVote, type VoteStep } from '../lib/vote-flow'
import { errorMessage } from '../lib/errors'
import { useAuth } from '@/shared/hooks/useAuth'

export function useVote(electionId: string) {
  const { user } = useAuth()
  const [step, setStep] = useState<VoteStep | 'IDLE'>('IDLE')
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<{ txId: string } | null>(null)
  const running = useRef(false)

  const busy =
    step === 'PREPARING' ||
    step === 'SIGNING' ||
    step === 'WAITING' ||
    step === 'CASTING'

  // Avisa si intenta cerrar la pestaña mientras el voto está en curso
  useEffect(() => {
    if (!busy) return
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [busy])

  const vote = useCallback(
    async (candidateId: string) => {
      if (running.current) return
      running.current = true
      setError(null)
      try {
        setReceipt(
          await runVote({
            userId: user?.id ?? '',
            electionId,
            candidateId,
            onStep: setStep,
          }),
        )
      } catch (e) {
        setStep('IDLE')
        setError(errorMessage(e))
      } finally {
        running.current = false
      }
    },
    [user?.id],
  )

  return { vote, step, busy, error, receipt }
}
