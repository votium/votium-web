import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert } from '@/shared/components/ui'
import {
  getResults,
  type ResultsDTO,
} from '@/modules/anonymous-voting/services/anonymous-voting.api'

type Loaded =
  | { kind: 'loading' }
  | { kind: 'not-yet' }
  | { kind: 'error' }
  | { kind: 'ready'; data: ResultsDTO }

export function AnonymousResultsPage() {
  const { id = '' } = useParams<{ id: string }>()
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    getResults(id)
      .then((data) => {
        if (!cancelled) setLoaded({ kind: 'ready', data })
      })
      .catch((e: unknown) => {
        if (cancelled) return
        const status = (e as { status?: number }).status
        setLoaded(status === 409 ? { kind: 'not-yet' } : { kind: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loaded.kind === 'loading')
    return <p role="status">Cargando resultados…</p>
  if (loaded.kind === 'not-yet') {
    return (
      <Alert variant="info">
        Los resultados se publicarán al terminar la elección.
      </Alert>
    )
  }
  if (loaded.kind === 'error')
    return <Alert variant="error">No se pudieron cargar los resultados.</Alert>

  const { data } = loaded
  return (
    <section aria-labelledby="results-title" className="space-y-4">
      <h1 id="results-title" className="text-2xl font-semibold">
        Resultados
      </h1>
      <p>Total de votos: {data.totalVotes}</p>
      <table className="w-full text-left">
        <thead>
          <tr>
            <th scope="col">Candidatura</th>
            <th scope="col">Votos</th>
          </tr>
        </thead>
        <tbody>
          {data.candidacies.map((c) => (
            <tr key={c.candidacyId}>
              <td className="font-mono text-xs">{c.candidacyId}</td>
              <td>{c.votes}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Votos en blanco</th>
            <td>{data.blankVotes}</td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}
