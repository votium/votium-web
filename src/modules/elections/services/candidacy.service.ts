import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import type { CandidacyCreatedDTO } from '../types'

/**
 * `POST /api/v1/elections/{electionId}/candidacies` — asocia un candidato con
 * una elección `PENDING` (una candidatura por llamada).
 */
export async function createCandidacy(
  electionId: string,
  candidateId: string,
): Promise<CandidacyCreatedDTO> {
  const { data } = await apiClient.post<CandidacyCreatedDTO>(
    `${API_ENDPOINTS.elections.root}/${electionId}/candidacies`,
    { candidateId },
  )
  return data
}

/** `DELETE /api/v1/elections/{electionId}/candidacies/{candidacyId}` → 204. */
export async function deleteCandidacy(
  electionId: string,
  candidacyId: string,
): Promise<void> {
  await apiClient.delete(
    `${API_ENDPOINTS.elections.root}/${electionId}/candidacies/${candidacyId}`,
  )
}
