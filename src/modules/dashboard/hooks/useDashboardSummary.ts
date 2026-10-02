import { getDashboardSummary } from '../services'
import { useDashboardQuery } from './useDashboardQuery'

export function useDashboardSummary() {
  const { data, isLoading, error, reload } =
    useDashboardQuery(getDashboardSummary)

  return { summary: data, isLoading, error, reload }
}
