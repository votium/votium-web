import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { logMapper } from '../mappers'
import type { LogListResult } from '../mappers'
import type { LogFilters, LogQueryParams, LogsListResponse } from '../types'

type LogFilterParams = Pick<LogQueryParams, 'userId' | 'startDate' | 'endDate'>

function toQueryParams(
  filters: LogFilters,
  page: number,
  limit: number,
): LogFilterParams & Pick<LogQueryParams, 'page' | 'limit'> {
  const userId = filters.userId.trim()
  const startDate = filters.startDate.trim()
  const endDate = filters.endDate.trim()
  return {
    userId: userId || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    page,
    limit,
  }
}

export async function getLogs(
  filters: LogFilters,
  page: number,
  limit: number,
): Promise<LogListResult> {
  const { data } = await apiClient.get<LogsListResponse>(
    API_ENDPOINTS.logs.root,
    {
      params: toQueryParams(filters, page, limit),
    },
  )
  return logMapper.toListResult(data)
}
