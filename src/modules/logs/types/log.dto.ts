export interface LogDTO {
  id: string
  userName: string | null
  action: string
  reason?: string | null
  details?: string | null
  timestamp: string
}

export interface LogsMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface LogsListResponse {
  data: LogDTO[]
  meta: LogsMeta
}

export interface LogQueryParams {
  userId?: string
  startDate?: string
  endDate?: string
  page: number
  limit: number
}
