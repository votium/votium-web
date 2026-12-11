import { getParticipationByProgramReport } from '../services'
import { useReportQuery } from './useReportQuery'

export function useParticipationByProgramReport(
  electionId: string | undefined,
  enabled: boolean,
) {
  const { data, isLoading, error, reload } = useReportQuery(
    getParticipationByProgramReport,
    electionId,
    enabled,
  )
  return { report: data, isLoading, error, reload }
}
