import {
  calculateParticipationPercentage,
  toCandidacyResults,
  toEligibleVoters,
  toNonNegativeCount,
} from '../lib/election-results'
import { toLocalDateTimeParts } from '../lib/election-date-time'
import type { ElectionBasicInfoFormData } from '../schemas'
import type {
  CandidacyDTO,
  ElectionBasicInfo,
  ElectionCandidaciesListResponse,
  ElectionCandidacy,
  ElectionCreatedDTO,
  ElectionCreatePayloadDTO,
  ElectionDetail,
  ElectionDetailCandidacy,
  ElectionDetailDTO,
  ElectionDraft,
  ElectionListItem,
  ElectionListItemDTO,
  ElectionParticipation,
  ElectionParticipationDTO,
  ElectionResults,
  ElectionResultsDTO,
  ElectionsListResponse,
  ElectionStatusHistoryEntry,
  ElectorElectionHistoryItem,
  ElectorElectionHistoryItemDTO,
  ElectorElectionHistoryResponse,
  ElectionStatusKey,
  ElectorParticipationSummary,
  ElectorParticipationSummaryDTO,
  ElectorUpcomingElection,
  ElectorUpcomingElectionDTO,
  ElectoralRollImportResponseDTO,
  ElectoralRollImportSummary,
  ElectoralRollRegisterPayloadDTO,
  ElectoralRollRegisterRow,
  ElectoralRollSummary,
  ElectoralRollSummaryDTO,
  StatusHistoryEntryDTO,
} from '../types'

const ELECTION_STATUS_KEYS: readonly ElectionStatusKey[] = [
  'PENDING',
  'FINALIZING',
  'SYNC_ERROR',
  'CREATED',
  'ACTIVE',
  'CLOSED',
  'PUBLISHED',
  'CANCELLED',
]

/**
 * Alias tolerados porque el backend envía variantes de escritura
 * (mismo precedente que `ACTIVED` en `dashboard.mapper.ts`).
 */
const ELECTION_STATUS_ALIASES: Record<string, ElectionStatusKey> = {
  CANCELED: 'CANCELLED',
}

/** Resuelve alias sin normalizar valores desconocidos. */
function resolveStatusAlias(value: string): string {
  return ELECTION_STATUS_ALIASES[value] ?? value
}

/** Resultado del listado paginado de elecciones. */
export interface ElectionListResult {
  elections: ElectionListItem[]
  total: number
  totalPages: number
}

/** Resultado del listado de candidaturas de la elección (paso 4). */
export interface ElectionCandidaciesListResult {
  candidacies: ElectionDetailCandidacy[]
  total: number
  totalPages: number
}

/** Resultado del historial de elecciones del votante. */
export interface ElectorElectionHistoryListResult {
  elections: ElectorElectionHistoryItem[]
  total: number
  totalPages: number
}

/** `HH:mm:ss` → `HH:mm` (valor del input nativo de hora). */
export function toFormTime(value: string | undefined): string {
  if (!value) return ''
  const [hours, minutes] = value.split(':')
  if (!hours || !minutes) return ''
  return `${hours}:${minutes}`
}

/** `HH:mm` (o `HH:mm:ss`) → `HH:mm:ss` (formato que exige el backend). */
export function toApiTime(value: string): string {
  const [hours, minutes] = value.split(':')
  if (!hours || !minutes) return value
  return `${hours}:${minutes}:00`
}

/** `YYYY-MM-DD` + `HH:mm[:ss]` en hora local → componentes de fecha/hora en UTC. */
function toUtcDateTime(
  date: string,
  time: string,
): {
  date: string
  time: string
} {
  const parsed = new Date(`${date}T${toApiTime(time)}`)
  if (Number.isNaN(parsed.getTime())) {
    return { date, time: toApiTime(time) }
  }
  const pad = (value: number) => String(value).padStart(2, '0')
  return {
    date: `${parsed.getUTCFullYear()}-${pad(parsed.getUTCMonth() + 1)}-${pad(parsed.getUTCDate())}`,
    time: `${pad(parsed.getUTCHours())}:${pad(parsed.getUTCMinutes())}:${pad(parsed.getUTCSeconds())}`,
  }
}

