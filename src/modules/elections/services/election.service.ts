import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { electionMapper } from '../mappers'
import type {
  ElectionCandidaciesListResult,
  ElectionListResult,
  ElectorElectionHistoryListResult,
} from '../mappers'
import type {
  ElectionCandidaciesListResponse,
  ElectionCreatedDTO,
  ElectionCreatePayloadDTO,
  ElectionDetail,
  ElectionDetailDTO,
  ElectionDraft,
  ElectionFilters,
  ElectionListQueryParams,
  ElectionParticipation,
  ElectionParticipationDTO,
  ElectionParticipationRequestDTO,
  ElectionResults,
  ElectionResultsDTO,
  ElectionsListResponse,
  ElectorElectionHistoryFilters,
  ElectorElectionHistoryQueryParams,
  ElectorElectionHistoryResponse,
  ElectorParticipationSummary,
  ElectorParticipationSummaryDTO,
  ElectorUpcomingElection,
  ElectorUpcomingElectionDTO,
} from '../types'

function toListQueryParams(
  filters: ElectionFilters,
  page: number,
  limit: number,
): ElectionListQueryParams {
  const name = filters.name.trim()
  return {
    name: name || undefined,
    status: filters.status || undefined,
    startDate: filters.startDate.trim() || undefined,
    page,
    limit,
  }
}

/** `GET /api/v1/elections` — listado paginado (envelope `{ data, meta }`). */
export async function getElections(
  filters: ElectionFilters,
  page: number,
  limit: number,
): Promise<ElectionListResult> {
  const { data } = await apiClient.get<ElectionsListResponse>(
    API_ENDPOINTS.elections.root,
    { params: toListQueryParams(filters, page, limit) },
  )
  return electionMapper.toListResult(data)
}

function toHistoryQueryParams(
  filters: ElectorElectionHistoryFilters,
  page: number,
  limit: number,
): ElectorElectionHistoryQueryParams {
  return {
    electionCode: filters.electionCode.trim() || undefined,
    status: filters.status || undefined,
    startDate: filters.startDate.trim() || undefined,
    endDate: filters.endDate.trim() || undefined,
    page,
    limit,
  }
}

/**
 * `GET /api/v1/electors/{id}/elections` — elecciones en las que el votante
 * participó (envelope `{ data, meta }`). No devuelve ni expone el voto emitido.
 */
export async function getElectorElectionHistory(
  electorId: string,
  filters: ElectorElectionHistoryFilters,
  page: number,
  limit: number,
): Promise<ElectorElectionHistoryListResult> {
  const { data } = await apiClient.get<ElectorElectionHistoryResponse>(
    `${API_ENDPOINTS.electors.root}/${electorId}/elections`,
    { params: toHistoryQueryParams(filters, page, limit) },
  )
  return electionMapper.toHistoryListResult(data)
}

/**
 * `GET /api/v1/electors/me/elections/upcoming` — elecciones activas en las que
 * el votante autenticado puede participar (respuesta plana).
 */
export async function getElectorUpcomingElections(): Promise<
  ElectorUpcomingElection[]
> {
  const { data } = await apiClient.get<ElectorUpcomingElectionDTO[]>(
    API_ENDPOINTS.electors.upcomingElections,
  )
  return electionMapper.toElectorUpcomingElectionList(data)
}

/**
 * `GET /api/v1/electors/me/participation` — resumen de participación del
 * votante autenticado (respuesta plana).
 */
export async function getElectorParticipationSummary(): Promise<ElectorParticipationSummary> {
  const { data } = await apiClient.get<ElectorParticipationSummaryDTO>(
    API_ENDPOINTS.electors.participation,
  )
  return electionMapper.toElectorParticipationSummary(data)
}

/** `GET /api/v1/elections/{id}` — respuesta plana, sin envelope `data`. */
export async function getElection(id: string): Promise<ElectionDraft> {
  const { data } = await apiClient.get<ElectionDetailDTO>(
    `${API_ENDPOINTS.elections.root}/${id}`,
  )
  return electionMapper.toDraft(data)
}

/**
 * `GET /api/v1/elections/{id}` — detalle completo de la vista de detalle
 * (incluye `candidacies`, `statusHistory` y `registeredVoters`).
 */
