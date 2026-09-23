import {
  API_ENDPOINTS,
  ELECTOR_IMPORT_TIMEOUT_MS,
} from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { electorMapper } from '../mappers'
import type { ElectorListResult } from '../mappers'
import type { ElectorDetail, ElectorFilters } from '../types'
import type { ElectorImportSummary } from '../types'
import type {
  ElectorDetailDTO,
  ElectorImportResponse,
  ElectorQueryParams,
  ElectorsListResponse,
  UpdateElectorPayload,
} from '../types'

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

type ElectorDetailPayload = ElectorDetailDTO | { data?: ElectorDetailDTO }

function toDetailDto(payload: ElectorDetailPayload): ElectorDetailDTO {
  if (payload && 'data' in payload && payload.data) return payload.data
  return payload as ElectorDetailDTO
}

export async function getElector(id: string): Promise<ElectorDetail> {
  const { data } = await apiClient.get<ElectorDetailPayload>(
    `${API_ENDPOINTS.electors.root}/${id}`,
  )
  return electorMapper.toDetailDomain(toDetailDto(data))
}

export async function updateElector(
  id: string,
  payload: UpdateElectorPayload,
): Promise<void> {
  await apiClient.put(`${API_ENDPOINTS.electors.root}/${id}`, payload)
}

export async function importElectors(
  file: File,
  onUploadProgress?: (percent: number) => void,
): Promise<ElectorImportSummary> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<ElectorImportResponse>(
    API_ENDPOINTS.electors.import,
    formData,
    {
      timeout: ELECTOR_IMPORT_TIMEOUT_MS,
      onUploadProgress: (progressEvent) => {
        if (!onUploadProgress || progressEvent.total === undefined) return
        const percent =
          progressEvent.total > 0
            ? Math.round((progressEvent.loaded / progressEvent.total) * 100)
            : 0
        onUploadProgress(percent)
      },
    },
  )
  return electorMapper.toImportSummary(data)
}

export async function deactivateElector(id: string): Promise<void> {
  await apiClient.patch(`${API_ENDPOINTS.electors.root}/${id}/deactivate`)
}

export async function activateElector(id: string): Promise<void> {
  await apiClient.patch(`${API_ENDPOINTS.electors.root}/${id}/activate`)
}
