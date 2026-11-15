export interface LogEntry {
  id: string
  userId: string
  action: string
  reason: string
  details: string | null
  timestamp: Date
}

export interface LogFilters {
  userId: string
  startDate: string
  endDate: string
}
