import type { Candidate } from '../types'
import type { CandidateDTO } from '../types'

export const candidateMapper = {
  toDomain(dto: CandidateDTO): Candidate {
    return {
      ...dto,
      createdAt: new Date(dto.createdAt),
    }
  },
  toDomainList(dtos: CandidateDTO[]): Candidate[] {
    return dtos.map((dto) => candidateMapper.toDomain(dto))
  },
}
