import { apiClient } from '@/shared/lib/api'

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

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
    timeout: 30_000,
  })
  triggerBrowserDownload(response.data, fileNameFromUrl(url))
}
