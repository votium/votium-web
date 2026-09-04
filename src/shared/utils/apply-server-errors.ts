import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { mapApiValidationErrors } from '@/shared/utils/map-validation-errors'
import type { ApiError } from '@/shared/types/api.types'

export function applyServerErrors<T extends FieldValues>(
  err: ApiError,
  setError: UseFormSetError<T>,
  formFields: readonly (keyof T)[],
): void {
  const { fields, root } = mapApiValidationErrors(err)
  let fallbackRoot = root
  for (const [name, message] of Object.entries(fields)) {
    if ((formFields as readonly string[]).includes(name)) {
      setError(name as Path<T>, { type: 'server', message })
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
