import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { electorMapper } from '../mappers'
import type { ElectorListResult } from '../mappers'
import type { ElectorFilters } from '../types'
import type { ElectorQueryParams, ElectorsListResponse } from '../types'

type ElectorFilterParams = Pick<
  ElectorQueryParams,
  'name' | 'studentCode' | 'programCode' | 'status'
>

function toQueryParams(filters: ElectorFilters): ElectorFilterParams {
  const name = filters.name.trim()
  const studentCode = filters.studentCode.trim()
  const programCode = filters.programCode.trim()
  return {
    name: name || undefined,
    studentCode: studentCode || undefined,
    programCode: programCode || undefined,
    status: filters.status || undefined,
  }
}

export async function getElectors(
  filters: ElectorFilters,
  page: number,
  limit: number,
): Promise<ElectorListResult> {
  const { data } = await apiClient.get<ElectorsListResponse>(
    API_ENDPOINTS.electors.root,
    {
      params: { ...toQueryParams(filters), page, limit },
    },
  )
  return electorMapper.toListResult(data)
}
