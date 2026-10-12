import {
  API_ENDPOINTS,
  ELECTOR_IMPORT_TIMEOUT_MS,
} from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { electionMapper } from '../mappers'
import type {
  ElectoralRollImportResponseDTO,
  ElectoralRollImportSummary,
} from '../types'

export async function importElectoralRoll(
  electionId: string,
  file: File,
  onUploadProgress?: (percent: number) => void,
): Promise<ElectoralRollImportSummary> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<ElectoralRollImportResponseDTO>(
    `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll/import`,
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
  return electionMapper.toElectoralRollImportSummary(data)
}
