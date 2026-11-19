import { apiClient } from '@/shared/lib/api'
import { API_ENDPOINTS } from '@/shared/config/constants'
import { certificateSchema } from '../schemas/certificate.schema'
import type { ParticipationCertificate } from '../types/voting.types'

export async function getParticipationCertificate(
  electionId: string,
): Promise<ParticipationCertificate> {
  const { data } = await apiClient.get<unknown>(
    `${API_ENDPOINTS.electors.meElections}/${electionId}/certificate`,
  )

  return certificateSchema.parse(data)
}
