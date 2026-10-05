import {
  API_ENDPOINTS,
  ELECTOR_CSV_TEMPLATE_FILE_NAME,
  ERROR_MESSAGES,
} from '@/shared/config/constants'
import {
  apiClient,
  buildError,
  handleUnauthorized,
  isApiError,
  normalizeError,
} from '@/shared/lib/api'
import {
  ensureFileExtension,
  fileNameFromContentDisposition,
  triggerBrowserDownload,
} from '@/shared/utils/download'
import type { ApiError } from '@/shared/types/api.types'

const DOWNLOAD_TIMEOUT_MS = 30_000
const EMPTY_TEMPLATE_MESSAGE =
  'El archivo de plantilla llegó vacío. Intenta descargarlo nuevamente.'

function fileNameFromUrl(url: string): string {
  const path = url.split('?')[0] ?? url
  const candidate = path.split('/').pop()
  return candidate && candidate.includes('.')
    ? candidate
    : 'registros-invalidos.csv'
}

export async function downloadFailedRows(url: string): Promise<void> {
  const response = await apiClient.get<Blob>(url, {
    responseType: 'blob',
    timeout: DOWNLOAD_TIMEOUT_MS,
  })
  triggerBrowserDownload(response.data, fileNameFromUrl(url))
}

async function readErrorBody(
  data: Blob,
): Promise<Record<string, unknown> | null> {
  if (!data || typeof data.text !== 'function') return null
  try {
    const text = await data.text()
    if (!text.trim()) return null
    const parsed: unknown = JSON.parse(text)
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

function readErrorDetail(body: Record<string, unknown> | null): {
  message?: string
  code?: string
} {
  if (!body) return {}
  const root =
    typeof body.data === 'object' && body.data !== null
      ? (body.data as Record<string, unknown>)
      : body
  const code =
    typeof root.error === 'string'
      ? root.error
      : typeof root.code === 'string'
        ? root.code
        : undefined
  const message = typeof root.message === 'string' ? root.message : undefined
  return { code, message }
}

function fallbackMessageForStatus(status: number): string {
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return ERROR_MESSAGES.forbidden
  if (status >= 500) return ERROR_MESSAGES.server
  return ERROR_MESSAGES.unexpected
}

async function buildBlobError(status: number, data: Blob): Promise<ApiError> {
  const { code, message } = readErrorDetail(await readErrorBody(data))
  return buildError('business', message ?? fallbackMessageForStatus(status), {
    status,
    code,
    rawMessage: message,
  })
}

export async function downloadTemplateCsv(): Promise<string> {
  try {
    const response = await apiClient.get<Blob>(
      API_ENDPOINTS.electors.templateCsv,
      {
        responseType: 'blob',
        timeout: DOWNLOAD_TIMEOUT_MS,
        validateStatus: () => true,
      },
    )

    if (response.status === 401) {
      handleUnauthorized()
      throw await buildBlobError(response.status, response.data)
    }

    if (response.status >= 400) {
      throw await buildBlobError(response.status, response.data)
    }

    const blob = response.data
    if (!blob || blob.size === 0) {
      throw buildError('http', EMPTY_TEMPLATE_MESSAGE, {
        status: response.status,
      })
    }

    const fileName = ensureFileExtension(
      fileNameFromContentDisposition(
        response.headers['content-disposition'],
        ELECTOR_CSV_TEMPLATE_FILE_NAME,
      ),
      '.csv',
    )

    triggerBrowserDownload(blob, fileName)
    return fileName
  } catch (caught) {
    if (isApiError(caught)) throw caught
    throw normalizeError(caught)
  }
}
