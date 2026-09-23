import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { candidateMapper } from '../mappers'
import type {
  Candidate,
  CandidateDetail,
  CandidateFilters,
  CandidateQueryParams,
} from '../types'
import type {
  CandidateDetailDTO,
  CandidateDTO,
  CreateCandidatePayload,
  UpdateCandidatePayload,
} from '../types'

function toQueryParams(filters: CandidateFilters): CandidateQueryParams {
  const studentCode = filters.studentCode.trim()
  const programCode = filters.programCode.trim()
  return {
    studentCode: studentCode || undefined,
    programCode: programCode || undefined,
    status: filters.status || undefined,
  }
}

type CandidatesPayload = CandidateDTO[] | { data?: CandidateDTO[] }

function toDtoList(
  payload: CandidatesPayload | null | undefined,
): CandidateDTO[] {
  if (Array.isArray(payload)) return payload
  if (payload && Array.isArray(payload.data)) return payload.data
  return []
}

export async function getCandidates(
  filters: CandidateFilters,
): Promise<Candidate[]> {
  const { data } = await apiClient.get<CandidatesPayload>(
    API_ENDPOINTS.candidates.root,
    { params: toQueryParams(filters) },
  )
  return candidateMapper.toDomainList(toDtoList(data))
}

export async function createCandidate(
  payload: CreateCandidatePayload,
): Promise<void> {
  await apiClient.post(API_ENDPOINTS.candidates.root, payload)
}

export async function updateCandidate(
  id: string,
  payload: UpdateCandidatePayload,
): Promise<void> {
  await apiClient.put(`${API_ENDPOINTS.candidates.root}/${id}`, payload)
}

type CandidatePayload = CandidateDTO | { data?: CandidateDTO }

function toDto(payload: CandidatePayload): CandidateDTO {
  if (payload && 'data' in payload && payload.data) return payload.data
  return payload as CandidateDTO
}

type CandidateDetailPayload = CandidateDetailDTO | { data?: CandidateDetailDTO }

function toDetailDto(payload: CandidateDetailPayload): CandidateDetailDTO {
  if (payload && 'data' in payload && payload.data) return payload.data
  return payload as CandidateDetailDTO
}

export async function getCandidate(id: string): Promise<CandidateDetail> {
  const { data } = await apiClient.get<CandidateDetailPayload>(
    `${API_ENDPOINTS.candidates.root}/${id}`,
  )
  return candidateMapper.toDetailDomain(toDetailDto(data))
}

export async function deactivateCandidate(id: string): Promise<void> {
  await apiClient.patch(`${API_ENDPOINTS.candidates.root}/${id}/deactivate`)
}

export async function activateCandidate(id: string): Promise<Candidate> {
  const { data } = await apiClient.patch<CandidatePayload>(
    `${API_ENDPOINTS.candidates.root}/${id}/activate`,
  )
  return candidateMapper.toDomain(toDto(data))
}
