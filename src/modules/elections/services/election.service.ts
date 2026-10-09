import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { electionMapper } from '../mappers'
import type { ElectionListResult } from '../mappers'
import type {
  ElectionCreatedDTO,
  ElectionCreatePayloadDTO,
  ElectionDetail,
  ElectionDetailDTO,
  ElectionDraft,
  ElectionFilters,
  ElectionListQueryParams,
  ElectionsListResponse,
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
