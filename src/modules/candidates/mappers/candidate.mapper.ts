import type { Candidate, CandidateDetail } from '../types'
import type { CandidateDetailDTO, CandidateDTO } from '../types'

export const candidateMapper = {
  toDomain(dto: CandidateDTO): Candidate {
    return {
      ...dto,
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
