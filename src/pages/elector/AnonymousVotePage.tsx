import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Button } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { useAnonymousBallot } from '@/modules/anonymous-voting/flow/use-anonymous-ballot'
import {
  getBallot,
  type BallotDTO,
} from '@/modules/anonymous-voting/services/anonymous-voting.api'
import { useBeforeUnloadWhile } from '@/modules/anonymous-voting/flow/use-before-unload'

const MESSAGES: Record<string, string> = {
  idle: 'Obtén tu credencial para poder votar.',
  issuing: 'Preparando tu credencial…',
  'credential-ready':
    'Elige una opción y confirma tu voto. Solo puedes enviarlo una vez.',
  submitting: 'Enviando tu voto. No cierres esta página.',
  receipt: 'Tu voto fue registrado.',
  unknown:
    'No pudimos confirmar si tu voto llegó. Comprobaremos el recibo antes de cualquier otro intento.',
  lost: 'La credencial de este voto ya no está disponible en este navegador. Contacta a la administración de la elección.',
  rejected: 'El servidor rechazó el voto.',
  error: 'Ocurrió un error. Intenta de nuevo más tarde.',
}

export function AnonymousVotePage() {
  const { id = '' } = useParams<{ id: string }>()
  const ballot = useAnonymousBallot(id)
  const [choice, setChoice] = useState<string | null>(null)
  const [election, setElection] = useState<BallotDTO | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false
    getBallot(id)
      .then((data) => {
        if (!cancelled) setElection(data)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useBeforeUnloadWhile(ballot.state.status === 'submitting')

  if (loadError)
    return <Alert variant="error">No se pudo cargar la boleta.</Alert>
  if (!election) return <p role="status">Cargando boleta…</p>

  const { status } = ballot.state
  const canChoose = status === 'credential-ready'

  return (
    <section aria-labelledby="vote-title" className="space-y-4">
      <h1 id="vote-title" className="text-2xl font-semibold">
        {election.election.name}
      </h1>
      <Alert
        variant={
          status === 'receipt'
            ? 'success'
            : status === 'lost' || status === 'rejected' || status === 'error'
              ? 'error'
              : 'info'
        }
      >
        {MESSAGES[status] ?? ''}
      </Alert>

      {status === 'receipt' && ballot.state.ballotId && (
        <p>
          Recibo:{' '}
          <code className="font-mono break-all">{ballot.state.ballotId}</code>
        </p>
      )}

      {(status === 'idle' || status === 'error') && (
        <Button
          onClick={() => void ballot.issueCredential()}
          disabled={ballot.busy}
        >
          Obtener credencial
        </Button>
      )}

      {(canChoose || status === 'unknown') && (
        <fieldset className="space-y-2">
          <legend className="font-medium">Candidaturas</legend>
          {election.candidacies.map((c) => (
            <label key={c.id} className="flex items-center gap-2">
              <input
                type="radio"
                name="candidacy"
                value={c.id}
                checked={choice === c.id}
                onChange={() => setChoice(c.id)}
                disabled={!canChoose}
              />
              {c.candidate.firstName} {c.candidate.lastName}
            </label>
          ))}
          {election.blankVote.enabled && (
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="candidacy"
                value="blank"
                checked={choice === 'blank'}
                onChange={() => setChoice('blank')}
                disabled={!canChoose}
              />
              Voto en blanco
            </label>
          )}
        </fieldset>
      )}

      {canChoose && (
        <Button
          disabled={!choice || ballot.busy}
          onClick={() => choice && void ballot.submitVote(choice)}
        >
          Confirmar voto
        </Button>
      )}

      {status === 'unknown' && (
        <Button
          variant="secondary"
          onClick={() => choice && void ballot.submitVote(choice)}
          disabled={!choice || ballot.busy}
        >
          Comprobar y reintentar una vez
        </Button>
      )}

      <p>
        <Link to={ROUTES.protected.elector.index} className="underline">
          Volver al portal
        </Link>
      </p>
    </section>
  )
}
