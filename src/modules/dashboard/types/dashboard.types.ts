export interface DashboardTotals {
  electionsCount: number
  electorsCount: number
  candidatesCount: number
}

export type ElectionStatusKey =
  'PENDING' | 'CREATED' | 'ACTIVE' | 'CLOSED' | 'PUBLISHED'

export interface ElectionStatusCounts {
  PENDING: number
  CREATED: number
  ACTIVE: number
  CLOSED: number
  PUBLISHED: number
}

export type UpcomingDays = 30 | 60 | 90

export interface UpcomingElection {
  id: string
  name: string
  description: string
  startDate: Date
  timeUntilStart: string
  configurationPercentage: number
}

export interface RecentActivityResource {
  type: string
  name: string
}

export interface RecentActivityUser {
  name: string
}

export interface RecentActivityEntry {
  id: string
  action: string
  resource: RecentActivityResource
  user: RecentActivityUser
  occurredAt: Date
}