export async function getElectionDetail(id: string): Promise<ElectionDetail> {
  const { data } = await apiClient.get<ElectionDetailDTO>(
    `${API_ENDPOINTS.elections.root}/${id}`,
  )
  return electionMapper.toDetailDomain(data)
}

/**
 * `POST /api/v1/electors/{id}/has-voted` — consulta si el votante ya
 * participó en la elección indicada en el body.
 */
export async function getElectionParticipation(
  electorId: string,
  electionId: string,
): Promise<ElectionParticipation> {
  const payload: ElectionParticipationRequestDTO = { electionId }
  const { data } = await apiClient.post<ElectionParticipationDTO>(
    `${API_ENDPOINTS.electors.root}/${electorId}/has-voted`,
    payload,
  )
  return electionMapper.toParticipation(data)
}

/**
 * `GET /api/v1/elections/{id}/candidacies` — listado paginado de
 * candidaturas de la elección (envelope `{ data, meta }`, paso 4).
 */
export async function getElectionCandidacies(
  id: string,
  page: number,
  limit: number,
): Promise<ElectionCandidaciesListResult> {
  const { data } = await apiClient.get<ElectionCandidaciesListResponse>(
    `${API_ENDPOINTS.elections.root}/${id}/candidacies`,
    { params: { page, limit } },
  )
  return electionMapper.toCandidaciesListResult(data)
}

/**
 * `GET /api/v1/elections/{id}/results` — resultados publicados de la elección.
 * Solo se consulta desde la vista cuando el estado es `PUBLISHED`.
 */
export async function getElectionResults(id: string): Promise<ElectionResults> {
  const { data } = await apiClient.get<ElectionResultsDTO>(
    `${API_ENDPOINTS.elections.root}/${id}/results`,
  )
  return electionMapper.toElectionResults(data)
}

/** `POST /api/v1/elections` — deja la elección en estado `PENDING`. */
export async function createElection(
  payload: ElectionCreatePayloadDTO,
): Promise<string> {
  const { data } = await apiClient.post<ElectionCreatedDTO>(
    API_ENDPOINTS.elections.root,
    payload,
  )
  return electionMapper.toCreatedId(data)
}

/** `PUT /api/v1/elections/{id}` — actualiza solo el Paso 1. */
export async function updateElection(
  id: string,
  payload: ElectionCreatePayloadDTO,
): Promise<void> {
  await apiClient.put(`${API_ENDPOINTS.elections.root}/${id}`, payload)
}

/**
 * `POST /api/v1/elections/{id}/{path}` — transición de ciclo de vida.
 * La respuesta trae solo los campos escalares con `currentStatus` ya
 * cambiado (sin `candidacies`, `statusHistory` ni `registeredVoters`);
 * la fusión con el estado local la hace `useElectionDetail.applyElection`.
 */
async function transitionElection(
  id: string,
  path: 'start' | 'close' | 'publish' | 'cancel' | 'finalize',
): Promise<ElectionDetail> {
  const { data } = await apiClient.post<ElectionDetailDTO>(
    `${API_ENDPOINTS.elections.root}/${id}/${path}`,
  )
  return electionMapper.toDetailDomain(data)
}

/** `POST /api/v1/elections/{id}/start` — `CREATED → ACTIVE`. */
export async function startElection(id: string): Promise<ElectionDetail> {
  return transitionElection(id, 'start')
}

/** `POST /api/v1/elections/{id}/close` — `ACTIVE → CLOSED`. */
export async function closeElection(id: string): Promise<ElectionDetail> {
  return transitionElection(id, 'close')
}

/** `POST /api/v1/elections/{id}/publish` — `CLOSED → PUBLISHED`. */
export async function publishElection(id: string): Promise<ElectionDetail> {
  return transitionElection(id, 'publish')
}

/** `POST /api/v1/elections/{id}/cancel` — `PENDING`/`CREATED → CANCELLED`. */
export async function cancelElection(id: string): Promise<ElectionDetail> {
  return transitionElection(id, 'cancel')
}

/** `POST /api/v1/elections/{id}/finalize` — `PENDING → FINALIZING` (asíncrono). */
export async function finalizeElection(id: string): Promise<ElectionDetail> {
  return transitionElection(id, 'finalize')
}
