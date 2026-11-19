import { apiClient } from '@/shared/lib/api'
import { API_ENDPOINTS } from '@/shared/config/constants'
import {
  certificateSchema,
  myCertificatesResponseSchema,
} from '../schemas/certificate.schema'
import type {
  MyCertificatesResult,
  ParticipationCertificate,
} from '../types/voting.types'

export async function getParticipationCertificate(
  electionId: string,
): Promise<ParticipationCertificate> {
  const { data } = await apiClient.get<unknown>(
    `${API_ENDPOINTS.electors.meElections}/${electionId}/certificate`,
  )

  return certificateSchema.parse(data)
}

export async function getMyCertificates(
  page: number,
  limit: number,
): Promise<MyCertificatesResult> {
  const { data } = await apiClient.get<unknown>(
    API_ENDPOINTS.electors.meCertificates,
    { params: { page, limit } },
  )

  const parsed = myCertificatesResponseSchema.parse(data)
  return {
    certificates: parsed.data,
    page: parsed.meta.page,
    limit: parsed.meta.limit,
    total: parsed.meta.total,
    totalPages: parsed.meta.totalPages,
  }
}
