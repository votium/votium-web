import type { ApiError } from '@/shared/types/api.types'

export interface NormalizedFieldErrors {
  fields: Partial<Record<string, string>>
  root?: string
}

const FIELD_PREFIXES: readonly string[] = [
  'data.',
  'body.',
  'attributes.',
  'user.',
]

function normalizeFieldKey(field: string): string {
  let key = field
  const prefix = FIELD_PREFIXES.find((candidate) => key.startsWith(candidate))
  if (prefix) key = key.slice(prefix.length)
  return key
}

export function mapApiValidationErrors(err: ApiError): NormalizedFieldErrors {
  const fields: Partial<Record<string, string>> = {}
  let root: string | undefined

  if (!err.fields || err.fields.length === 0) {
    if (err.message) root = err.message
    return { fields, root }
  }

  for (const fieldError of err.fields) {
    const key = normalizeFieldKey(fieldError.field)
    if (!key) {
      root = fieldError.message
    } else {
      fields[key] = fieldError.message
    }
  }

  return { fields, root }
}