export const electionMapper = {
  toStatusKey(value: string | undefined): ElectionStatusKey {
    const resolved = resolveStatusAlias(value ?? '')
    return ELECTION_STATUS_KEYS.includes(resolved as ElectionStatusKey)
      ? (resolved as ElectionStatusKey)
      : 'PENDING'
  },
  toCreatedId(dto: ElectionCreatedDTO): string {
    return dto.id
  },
  /** Item del listado: las fechas de período se conservan como string. */
  toListItem(dto: ElectionListItemDTO): ElectionListItem {
    return {
      id: dto.id,
      name: dto.name,
      description: dto.description,
      currentStatus: electionMapper.toStatusKey(dto.currentStatus),
      startDate: dto.startDate,
      startTime: dto.startTime,
      endDate: dto.endDate,
      endTime: dto.endTime,
      createdAt: new Date(dto.createdAt),
    }
  },
  /** Desenvuelve `{ data, meta }` → dominio + metadatos de paginación. */
  toListResult(response: ElectionsListResponse): ElectionListResult {
    return {
      elections: response.data.map(electionMapper.toListItem),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
  /** `candidacies` del detalle (defensivo si el campo aún no viene). */
  toCandidacies(dtos: CandidacyDTO[] | undefined): ElectionCandidacy[] {
    if (!dtos) return []
    return dtos.map((dto) => ({
      id: dto.id,
      candidateId: dto.candidate.id,
      positionNumber: dto.positionNumber,
      imageUrl: dto.imageUrl ?? null,
      createdAt: new Date(dto.createdAt),
    }))
  },
  toDraft(dto: ElectionDetailDTO): ElectionDraft {
    // El backend guarda en UTC; el formulario trabaja en hora local.
    const start = toLocalDateTimeParts(dto.startDate, dto.startTime)
    const end = toLocalDateTimeParts(dto.endDate, dto.endTime)
    return {
      id: dto.id,
      currentStatus: electionMapper.toStatusKey(dto.currentStatus),
      basicInfo: {
        name: dto.name,
        description: dto.description,
        startDate: start.date,
        startTime: start.time,
        endDate: end.date,
        endTime: end.time,
        blankVoteEnabled: dto.blankVoteEnabled,
      },
      candidacies: electionMapper.toCandidacies(dto.candidacies),
      createdAt: new Date(dto.createdAt),
    }
  },
  /** `candidacies` del detalle con los datos del candidato (defensivo). */
  toDetailCandidacies(
    dtos: CandidacyDTO[] | undefined,
  ): ElectionDetailCandidacy[] {
    if (!dtos) return []
    return dtos.map((dto) => ({
      id: dto.id,
      positionNumber: dto.positionNumber,
      imageUrl: dto.imageUrl ?? null,
      candidate: {
        id: dto.candidate.id,
        firstName: dto.candidate.firstName,
        lastName: dto.candidate.lastName,
      },
    }))
  },
  /**
   * `statusHistory` ordenado de forma ascendente (más antiguo → actual).
   * Se resuelven alias (p. ej. `CANCELED`) para que el badge encuentre la
   * clave; valores desconocidos se conservan crudos.
   */
  toStatusHistory(
    dtos: StatusHistoryEntryDTO[] | undefined,
  ): ElectionStatusHistoryEntry[] {
    if (!dtos) return []
    return dtos
      .map((dto) => ({
        status: resolveStatusAlias(dto.status),
        timestamp: new Date(dto.timestamp),
      }))
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
  },
  /** Participación del votante en la elección (`POST /electors/{id}/has-voted`). */
  toParticipation(dto: ElectionParticipationDTO): ElectionParticipation {
    return {
      electionId: dto.electionId,
      electorId: dto.electorId,
      hasVoted: dto.hasVoted,
    }
  },
  /**
   * Item del historial de elecciones del votante. Deliberadamente no mapea
   * `candidacies` ni el contenido del voto: solo la participación.
   */
  toHistoryItem(
    dto: ElectorElectionHistoryItemDTO,
  ): ElectorElectionHistoryItem {
    return {
      id: dto.id,
      electionCode: dto.electionCode,
      name: dto.name,
      description: dto.description,
      currentStatus: electionMapper.toStatusKey(dto.currentStatus),
      startDate: dto.startDate,
      startTime: dto.startTime,
      endDate: dto.endDate,
      endTime: dto.endTime,
      blankVoteEnabled: dto.blankVoteEnabled,
      registeredVoters: dto.registeredVoters ?? 0,
      candidaciesCount: dto.candidacies ? dto.candidacies.length : null,
      createdAt: new Date(dto.createdAt),
      hasVoted: dto.hasVoted,
      participationDate: dto.participationDate
        ? new Date(dto.participationDate)
        : null,
    }
  },
  /** Desenvuelve el historial paginado `{ data, meta }` del votante. */
  toHistoryListResult(
    response: ElectorElectionHistoryResponse,
  ): ElectorElectionHistoryListResult {
    return {
      elections: response.data.map(electionMapper.toHistoryItem),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
  /** Elección activa del votante: defensivo en campos opcionales del backend. */
  toElectorUpcomingElection(
    dto: ElectorUpcomingElectionDTO,
  ): ElectorUpcomingElection {
    return {
      id: dto.id,
      electionCode: dto.electionCode ?? '',
      name: dto.name,
      description: dto.description ?? '',
      currentStatus: electionMapper.toStatusKey(dto.currentStatus),
      startDate: dto.startDate,
      startTime: dto.startTime,
      endDate: dto.endDate,
      endTime: dto.endTime,
      blankVoteEnabled: dto.blankVoteEnabled ?? false,
      createdAt: new Date(dto.createdAt),
      participantsCount: dto.participantsCount ?? 0,
      registeredVotersCount: dto.registeredVotersCount ?? 0,
      participationPercentage: dto.participationPercentage ?? 0,
      hasVoted: dto.hasVoted ?? false,
    }
  },
  toElectorUpcomingElectionList(
    dtos: ElectorUpcomingElectionDTO[],
  ): ElectorUpcomingElection[] {
    return dtos.map(electionMapper.toElectorUpcomingElection)
  },
  toElectorParticipationSummary(
    dto: ElectorParticipationSummaryDTO,
  ): ElectorParticipationSummary {
    return {
      participatedElections: dto.participatedElections ?? 0,
      activeElections: dto.activeElections ?? 0,
      participation: dto.participation ?? 0,
    }
  },
  /** Detalle completo de la vista (`GET /{id}`). Defensivo en campos opcionales. */
  toDetailDomain(dto: ElectionDetailDTO): ElectionDetail {
    return {
      id: dto.id,
      electionCode: dto.electionCode ?? '',
      name: dto.name,
      description: dto.description,
      currentStatus: electionMapper.toStatusKey(dto.currentStatus),
      startDate: dto.startDate,
      startTime: dto.startTime,
      endDate: dto.endDate,
      endTime: dto.endTime,
      blankVoteEnabled: dto.blankVoteEnabled,
      registeredVoters: dto.registeredVoters ?? 0,
      createdAt: new Date(dto.createdAt),
      candidacies: electionMapper.toDetailCandidacies(dto.candidacies),
      statusHistory: electionMapper.toStatusHistory(dto.statusHistory),
    }
  },
  /** Valores de `defaultValues` del formulario a partir del dominio. */
  toBasicInfoValues(basicInfo: ElectionBasicInfo): ElectionBasicInfoFormData {
    return {
      name: basicInfo.name,
      description: basicInfo.description,
      startDate: basicInfo.startDate,
      startTime: basicInfo.startTime,
      endDate: basicInfo.endDate,
      endTime: basicInfo.endTime,
      blankVoteEnabled: basicInfo.blankVoteEnabled,
    }
  },
  toCreatePayload(values: ElectionBasicInfoFormData): ElectionCreatePayloadDTO {
    const start = toUtcDateTime(values.startDate, values.startTime)
    const end = toUtcDateTime(values.endDate, values.endTime)
    return {
      name: values.name.trim(),
      description: values.description.trim(),
      startDate: start.date,
      startTime: start.time,
      endDate: end.date,
      endTime: end.time,
      blankVoteEnabled: values.blankVoteEnabled,
    }
  },
  /** Resumen del import del padrón (`errors` defensivo si no viene). */
  toElectoralRollImportSummary(
    dto: ElectoralRollImportResponseDTO,
  ): ElectoralRollImportSummary {
    return {
      message: dto.message,
      totalRows: dto.totalRows,
      registered: dto.registered,
      alreadyRegistered: dto.alreadyRegistered,
      notFound: dto.notFound,
      invalidRows: dto.invalidRows,
      errors: (dto.errors ?? []).map((error) => ({
        row: error.row,
        reason: error.reason,
      })),
    }
  },
  /** Body del alta manual del padrón (paso 3, selección). */
  toElectoralRollRegisterPayload(
    rows: ElectoralRollRegisterRow[],
  ): ElectoralRollRegisterPayloadDTO {
    return {
      electors: rows.map((row) => ({
        studentCode: row.studentCode,
        programCode: row.programCode,
      })),
    }
  },
  /** Resumen del padrón de la elección (paso 4, respuesta plana). */
  toElectoralRollSummary(dto: ElectoralRollSummaryDTO): ElectoralRollSummary {
    return {
      electionName: dto.electionName,
      registeredVoters: dto.registeredVoters,
    }
  },
  /** Listado de candidaturas con envelope `{ data, meta }` (paso 4). */
  toCandidaciesListResult(
    response: ElectionCandidaciesListResponse,
  ): ElectionCandidaciesListResult {
    return {
      candidacies: electionMapper.toDetailCandidacies(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
  /** Resultados publicados de `GET /api/v1/elections/{id}/results`. */
  toElectionResults(dto: ElectionResultsDTO): ElectionResults {
    const totalVotes = toNonNegativeCount(dto.total)
    const eligibleVoters = toEligibleVoters(dto.registeredVoters)
    return {
      electionId: dto.electionId,
      totalVotes,
      electionStatus: electionMapper.toStatusKey(dto.electionStatus),
      eligibleVoters,
      participationPercentage: calculateParticipationPercentage(
        totalVotes,
        eligibleVoters,
      ),
      candidacies: toCandidacyResults(dto.candidacies, totalVotes),
    }
  },
}
