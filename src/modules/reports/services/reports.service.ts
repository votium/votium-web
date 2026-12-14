import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import { routeTo } from '@/shared/utils/routes'
import { reportsMapper } from '../mappers'
import type {
  LifecycleReport,
  LifecycleReportDTO,
  ParticipationByProgramReport,
  ParticipationByProgramReportDTO,
  ParticipationReport,
  ParticipationReportDTO,
} from '../types'

export async function getParticipationReport(
  electionId: string,
): Promise<ParticipationReport> {
  const { data } = await apiClient.get<ParticipationReportDTO>(
    routeTo(API_ENDPOINTS.reports.participation, { electionId }),
  )
  return reportsMapper.toParticipation(data)
}

export async function getParticipationByProgramReport(
  electionId: string,
): Promise<ParticipationByProgramReport> {
  const { data } = await apiClient.get<ParticipationByProgramReportDTO>(
    routeTo(API_ENDPOINTS.reports.participationByProgram, { electionId }),
  )
  return reportsMapper.toParticipationByProgram(data)
}

export async function getLifecycleReport(
  electionId: string,
): Promise<LifecycleReport> {
  const { data } = await apiClient.get<LifecycleReportDTO>(
    routeTo(API_ENDPOINTS.reports.lifecycle, { electionId }),
  )
  return reportsMapper.toLifecycle(data)
}
