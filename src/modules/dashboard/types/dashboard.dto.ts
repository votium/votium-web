import type { ElectionStatusKey, UpcomingDays } from './dashboard.types'

export type DashboardEnvelope<T> = T | { data?: T }

export interface DashboardSummaryResponse {
  electionsCount?: number
  electorsCount?: number
  candidatesCount?: number
}

export type DashboardSummaryPayload =
  DashboardEnvelope<DashboardSummaryResponse>

export type ElectionStatusCountsResponse = Partial<
  Record<ElectionStatusKey, number>
>

export interface UpcomingElectionDTO {
  id: string
  name: string
  description?: string | null
  startDate: string
  timeUntilStart?: string | null
  configurationPercentage?: number | null
}

export type UpcomingElectionsResponse = DashboardEnvelope<UpcomingElectionDTO[]>

export interface RecentActivityResourceDTO {
  type: string
  name?: string | null
}

export interface RecentActivityUserDTO {
  name?: string | null
}

export interface RecentActivityDTO {
  id?: string
  action: string
  resource: RecentActivityResourceDTO
  user?: RecentActivityUserDTO | null
  occurredAt: string
}

export type RecentActivityResponse = DashboardEnvelope<RecentActivityDTO[]>

export interface UpcomingElectionsParams {
  days: UpcomingDays
}
