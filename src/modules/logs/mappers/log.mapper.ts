import type { LogEntry } from '../types'
import type { LogDTO, LogsListResponse } from '../types'

export interface LogListResult {
  logs: LogEntry[]
  total: number
  totalPages: number
}

export const logMapper = {
  toDomain(dto: LogDTO): LogEntry {
    return {
      id: dto.id,
      userName: dto.userName ?? '',
      action: dto.action,
      reason: dto.reason ?? '',
      details: dto.details ?? null,
      timestamp: new Date(dto.timestamp),
    }
  },
  toDomainList(dtos: LogDTO[]): LogEntry[] {
    return dtos.map((dto) => logMapper.toDomain(dto))
  },
  toListResult(response: LogsListResponse): LogListResult {
    return {
      logs: logMapper.toDomainList(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
}
