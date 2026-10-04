import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { dashboardMapper } from '../mappers'
import type {
  DashboardEnvelope,
  DashboardSummaryPayload,
  DashboardSummaryResponse,
  DashboardTotals,
  ElectionStatusCounts,
  ElectionStatusCountsResponse,
  RecentActivityDTO,
  RecentActivityEntry,
  RecentActivityResponse,
  UpcomingDays,
  UpcomingElection,
  UpcomingElectionDTO,
  UpcomingElectionsResponse,
} from '../types'

function unwrap<T>(payload: DashboardEnvelope<T>): T | null {
  if (
    payload !== null &&
    typeof payload === 'object' &&
    !Array.isArray(payload) &&
    'data' in payload
  ) {
    const wrapper = payload as { data?: T }
    return wrapper.data ?? null
  }
  return payload as T
}

export async function getDashboardSummary(): Promise<DashboardTotals> {
  const { data } = await apiClient.get<DashboardSummaryPayload>(
    API_ENDPOINTS.dashboard.summary,
  )
  const payload = unwrap<DashboardSummaryResponse>(data)
  return dashboardMapper.toSummary(payload ?? {})
}

export async function getElectionStatusCounts(): Promise<ElectionStatusCounts> {
  const { data } = await apiClient.get<
    DashboardEnvelope<ElectionStatusCountsResponse>
  >(API_ENDPOINTS.dashboard.electionsStatus)
  const payload = unwrap<ElectionStatusCountsResponse>(data)
  return dashboardMapper.toStatusCounts(payload ?? {})
}

export async function getUpcomingElections(
  days: UpcomingDays,
): Promise<UpcomingElection[]> {
  const { data } = await apiClient.get<UpcomingElectionsResponse>(
    API_ENDPOINTS.dashboard.upcoming,
    { params: { days } },
  )
  const payload = unwrap<UpcomingElectionDTO[]>(data)
  return dashboardMapper.toUpcomingElectionList(payload ?? [])
}

export async function getRecentActivity(): Promise<RecentActivityEntry[]> {
  const { data } = await apiClient.get<RecentActivityResponse>(
    API_ENDPOINTS.dashboard.recentActivity,
  )
  const payload = unwrap<RecentActivityDTO[]>(data)
  return dashboardMapper.toActivityEntryList(payload ?? [])
}
