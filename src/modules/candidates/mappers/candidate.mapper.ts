import type { Candidate, CandidateDetail } from '../types'
import type {
  CandidateDetailDTO,
  CandidateDTO,
  CandidatesListResponse,
} from '../types'

export interface CandidateListResult {
  candidates: Candidate[]
  total: number
  totalPages: number
}

export const candidateMapper = {
  toDomain(dto: CandidateDTO): Candidate {
    return {
      ...dto,
      email: dto.email ?? '',
      phone: dto.phone ?? '',
      companionFirstName: dto.companionFirstName ?? '',
      companionLastName: dto.companionLastName ?? '',
      companionStudentCode: dto.companionStudentCode ?? '',
      companionProgramCode: dto.companionProgramCode ?? '',
      companionIdentification: dto.companionIdentification ?? '',
      createdAt: new Date(dto.createdAt),
    }
  },
  toDomainList(dtos: CandidateDTO[]): Candidate[] {
    return dtos.map((dto) => candidateMapper.toDomain(dto))
  },
  toListResult(response: CandidatesListResponse): CandidateListResult {
    return {
      candidates: candidateMapper.toDomainList(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
  toDetailDomain(dto: CandidateDetailDTO): CandidateDetail {
    return {
      ...candidateMapper.toDomain(dto),
      elections: dto.elections.map((election) => ({
        id: election.id,
        name: election.name,
        status: election.status,
      })),
      isCurrentlyActive: dto.isCurrentlyActive,
    }
  },
}
