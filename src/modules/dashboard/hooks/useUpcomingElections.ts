import { useCallback, useState } from 'react'
import {
  DEFAULT_UPCOMING_DAYS,
  UPCOMING_DAYS_OPTIONS,
} from '../dashboard.constants'
import { getUpcomingElections } from '../services'
import type { UpcomingDays } from '../types'
import { useDashboardQuery } from './useDashboardQuery'

function isUpcomingDays(value: number): value is UpcomingDays {
  return UPCOMING_DAYS_OPTIONS.includes(value as UpcomingDays)
}

export function useUpcomingElections() {
  const [days, setDaysState] = useState<UpcomingDays>(DEFAULT_UPCOMING_DAYS)

  const setDays = useCallback((value: number) => {
    if (!isUpcomingDays(value)) return
    setDaysState(value)
  }, [])

  const load = useCallback(() => getUpcomingElections(days), [days])
  const { data, isLoading, error, reload } = useDashboardQuery(load)

  return {
    elections: data,
    days,
    setDays,
    isLoading,
    error,
    reload,
  }
}
