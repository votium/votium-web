import { useId } from 'react'
import { ArrowRight } from 'lucide-react'
import { Alert, Button, EmptyState, Note } from '@/shared/components/ui'
import { CandidateCard } from './CandidateCard'
import type { BallotCandidate } from '../types/voting.types'

interface BallotSelectionProps {
  candidates: BallotCandidate[]
  selected: string | null
  disabled: boolean
  resumable: boolean
  error: string | null
  onSelect: (candidateId: string) => void
  onContinue: () => void
}

export function BallotSelection({
  candidates,
  selected,
  disabled,
  resumable,
  error,
  onSelect,
  onContinue,
}: BallotSelectionProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="space-y-6">
      <h1 id={titleId} className="sr-only">
        Selecciona tu candidato
      </h1>

      {resumable && (
        <Note variant="info" title="Tienes un voto en curso">
          Elige de nuevo tu candidato para continuar con la emisión.
        </Note>
      )}

      {error && (
        <Alert variant="error" title="No se pudo procesar tu voto">
          {error}
        </Alert>
      )}

      {candidates.length === 0 ? (
        <EmptyState
          title="Esta elección no tiene candidaturas disponibles"
          description="No hay opciones para seleccionar en este momento."
        />
      ) : (
        <>
          <div
            role="radiogroup"
            aria-label="Candidaturas"
            className="flex flex-wrap justify-center gap-4"
          >
            {candidates.map((candidate) => (
              <CandidateCard
                key={candidate.candidateId}
                candidate={candidate}
                selected={selected === candidate.candidateId}
                disabled={disabled}
                onSelect={() => onSelect(candidate.candidateId)}
              />
            ))}
          </div>

          <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
            {!selected && (
              <p className="text-sm text-neutral-500">
                Selecciona una candidatura para continuar.
              </p>
            )}
            <Button
              size="lg"
              disabled={!selected || disabled}
              onClick={onContinue}
              icon={<ArrowRight />}
              className="w-full sm:w-auto"
            >
              Continuar con mi voto
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

export type { BallotSelectionProps }
