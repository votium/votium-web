import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { candidateMapper } from '../mappers'
import type {
  Candidate,
  CandidateFilters,
  CandidateQueryParams,
} from '../types'
import type { CandidateDTO } from '../types'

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
