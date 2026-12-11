import { getLifecycleReport } from '../services'
import { useReportQuery } from './useReportQuery'

export function useLifecycleReport(electionId: string | undefined) {
  const { data, isLoading, error, reload } = useReportQuery(
    getLifecycleReport,
    electionId,
  )
  return { report: data, isLoading, error, reload }
}
