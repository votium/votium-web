import axios from 'axios'
import type { AxiosError } from 'axios'
import { envConfig } from '@/shared/config/env.config'
import { ERROR_MESSAGES, SAFE_ERROR_CODES } from '@/shared/config/constants'
import type {
  ApiError,
  ApiErrorType,
  FieldError,
} from '@/shared/types/api.types'

const CANCELED_CODE = 'ERR_CANCELED'

function extractFields(
  details: unknown,
  errors: unknown,
): FieldError[] | undefined {
  const result: FieldError[] = []
  if (Array.isArray(details)) {
    for (const item of details) {
      if (typeof item !== 'object' || item === null) continue
      const entry = item as Record<string, unknown>
      if (
        typeof entry.field === 'string' &&
        typeof entry.message === 'string'
      ) {
        result.push({ field: entry.field, message: entry.message })
      }
    }
  }
  if (typeof errors === 'object' && errors !== null && !Array.isArray(errors)) {
    for (const [field, value] of Object.entries(
      errors as Record<string, unknown>,
    )) {
      if (Array.isArray(value)) {
        for (const message of value) {
          if (typeof message === 'string') result.push({ field, message })
        }
      } else if (typeof value === 'string') {
        result.push({ field, message: value })
      }
    }
  }
  return result.length > 0 ? result : undefined
}

function parseBody(data: unknown): {
  code?: string
  message?: string
  fields?: FieldError[]
} | null {
  if (typeof data !== 'object' || data === null) return null
  const body = data as Record<string, unknown>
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
  const fields = extractFields(root.details, root.errors)
  if (code === undefined && message === undefined && fields === undefined) {
    return null
  }
  return { code, message, fields }
}

function genericMessageForStatus(status: number): string {
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return ERROR_MESSAGES.forbidden
  if (status === 404) return ERROR_MESSAGES.notFound
  if (status === 409) return ERROR_MESSAGES.conflict
  if (status === 429) return ERROR_MESSAGES.tooManyRequests
  if (status === 422)
    return 'Please review the highlighted fields and try again.'
  if (status >= 500) return ERROR_MESSAGES.server
  return ERROR_MESSAGES.unexpected
}

function resolveMessage(
  code: string | undefined,
  rawMessage: string | undefined,
  status: number | undefined,
): string {
  if (code && rawMessage && SAFE_ERROR_CODES.includes(code)) return rawMessage
  if (status !== undefined) return genericMessageForStatus(status)
  return ERROR_MESSAGES.unexpected
}

export function buildError(
  type: ApiErrorType,
  message: string,
  extra: Partial<ApiError> = {},
): ApiError {
  const apiError = new Error(message) as ApiError
  apiError.name = 'ApiError'
  apiError.type = type
  apiError.causedByCancel = type === 'canceled'
  Object.assign(apiError, extra)
  apiError.isAuth = apiError.status === 401 || apiError.status === 403
  apiError.isForbidden = apiError.status === 403
  return apiError
}

function devWarn(apiError: ApiError): void {
  if (!envConfig.isDev) return
  const parts: string[] = [apiError.type]
  if (apiError.status !== undefined) parts.push(String(apiError.status))
  if (apiError.code) parts.push(apiError.code)
  console.warn(`[api] ${parts.join(' ')}`)
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && error.name === 'ApiError'
}

export function normalizeError(error: unknown): ApiError {
  if (isApiError(error)) return error

  const candidate = error as AxiosError<unknown> | null | undefined
  const code = candidate?.code
  const status = candidate?.response?.status
  const data = candidate?.response?.data

  if (axios.isCancel(error) || code === CANCELED_CODE) {
    const canceled = buildError('canceled', '', { code })
    devWarn(canceled)
    return canceled
  }

  if (code === 'ECONNABORTED') {
    const timeout = buildError('timeout', ERROR_MESSAGES.timeout, { code })
    devWarn(timeout)
    return timeout
  }

  if (!candidate?.response) {
    const network = buildError('network', ERROR_MESSAGES.network, { code })
    devWarn(network)
    return network
  }

  const parsed = parseBody(data)

  if (parsed) {
    const business = buildError(
      'business',
      resolveMessage(parsed.code, parsed.message, status),
      {
        status,
        code: parsed.code,
        fields: parsed.fields,
        rawMessage: parsed.message,
      },
    )
    devWarn(business)
    return business
  }

  const http = buildError('http', genericMessageForStatus(status ?? 0), {
    status,
  })
  devWarn(http)
  return http
}
