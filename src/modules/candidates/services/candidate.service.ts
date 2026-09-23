import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { candidateMapper } from '../mappers'
import type { CandidateListResult } from '../mappers'
import type {
  Candidate,
  CandidateDetail,
  CandidateFilters,
  CandidateQueryParams,
} from '../types'
import type {
  CandidateDetailDTO,
  CandidateDTO,
  CandidatesListResponse,
  CreateCandidatePayload,
  UpdateCandidatePayload,
} from '../types'

type CandidateFilterParams = Pick<
  CandidateQueryParams,
  'studentCode' | 'programCode' | 'status'
>

function toQueryParams(filters: CandidateFilters): CandidateFilterParams {
  const studentCode = filters.studentCode.trim()
  const programCode = filters.programCode.trim()
  return {
    studentCode: studentCode || undefined,
    programCode: programCode || undefined,
    status: filters.status || undefined,
  }
}

export async function getCandidates(
  filters: CandidateFilters,
  page: number,
  limit: number,
): Promise<CandidateListResult> {
  const { data } = await apiClient.get<CandidatesListResponse>(
    API_ENDPOINTS.candidates.root,
    {
      params: { ...toQueryParams(filters), page, limit },
    },
  )
  return candidateMapper.toListResult(data)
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
