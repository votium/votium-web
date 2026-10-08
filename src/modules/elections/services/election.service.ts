import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { electionMapper } from '../mappers'
import type {
  ElectionCreatedDTO,
  ElectionCreatePayloadDTO,
  ElectionDetailDTO,
  ElectionDraft,
} from '../types'

/** `GET /api/v1/elections/{id}` — respuesta plana, sin envelope `data`. */
export async function getElection(id: string): Promise<ElectionDraft> {
  const { data } = await apiClient.get<ElectionDetailDTO>(
    `${API_ENDPOINTS.elections.root}/${id}`,
  )
  return electionMapper.toDraft(data)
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

/** `PATCH /api/v1/elections/{id}` — actualiza solo el Paso 1. */
export async function updateElection(
  id: string,
  payload: ElectionCreatePayloadDTO,
): Promise<void> {
  await apiClient.patch(`${API_ENDPOINTS.elections.root}/${id}`, payload)
}
