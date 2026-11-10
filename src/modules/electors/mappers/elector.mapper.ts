import type { Elector, ElectorDetail } from '../types'
import type { ElectorImportSummary } from '../types'
import type {
  ElectorDTO,
  ElectorDetailDTO,
  ElectorsListResponse,
} from '../types'

export interface ElectorListResult {
  electors: Elector[]
  total: number
  totalPages: number
}

export const electorMapper = {
  toDomain(dto: ElectorDTO): Elector {
    return {
      ...dto,
      identification: dto.identification ?? undefined,
      createdAt: new Date(dto.createdAt),
    }
  },
  toDomainList(dtos: ElectorDTO[]): Elector[] {
    return dtos.map((dto) => electorMapper.toDomain(dto))
  },
  toDetailDomain(dto: ElectorDetailDTO): ElectorDetail {
    return {
      ...electorMapper.toDomain(dto),
      status: dto.isActive ? 'ACTIVE' : 'INACTIVE',
      identification: dto.identification ?? '',
      updatedAt: new Date(dto.updatedAt),
      elections: dto.elections.map((election) => ({
        id: election.id,
        name: election.name,
        status: election.status,
        isEligible: election.isEligible,
        hasVoted: election.hasVoted,
      })),
    }
  },
  toListResult(response: ElectorsListResponse): ElectorListResult {
    return {
      electors: electorMapper.toDomainList(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
  toImportSummary(response: {
    message: string
    processed: number
    created: number
    failed: number
    errors?: ElectorImportSummary['errors']
    failedRowsUrl?: string
  }): ElectorImportSummary {
    return {
      message: response.message,
      processed: response.processed,
      created: response.created,
      failed: response.failed,
      errors: response.errors,
      failedRowsUrl: response.failedRowsUrl,
    }
  },
}
