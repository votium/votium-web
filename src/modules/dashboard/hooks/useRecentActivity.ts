import { RECENT_ACTIVITY_LIMIT } from '../dashboard.constants'
import { getRecentActivity } from '../services'
import { useDashboardQuery } from './useDashboardQuery'

export function useRecentActivity() {
  const { data, isLoading, error, reload } =
    useDashboardQuery(getRecentActivity)

  return {
    entries: data ? data.slice(0, RECENT_ACTIVITY_LIMIT) : null,
    isLoading,
    error,
    reload,
  }
}
