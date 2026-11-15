// components/BallotPage.tsx
import { useState } from 'react'
import { useParams } from 'react-router-dom' // [ajusta] a tu router
import { useBallot } from '../../modules/voting/hooks/useBallot'
import { useSignatureStatus } from '../../modules/voting/hooks/useSignatureStatus'
import { useVote } from '../../modules/voting/hooks/useVote'
import { loadSession } from '../../modules/voting/lib/vote-storage'
import { hasPendingReport } from '../../modules/voting/lib/report-scheduler'
import { CandidateCard } from '../../modules/voting/components/CandidateCard'
import { useAuth } from '@/shared/hooks/useAuth'

const STEP_TEXT = {
  PREPARING: 'Preparando tu papeleta…',
  SIGNING: 'Validando tu habilitación…',
  WAITING: 'Protegiendo tu anonimato… no cierres esta ventana.',
  CASTING: 'Registrando tu voto…',
} as const

export function BallotPage() {
  const { electionId = '' } = useParams()
  const { user } = useAuth()
  const { ballot, error: ballotError } = useBallot(electionId)
  const status = useSignatureStatus(electionId)
  const { vote, step, busy, error, receipt } = useVote(electionId)
  const [selected, setSelected] = useState<string | null>(null)

  if (ballotError) return <p role="alert">{ballotError}</p>
  if (!ballot || (!status.data && !status.error)) return <p>Cargando…</p>
  if (status.error) return <p role="alert">{status.error + ' (ver consola)'}</p>

  if (receipt) {
    return (
      <section>
        <h1>Voto registrado</h1>
        {receipt.txId && (
          <p>
            Comprobante: <code>{receipt.txId}</code>
          </p>
        )}
        <p>
          Guarda este comprobante. No contiene información sobre tu elección.
        </p>
      </section>
    )
  }

  const state = status.data!.state
  const resumable = loadSession(user?.id ?? '', electionId) !== null

  // Pantallas sin papeleta
  if (state === 'NOT_ELIGIBLE')
    return <p>No estás habilitado para esta elección.</p>
  if (state === 'ELECTION_NOT_ACTIVE')
    return <p>La elección no está abierta.</p>
  if (state === 'ALREADY_VOTED' || state === 'VOTE_REPORTED')
    return <p>Ya votaste en esta elección.</p>
  if (state === 'TOKEN_PENDING') {
    return (
      <p>
        Hay una solicitud en curso. Intenta de nuevo a las{' '}
        {new Date(status.data!.retryAfter!).toLocaleTimeString()}.
      </p>
    )
  }
  if (state === 'SIGNATURE_DELIVERED' && !resumable) {
    return hasPendingReport(user?.id ?? '', electionId) ? (
      <p>Ya votaste. Estamos confirmando tu participación.</p>
    ) : (
      <p>
        Tu papeleta ya fue emitida desde otra sesión. Contacta al administrador.
      </p>
    )
  }

  // Papeleta (estado CAN_REQUEST, o SIGNATURE_DELIVERED con sesión reanudable)
  return (
    <section>
      <h1>{ballot.name}</h1>
      {resumable && (
        <p>
          Tienes un voto en curso. Elige de nuevo tu candidato para continuar.
        </p>
      )}

      <div role="radiogroup" aria-label="Candidatos">
        {ballot.candidates.map((c) => (
          <CandidateCard
            key={c.candidateId}
            candidate={c}
            selected={selected === c.candidateId}
            disabled={busy}
            onSelect={() => setSelected(c.candidateId)}
          />
        ))}
      </div>

      {busy && step !== 'IDLE' && step !== 'DONE' && (
        <p aria-live="polite">{STEP_TEXT[step]}</p>
      )}
      {error && <p role="alert">{error}</p>}

      <button
        disabled={!selected || busy}
        onClick={() => selected && vote(selected)}
      >
        Votar
      </button>
    </section>
  )
}
