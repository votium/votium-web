import type { Elector } from '../types'
import type { ElectorImportSummary } from '../types'
import type { ElectorDTO, ElectorsListResponse } from '../types'

export interface ElectorListResult {
  electors: Elector[]
  total: number
  totalPages: number
}

export const electorMapper = {
  toDomain(dto: ElectorDTO): Elector {
    return {
      ...dto,
      createdAt: new Date(dto.createdAt),
    }
  },
  toDomainList(dtos: ElectorDTO[]): Elector[] {
    return dtos.map((dto) => electorMapper.toDomain(dto))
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
