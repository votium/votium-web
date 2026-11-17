import { useId } from 'react'
import { Card, EmptyState, Note } from '@/shared/components/ui'
import type { ElectionResults } from '../types'
import { ElectionResultsChart } from './ElectionResultsChart'
import { ElectionResultsSummary } from './ElectionResultsSummary'
import { ElectionResultsTable } from './ElectionResultsTable'

interface SectionHeadingProps {
  id: string
  title: string
  description: string
}

function SectionHeading({ id, title, description }: SectionHeadingProps) {
  return (
    <div>
      <h2 id={id} className="text-lg font-semibold text-neutral-900">
        {title}
      </h2>
      <p className="mt-1 text-sm text-neutral-600">{description}</p>
    </div>
  )
}

interface ElectionResultsSectionProps {
  results: ElectionResults
  summaryHeading?: string
}

/**
 * Presentación completa de resultados: métricas, gráfica principal, tabla
 * equivalente y nota de transparencia.
 */
export function ElectionResultsSection({
  results,
  summaryHeading,
}: ElectionResultsSectionProps) {
  const chartTitleId = useId()
  const tableTitleId = useId()
  const hasCandidacies = results.candidacies.length > 0

  return (
    <div className="space-y-8">
      <ElectionResultsSummary results={results} heading={summaryHeading} />

      {results.totalVotes === 0 && hasCandidacies && (
        <Note variant="info" title="Sin votos emitidos">
          No se registraron votos en este proceso. Los porcentajes por
          candidatura no se calculan cuando el total de votos es cero.
        </Note>
      )}

      {!hasCandidacies ? (
        <EmptyState
          title="Sin candidaturas registradas"
          description="Esta elección no tiene candidaturas asociadas, por lo que no hay una distribución de votos que mostrar."
        />
      ) : (
        <>
          <section aria-labelledby={chartTitleId} className="min-w-0 space-y-4">
            <SectionHeading
              id={chartTitleId}
              title="Distribución de votos"
              description="Comparación de votos obtenidos por candidatura."
            />
            <Card className="overflow-hidden shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5 sm:px-6">
                <p className="text-sm font-medium text-neutral-700">
                  Votos por candidatura
                </p>
                <p className="text-xs text-neutral-600">
                  Ordenado de mayor a menor
                </p>
              </div>
              <div className="px-3 pt-3 pb-4 sm:px-5 sm:pt-4 sm:pb-5">
                <ElectionResultsChart candidacies={results.candidacies} />
              </div>
            </Card>
          </section>

          <section aria-labelledby={tableTitleId} className="min-w-0 space-y-4">
            <SectionHeading
              id={tableTitleId}
              title="Detalle por candidatura"
              description="Cifras exactas y porcentaje sobre el total de votos emitidos."
            />
            <Card className="overflow-hidden shadow-sm">
              <ElectionResultsTable
                candidacies={results.candidacies}
                caption="Votos y porcentaje por candidatura"
              />
            </Card>
          </section>
        </>
      )}

      <Note variant="info" title="Nota de transparencia">
        Los resultados corresponden al proceso electoral seleccionado y se
        muestran una vez publicados oficialmente. La información se presenta de
        forma agregada y no permite identificar el voto individual.
      </Note>
    </div>
  )
}

export type { ElectionResultsSectionProps }
