import { electorMapper } from '@/modules/electors'
import type {
  ElectorListResult,
  ElectorsListResponse,
} from '@/modules/electors'
import {
  API_ENDPOINTS,
  ELECTOR_IMPORT_TIMEOUT_MS,
} from '@/shared/config/constants'
import { apiClient, buildError } from '@/shared/lib/api'
import {
  ensureFileExtension,
  fileNameFromContentDisposition,
  triggerBrowserDownload,
} from '@/shared/utils/download'
import { ELECTION_ROLL_TEMPLATE_FILE_NAME } from '../election.constants'
import { electionMapper } from '../mappers'
import type {
  ElectoralRollElectorFilters,
  ElectoralRollElectorQueryParams,
  ElectoralRollImportResponseDTO,
  ElectoralRollImportSummary,
  ElectoralRollRegisterPayload,
  ElectoralRollSummary,
  ElectoralRollSummaryDTO,
} from '../types'

const TEMPLATE_DOWNLOAD_TIMEOUT_MS = 30_000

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

/**
 * `GET /api/v1/elections/{id}/electoral-roll` — resumen del padrón de la
 * elección (respuesta plana, paso 4 del wizard).
 */
export async function getElectoralRollSummary(
  electionId: string,
): Promise<ElectoralRollSummary> {
  const { data } = await apiClient.get<ElectoralRollSummaryDTO>(
    `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll`,
  )
  return electionMapper.toElectoralRollSummary(data)
}

function toElectoralRollElectorQueryParams(
  filters: ElectoralRollElectorFilters | undefined,
  page: number,
  limit: number,
): ElectoralRollElectorQueryParams {
  const studentCode = filters?.studentCode.trim() ?? ''
  const programCode = filters?.programCode.trim() ?? ''
  const identification = filters?.identification.trim() ?? ''
  return {
    studentCode: studentCode || undefined,
    programCode: programCode || undefined,
    identification: identification || undefined,
    page,
    limit,
  }
}

/**
 * `GET /api/v1/elections/{id}/electoral-roll/electors` — electores ya
 * inscritos en el padrón de la elección (mismo envelope `{ data, meta }` que
 * `GET /api/v1/electors`). Sin filtros: el set completo se recorre en el hook
 * de selección para precargar y proteger los votantes registrados.
 */
export async function getElectoralRollElectors(
  electionId: string,
  page: number,
  limit: number,
  filters?: ElectoralRollElectorFilters,
): Promise<ElectorListResult> {
  const { data } = await apiClient.get<ElectorsListResponse>(
    `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll/electors`,
    { params: toElectoralRollElectorQueryParams(filters, page, limit) },
  )
  return electorMapper.toListResult(data)
}

/**
 * `POST /api/v1/elections/{id}/electoral-roll` — alta manual del padrón
 * (selección en el paso 3). Devuelve el mismo resumen que el import CSV.
 */
export async function registerElectoralRoll(
  electionId: string,
  payload: ElectoralRollRegisterPayload,
): Promise<ElectoralRollImportSummary> {
  const { data } = await apiClient.post<ElectoralRollImportResponseDTO>(
    `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll`,
    electionMapper.toElectoralRollRegisterPayload(payload.electors),
  )
  return electionMapper.toElectoralRollImportSummary(data)
}

/**
 * `DELETE /api/v1/elections/{id}/electoral-roll/electors/{electorId}` —
 * remueve un votante del padrón de la elección → 204.
 */
export async function removeElectoralRollElector(
  electionId: string,
  electorId: string,
): Promise<void> {
  await apiClient.delete(
    `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll/electors/${electorId}`,
  )
}

/**
 * `GET /api/v1/elections/{id}/electoral-roll/template` — descarga la
 * plantilla CSV del padrón electoral. Devuelve el nombre del archivo
 * descargado (para notificar al usuario).
 */
export async function downloadElectoralRollTemplate(
  electionId: string,
): Promise<string> {
  const response = await apiClient.get<Blob>(
    `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll/template`,
    {
      responseType: 'blob',
      timeout: TEMPLATE_DOWNLOAD_TIMEOUT_MS,
    },
  )

  const blob = response.data
  if (!blob || blob.size === 0) {
    throw buildError(
      'http',
      'El archivo de plantilla llegó vacío. Intenta descargarlo nuevamente.',
      { status: response.status },
    )
  }

  const fileName = ensureFileExtension(
    fileNameFromContentDisposition(
      response.headers['content-disposition'],
      ELECTION_ROLL_TEMPLATE_FILE_NAME,
    ),
    '.csv',
  )

  triggerBrowserDownload(blob, fileName)
  return fileName
}
