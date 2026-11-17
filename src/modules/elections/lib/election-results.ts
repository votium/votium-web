import type {
  ElectionCandidacyResult,
  ElectionResultsCandidacyDTO,
} from '../types'

const countFormatter = new Intl.NumberFormat('es-ES')
const percentageFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** Normaliza un conteo del backend: finito y no negativo. */
export function toNonNegativeCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0
  }
  return Math.trunc(value)
}

/** `(votes / total) * 100`, con `null` cuando no hay votos emitidos. */
export function calculatePercentage(
  votes: number,
  total: number,
): number | null {
  if (!Number.isFinite(votes) || !Number.isFinite(total) || total <= 0) {
    return null
  }
  return (votes / total) * 100
}

/** Participación sobre el padrón; `null` si el padrón no es utilizable. */
export function calculateParticipationPercentage(
  totalVotes: number,
  eligibleVoters: number | null,
): number | null {
  if (
    eligibleVoters === null ||
    !Number.isFinite(eligibleVoters) ||
    eligibleVoters <= 0 ||
    !Number.isFinite(totalVotes)
  ) {
    return null
  }
  return (totalVotes / eligibleVoters) * 100
}

/** Resuelve el padrón del endpoint de resultados. */
export function toEligibleVoters(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return Math.trunc(value)
}

/** Convierte candidaturas del DTO en resultados con porcentaje calculado. */
export function toCandidacyResults(
  candidacies: ElectionResultsCandidacyDTO[] | undefined,
  totalVotes: number,
): ElectionCandidacyResult[] {
  if (!candidacies) return []
  return candidacies.map((candidacy) => {
    const votes = toNonNegativeCount(candidacy.votes)
    return {
      candidateId: candidacy.candidateId,
      name: candidacy.name?.trim() || 'Candidatura sin nombre',
      votes,
      percentage: calculatePercentage(votes, totalVotes),
    }
  })
}

/** Orden estable de mayor a menor por votos; comparten gráfica y tabla. */
export function sortCandidaciesByVotes(
  candidacies: ElectionCandidacyResult[],
): ElectionCandidacyResult[] {
  return candidacies
    .map((candidacy, index) => ({ candidacy, index }))
    .sort((a, b) => b.candidacy.votes - a.candidacy.votes || a.index - b.index)
    .map(({ candidacy }) => candidacy)
}

/**
 * Candidatura con la mayor votación, solo si el primer lugar es único y tiene
 * votos. Se usa para la etiqueta discreta «Mayor votación».
 */
export function getUniqueTopCandidacy(
  candidacies: ElectionCandidacyResult[],
): ElectionCandidacyResult | null {
  const sorted = sortCandidaciesByVotes(candidacies)
  const top = sorted[0]
  if (!top || top.votes <= 0) return null

  const isTie = sorted[1]?.votes === top.votes
  return isTie ? null : top
}

/** Iniciales para el avatar neutral de la tabla (máximo dos letras). */
export function getCandidacyInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)

  if (words.length === 0) return '—'
  if (words.length === 1) {
    return words[0].slice(0, 2).toLocaleUpperCase('es-ES')
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase(
    'es-ES',
  )
}

export function formatResultCount(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return countFormatter.format(value)
}

export function formatResultPercentage(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return `${percentageFormatter.format(value)} %`
}
