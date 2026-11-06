import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button } from '@/shared/components/ui'
import { useAnonymousBallot } from '@/modules/anonymous-voting/flow/use-anonymous-ballot'
import {
  getBallot,
  type BallotDTO,
} from '@/modules/anonymous-voting/services/anonymous-voting.api'

// Educational stepper. It shows the public values of each step. It never shows the Schnorr secret x
// or the blinding factor r: those never leave the crypto modules (checked by a test).
export function AnonymousVoteLabPage() {
  const { id = '' } = useParams<{ id: string }>()
  const ballot = useAnonymousBallot(id)
  const [election, setElection] = useState<BallotDTO | null>(null)
  const [choice, setChoice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getBallot(id).then((data) => {
      if (!cancelled) setElection(data)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <section aria-labelledby="lab-title" className="space-y-4">
      <h1 id="lab-title" className="text-2xl font-semibold">
        Laboratorio de votación anónima
      </h1>
      <Alert variant="info">
        Modo educativo. Los valores mostrados son públicos o se envían al
        servidor.
      </Alert>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => void ballot.issueCredential()}
          disabled={ballot.busy}
        >
          1-6. Emitir credencial
        </Button>
        {election && ballot.state.status === 'credential-ready' && (
          <>
            <select
              aria-label="Opción"
              value={choice ?? ''}
              onChange={(e) => setChoice(e.target.value)}
              className="rounded border px-2"
            >
              <option value="">Elige una opción</option>
              {election.candidacies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.candidate.firstName} {c.candidate.lastName}
                </option>
              ))}
              {election.blankVote.enabled && (
                <option value="blank">Voto en blanco</option>
              )}
            </select>
            <Button
              disabled={!choice || ballot.busy}
              onClick={() => choice && void ballot.submitVote(choice)}
            >
              7-8. Enviar voto
            </Button>
          </>
        )}
      </div>

      <p role="status">Estado: {ballot.state.status}</p>

      <ol className="space-y-2">
        {ballot.trace.map((step, index) => (
          <li key={`${step.id}-${index}`} className="rounded border p-3">
            <h2 className="font-medium">{step.label}</h2>
            <dl className="mt-1 space-y-1 font-mono text-xs break-all">
              {Object.entries(step.values).map(([name, value]) => (
                <div key={name}>
                  <dt className="inline font-semibold">{name}: </dt>
                  <dd className="inline">{value}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </section>
  )
}
