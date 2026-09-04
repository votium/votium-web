export type ApiErrorType =
  'network' | 'timeout' | 'canceled' | 'business' | 'http' | 'unknown'

export interface FieldError {
  field: string
  message: string
}

export interface ApiError extends Error {
  type: ApiErrorType
  status?: number
  code?: string
  message: string
  rawMessage?: string
  fields?: FieldError[]
  isAuth: boolean
  isForbidden: boolean
  causedByCancel: boolean
}

export interface ApiPaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
