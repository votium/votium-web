export interface ElectionCreatePayloadDTO {
  name: string
  description: string
  /** `YYYY-MM-DD` en UTC */
  startDate: string
  /** `HH:mm:ss` en UTC */
  startTime: string
  /** `YYYY-MM-DD` en UTC */
  endDate: string
  /** `HH:mm:ss` en UTC */
  endTime: string
  blankVoteEnabled: boolean
}

/** Respuesta plana de `POST /api/v1/elections` (sin envelope `data`). */
export interface ElectionCreatedDTO {
  id: string
}

/** Item de `candidacies` dentro de `GET /api/v1/elections/{id}`. */
export interface CandidacyDTO {
  id: string
  positionNumber: number
  imageUrl: string | null
  createdAt: string
  candidate: {
    id: string
    firstName: string
    lastName: string
  }
}

/** Entrada de `statusHistory` dentro de `GET /api/v1/elections/{id}`. */
export interface StatusHistoryEntryDTO {
  /** Clave cruda del estado (p. ej. `CANCELLED`). */
  status: string
  /** ISO-8601. */
  timestamp: string
}

/**
 * Respuesta plana de `GET /api/v1/elections/{id}`. El wizard consume
 * `basic-info`; el detalle de la Tarea 141 consume además `candidacies`,
 * `statusHistory` y `registeredVoters`.
 */
export interface ElectionDetailDTO {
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
  currentStatus: string
  blankVoteEnabled: boolean
  createdAt: string
  candidacies?: CandidacyDTO[]
  statusHistory?: StatusHistoryEntryDTO[]
  registeredVoters?: number
}

/** Body de `POST /api/v1/electors/{id}/has-voted`. */
export interface ElectionParticipationRequestDTO {
  electionId: string
}

/** Respuesta plana de `POST /api/v1/electors/{id}/has-voted`. */
export interface ElectionParticipationDTO {
  electionId: string
  electorId: string
  hasVoted: boolean
}

/** Respuesta plana de `POST /api/v1/elections/{id}/candidacies` (201). */
export interface CandidacyCreatedDTO {
  id: string
  electionId: string
  candidateId: string
  positionNumber: number
  imageUrl: string | null
  createdAt: string
}

/** Item de `data` en `GET /api/v1/elections`. */
export interface ElectionListItemDTO {
  id: string
  name: string
  description: string
  /** Clave cruda del estado (p. ej. `CANCELLED`). */
  currentStatus: string
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  createdAt: string
}

/** Metadatos de paginación del listado de elecciones. */
export interface ElectionsMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Respuesta de `GET /api/v1/elections` (envelope `{ data, meta }`). */
export interface ElectionsListResponse {
  data: ElectionListItemDTO[]
  meta: ElectionsMeta
}

/** Item de `data` en `GET /api/v1/electors/{id}/elections`. */
export interface ElectorElectionHistoryItemDTO {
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
  /** Clave cruda del estado (p. ej. `PUBLISHED`). */
  currentStatus: string
  blankVoteEnabled: boolean
  createdAt: string
  statusHistory?: StatusHistoryEntryDTO[]
  candidacies?: CandidacyDTO[]
  registeredVoters?: number
  hasVoted: boolean
  /** ISO-8601. Fecha y hora de la participación del votante. */
  participationDate?: string | null
}

/** Respuesta de `GET /api/v1/electors/{id}/elections` (envelope). */
export interface ElectorElectionHistoryResponse {
  data: ElectorElectionHistoryItemDTO[]
  meta: ElectionsMeta
}

/** Item plano de `GET /api/v1/electors/me/elections/upcoming`. */
export interface ElectorUpcomingElectionDTO {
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
  /** Clave cruda del estado (el endpoint envía `ACTIVE`). */
  currentStatus: string
  blankVoteEnabled: boolean
  createdAt: string
  participantsCount: number
  registeredVotersCount: number
  participationPercentage: number
  hasVoted: boolean
}

/** Respuesta plana de `GET /api/v1/electors/me/participation`. */
export interface ElectorParticipationSummaryDTO {
  participatedElections: number
  activeElections: number
  participation: number
}

/** Error por fila de `POST /api/v1/elections/{id}/electoral-roll/import`. */
export interface ElectoralRollImportRowErrorDTO {
  row: number
  reason: string
}

/** Respuesta plana de `POST /api/v1/elections/{id}/electoral-roll/import`. */
export interface ElectoralRollImportResponseDTO {
  message: string
  totalRows: number
  registered: number
  alreadyRegistered: number
  notFound: number
  invalidRows: number
  errors?: ElectoralRollImportRowErrorDTO[]
}

/** Fila de `POST /api/v1/elections/{id}/electoral-roll` (selección manual). */
export interface ElectoralRollRegisterRowDTO {
  studentCode: string
  programCode: string
}

/** Body de `POST /api/v1/elections/{id}/electoral-roll`. */
export interface ElectoralRollRegisterPayloadDTO {
  electors: ElectoralRollRegisterRowDTO[]
}

/** Respuesta plana de `GET /api/v1/elections/{id}/electoral-roll` (paso 4). */
export interface ElectoralRollSummaryDTO {
  electionName: string
  registeredVoters: number
}

/** Query params admitidos por `GET …/electoral-roll/electors`. */
export interface ElectoralRollElectorQueryParams {
  studentCode?: string
  programCode?: string
  identification?: string
  page: number
  limit: number
}

/** Respuesta de `GET /api/v1/elections/{id}/candidacies` (envelope, paso 4). */
export interface ElectionCandidaciesListResponse {
  data: CandidacyDTO[]
  meta: ElectionsMeta
}

/** Query params admitidos por `GET /api/v1/elections`. */
export interface ElectionListQueryParams {
  name?: string
  status?: string
  /** `YYYY-MM-DD` — fecha "desde". */
  startDate?: string
  page: number
  limit: number
}

/** Candidatura de `GET /api/v1/elections/{id}/results`. */
export interface ElectionResultsCandidacyDTO {
  candidateId: string
  name: string
  votes: number
}

/**
 * Respuesta plana de `GET /api/v1/elections/{id}/results`. `total` incluye los
 * votos en blanco, que el backend representa como una candidatura más.
 */
export interface ElectionResultsDTO {
  electionId: string
  total: number
  registeredVoters?: number
  electionStatus: string
  candidacies?: ElectionResultsCandidacyDTO[]
}

/** Query params admitidos por `GET /api/v1/electors/{id}/elections`. */
export interface ElectorElectionHistoryQueryParams {
  electionCode?: string
  status?: string
  /** `YYYY-MM-DD` — fecha "desde". */
  startDate?: string
  /** `YYYY-MM-DD` — fecha "hasta". */
  endDate?: string
  page: number
  limit: number
}
