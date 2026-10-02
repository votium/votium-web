import { getElectionStatusCounts } from '../services'
import { useDashboardQuery } from './useDashboardQuery'

export function useElectionStatusCounts() {
  const { data, isLoading, error, reload } = useDashboardQuery(
    getElectionStatusCounts,
  )

  return { counts: data, isLoading, error, reload }
}
