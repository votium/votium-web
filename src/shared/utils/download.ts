const PATH_SEPARATORS = /[/\\]+/
const QUOTE_CHARS = /^["']|["']$/g
const EXTENDED_FILE_NAME = /filename\*\s*=\s*([^;]+)/i
const PLAIN_FILE_NAME = /filename\s*=\s*(?:"([^"]*)"|'([^']*)'|([^;]+))/i

function sanitizeFileName(candidate: string): string {
  const segments = candidate
    .split(PATH_SEPARATORS)
    .filter((segment) => segment.trim())
  const last = segments.pop() ?? ''
  return last.trim().replace(QUOTE_CHARS, '').trim()
}

function decodeExtendedFileName(value: string): string {
  const match = /^UTF-8''(.+)$/i.exec(value.trim())
  if (!match?.[1]) return ''
  try {
    return decodeURIComponent(match[1])
  } catch {
    return ''
  }
}

function readHeaderValue(headerValue: string, pattern: RegExp): string {
  const groups = pattern.exec(headerValue)
  return groups?.[1] ?? groups?.[2] ?? groups?.[3] ?? ''
}

export function fileNameFromContentDisposition(
  headerValue: string | undefined,
  fallback: string,
): string {
  if (!headerValue) return fallback

  const extended = sanitizeFileName(
    decodeExtendedFileName(readHeaderValue(headerValue, EXTENDED_FILE_NAME)),
  )
  if (extended) return extended

  const plain = sanitizeFileName(readHeaderValue(headerValue, PLAIN_FILE_NAME))
  return plain || fallback
}

export function ensureFileExtension(
  fileName: string,
  extension: string,
): string {
  return fileName.toLowerCase().endsWith(extension.toLowerCase())
    ? fileName
    : `${fileName}${extension}`
}

export function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
