import type { ApiError } from '@/shared/types/api.types'

export type ElectionStatusKey =
  | 'PENDING'
  | 'FINALIZING'
  | 'SYNC_ERROR'
  | 'CREATED'
  | 'ACTIVE'
  | 'CLOSED'
  | 'PUBLISHED'
  | 'CANCELLED'

export type ElectionStepId =
  'basic-info' | 'candidacies' | 'electoral-roll' | 'review'

export interface ElectionBasicInfo {
  name: string
  description: string
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm` */
  endTime: string
  blankVoteEnabled: boolean
}

/** Candidatura persistida: asocia un candidato con una elección. */
export interface ElectionCandidacy {
  id: string
  candidateId: string
  positionNumber: number
  imageUrl: string | null
  createdAt: Date
}

/** Elección incompleta (`PENDING`): solo se modela lo que usa el wizard. */
export interface ElectionDraft {
  id: string
  currentStatus: ElectionStatusKey
  basicInfo: ElectionBasicInfo
  candidacies: ElectionCandidacy[]
  createdAt: Date
}

/** Borrador del wizard conservado en `sessionStorage` durante la sesión. */
export interface ElectionWizardDraft {
  electionId: string | null
  currentStep: number
  values: ElectionBasicInfo
}

export interface ElectionWizardStep {
  id: ElectionStepId
  title: string
  description: string
}

/** Filtros del listado (`GET /api/v1/elections`). Cadena vacía = sin filtro. */
export interface ElectionFilters {
  name: string
  status: ElectionStatusKey | ''
  /** `YYYY-MM-DD` — fecha "desde". */
  startDate: string
}

/** Elección del listado: solo los campos que consume la tabla. */
export interface ElectionListItem {
  id: string
  name: string
  description: string
  currentStatus: ElectionStatusKey
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  createdAt: Date
}

/** Entrada del historial de cambios de estado. `status` se conserva crudo. */
export interface ElectionStatusHistoryEntry {
  status: string
  timestamp: Date
}

/** Candidatura del detalle: incluye los datos del candidato para navegar. */
export interface ElectionDetailCandidacy {
  id: string
  positionNumber: number
  imageUrl: string | null
  candidate: {
    id: string
    firstName: string
    lastName: string
  }
}

/** Error por fila del import del padrón (`row` + motivo del backend). */
export interface ElectoralRollImportRowError {
  row: number
  reason: string
}

/** Resumen del procesamiento del import del padrón electoral. */
export interface ElectoralRollImportSummary {
  message: string
  totalRows: number
  registered: number
  alreadyRegistered: number
  notFound: number
  invalidRows: number
  errors: ElectoralRollImportRowError[]
}

/** Par código de estudiante/programa enviado al guardar la selección manual. */
export interface ElectoralRollRegisterRow {
  studentCode: string
  programCode: string
}

/** Body del alta manual del padrón (`POST …/electoral-roll`). */
export interface ElectoralRollRegisterPayload {
  electors: ElectoralRollRegisterRow[]
}

/** Resumen del padrón de la elección (`GET …/electoral-roll`, paso 4). */
export interface ElectoralRollSummary {
  electionName: string
  registeredVoters: number
}

/** Participación de un votante en una elección (`POST /electors/{id}/has-voted`). */
export interface ElectionParticipation {
  electionId: string
  electorId: string
  hasVoted: boolean
}

/**
 * Filtros del historial de elecciones del votante
 * (`GET /api/v1/electors/{id}/elections`). Cadena vacía = sin filtro.
 */
export interface ElectorElectionHistoryFilters {
  electionCode: string
  status: ElectionStatusKey | ''
  /** `YYYY-MM-DD` — fecha "desde". */
  startDate: string
  /** `YYYY-MM-DD` — fecha "hasta". */
  endDate: string
}

/**
 * Elección visible para el votante en el listado. No incluye candidaturas ni
 * datos del voto emitido: `hasVoted` solo refleja la participación.
 */
export interface ElectorElectionHistoryItem {
  id: string
  electionCode: string
  name: string
  description: string
  currentStatus: ElectionStatusKey
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  blankVoteEnabled: boolean
  registeredVoters: number
  /** Número de candidaturas si el backend las incluye; `null` si no hay datos. */
  candidaciesCount: number | null
  createdAt: Date
  hasVoted: boolean
  /** Fecha y hora en que el votante registró su participación. */
  participationDate: Date | null
}

/** Categorías de la vista de elecciones del votante. */
export type ElectorElectionCategoryKey =
  'participations' | 'available' | 'finished'

/** Filtros locales aplicados sobre la instantánea ya cargada. */
export interface ElectorElectionsFilters {
  electionCode: string
  /** `YYYY-MM-DD` — fecha "desde". */
  startDate: string
  /** `YYYY-MM-DD` — fecha "hasta". */
  endDate: string
}

/** Estado de carga de una categoría a partir de sus estados contribuyentes. */
export interface ElectorElectionCategoryState {
  key: ElectorElectionCategoryKey
  items: ElectorElectionHistoryItem[]
  isLoading: boolean
  /** Algún estado contribuyente falló o la instantánea no es consistente. */
  isPartial: boolean
  /** Solo se informa cuando fallaron todos los estados de la categoría. */
  error: ApiError | null
}

/** Resultado puro de deduplicar y clasificar la instantánea del votante. */
export interface ElectorElectionClassification {
  participations: ElectorElectionHistoryItem[]
  available: ElectorElectionHistoryItem[]
  finished: ElectorElectionHistoryItem[]
  /** `PENDING`, `CANCELLED` o estados desconocidos sin participación. */
  unclassified: ElectorElectionHistoryItem[]
}

/**
 * Elección activa en la que el votante autenticado puede participar
 * (`GET /api/v1/electors/me/elections/upcoming`).
 */
export interface ElectorUpcomingElection {
  id: string
  electionCode: string
  name: string
  description: string
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  currentStatus: ElectionStatusKey
  blankVoteEnabled: boolean
  createdAt: Date
  participantsCount: number
  registeredVotersCount: number
  participationPercentage: number
  hasVoted: boolean
}

/** Resumen de participación del votante autenticado. */
export interface ElectorParticipationSummary {
  participatedElections: number
  activeElections: number
  participation: number
}

/** Filtros del listado de electores del padrón. Cadena vacía = sin filtro. */
export interface ElectoralRollElectorFilters {
  studentCode: string
  programCode: string
  identification: string
}

/** Candidatura con sus votos y porcentaje sobre el total emitido. */
export interface ElectionCandidacyResult {
  candidateId: string
  name: string
  votes: number
  /** `null` cuando no hay votos emitidos. */
  percentage: number | null
}

/**
 * Resultados de `GET /api/v1/elections/{id}/results`.
 * `totalVotes` incluye los votos en blanco y `eligibleVoters` procede del
 * padrón electoral de la elección.
 */
export interface ElectionResults {
  electionId: string
  totalVotes: number
  electionStatus: ElectionStatusKey
  eligibleVoters: number | null
  participationPercentage: number | null
  candidacies: ElectionCandidacyResult[]
}

/** Elección completa de `GET /api/v1/elections/{id}` (vista de detalle). */
export interface ElectionDetail {
  id: string
  electionCode: string
  name: string
  description: string
  currentStatus: ElectionStatusKey
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  blankVoteEnabled: boolean
  registeredVoters: number
  createdAt: Date
  candidacies: ElectionDetailCandidacy[]
  /** Orden ascendente: del estado más antiguo al actual. */
  statusHistory: ElectionStatusHistoryEntry[]
}
