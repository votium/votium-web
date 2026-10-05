import { apiClient } from '@/shared/lib/api'
import { triggerBrowserDownload } from '@/shared/utils/download'

const DOWNLOAD_TIMEOUT_MS = 30_000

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
