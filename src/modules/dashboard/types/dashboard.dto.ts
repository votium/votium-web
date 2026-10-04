import type { UpcomingDays } from './dashboard.types'

export type DashboardEnvelope<T> = T | { data?: T }

export interface DashboardSummaryResponse {
  electionsCount?: number
  electorsCount?: number
  candidatesCount?: number
}

export type DashboardSummaryPayload =
  DashboardEnvelope<DashboardSummaryResponse>

/**
 * El endpoint declara una clave por estado de elección (`PENDING`,
 * `CREATED`, `ACTIVE`, `CLOSED`, `PUBLISHED`). Se indexa por `string` porque
 * el nombre exacto de cada clave lo define el backend; `toStatusCounts` las
 * normaliza a `ElectionStatusKey`.
 */
export type ElectionStatusCountsResponse = Record<string, number | undefined>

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
