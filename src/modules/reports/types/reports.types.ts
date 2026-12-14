export type ElectionStatusKey =
  | 'PENDING'
  | 'FINALIZING'
  | 'SYNC_ERROR'
  | 'CREATED'
  | 'ACTIVE'
  | 'CLOSED'
  | 'PUBLISHED'
  | 'CANCELLED'

export interface ReportElection {
  id: string
  name: string
  electionCode: string
  status: ElectionStatusKey
}

export interface ParticipationMetrics {
  enabled: number
  voted: number
  notVoted: number
  participationRate: number
  abstentionRate: number
}

export interface ParticipationReport extends ParticipationMetrics {
  election: ReportElection
}

export interface ProgramParticipation extends ParticipationMetrics {
  programCode: string
}

export interface ParticipationByProgramReport {
  election: ReportElection
  programs: ProgramParticipation[]
}

export interface LifecycleMilestones {
  createdAt: Date | null
  startedAt: Date | null
  closedAt: Date | null
  publishedAt: Date | null
  canceledAt: Date | null
}

export type LifecycleActor =
  { type: 'USER'; id: string; name: string } | { type: 'SYSTEM' }

export interface LifecycleTransition {
  /** Clave cruda: se muestra tal cual si el backend envía un estado nuevo. */
  fromStatus: string
  toStatus: string
  changedAt: Date
  actor: LifecycleActor
}

export interface LifecycleReport {
  election: ReportElection
  milestones: LifecycleMilestones
  transitions: LifecycleTransition[]
}
