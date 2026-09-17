import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { mapApiValidationErrors } from '@/shared/utils/map-validation-errors'
import type { ApiError } from '@/shared/types/api.types'

export function applyServerErrors<T extends FieldValues>(
  err: ApiError,
  setError: UseFormSetError<T>,
  formFields: readonly Path<T>[],
  fieldMap?: Partial<Record<string, Path<T>>>,
): void {
  const { fields, root } = mapApiValidationErrors(err)
  let fallbackRoot = root
  for (const [name, message] of Object.entries(fields)) {
    const target = fieldMap?.[name] ?? (name as Path<T>)
    if ((formFields as readonly string[]).includes(target as string)) {
      setError(target, { type: 'server', message })
    } else {
      fallbackRoot = fallbackRoot ?? message
    }
  }
  if (fallbackRoot) {
    setError('root.serverError' as Path<T>, {
      type: 'server',
      message: fallbackRoot,
    })
  }
}
