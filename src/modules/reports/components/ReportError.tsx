import { Alert, Button } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'

function errorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

interface ReportErrorProps {
  error: ApiError
  onRetry: () => void
}

export function ReportError({ error, onRetry }: ReportErrorProps) {
  return (
    <div className="space-y-3">
      <Alert variant="error" title="No se pudo cargar el reporte">
        {errorMessage(error)}
      </Alert>
      <Button variant="secondary" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  )
}
