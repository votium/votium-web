import { getParticipationReport } from '../services'
import { useReportQuery } from './useReportQuery'

export function useParticipationReport(
  electionId: string | undefined,
  enabled: boolean,
) {
  const { data, isLoading, error, reload } = useReportQuery(
    getParticipationReport,
    electionId,
    enabled,
  )
  return { report: data, isLoading, error, reload }
}
