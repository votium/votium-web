/** Contratos de `GET /api/v1/reports/elections/:electionId/*` tal como llegan. */

export interface ReportElectionDTO {
  id: string
  name: string
  electionCode: string
  status: string
}

export interface ParticipationReportDTO {
  election: ReportElectionDTO
  enabled: number
  voted: number
  notVoted: number
  participationRate: number
  abstentionRate: number
}

export interface ProgramParticipationDTO {
  programCode: string
  enabled: number
  voted: number
  notVoted: number
  participationRate: number
  abstentionRate: number
}

export interface ParticipationByProgramReportDTO {
  election: ReportElectionDTO
  programs: ProgramParticipationDTO[]
}

export interface LifecycleElectionDTO extends ReportElectionDTO {
  createdAt: string | null
  startedAt: string | null
  closedAt: string | null
  publishedAt: string | null
  canceledAt: string | null
}

export type LifecycleActorDTO =
  { type: 'USER'; id: string; name: string } | { type: 'SYSTEM' }

export interface LifecycleTransitionDTO {
  fromStatus: string
  toStatus: string
  changedAt: string
  actor: LifecycleActorDTO
}

export interface LifecycleReportDTO {
  election: LifecycleElectionDTO
  transitions: LifecycleTransitionDTO[]
}
