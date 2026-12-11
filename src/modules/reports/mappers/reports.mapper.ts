import type {
  ElectionStatusKey,
  LifecycleActor,
  LifecycleActorDTO,
  LifecycleReport,
  LifecycleReportDTO,
  ParticipationByProgramReport,
  ParticipationByProgramReportDTO,
  ParticipationMetrics,
  ParticipationReport,
  ParticipationReportDTO,
  ProgramParticipationDTO,
  ReportElection,
  ReportElectionDTO,
} from '../types'

/**
 * Se declaran aquí porque los módulos son autónomos: no se importa
 * `electionMapper` desde `modules/elections`.
 */
const ELECTION_STATUS_KEYS: readonly ElectionStatusKey[] = [
  'PENDING',
  'FINALIZING',
  'SYNC_ERROR',
  'CREATED',
  'ACTIVE',
  'CLOSED',
  'PUBLISHED',
  'CANCELLED',
]

const ELECTION_STATUS_ALIASES: Record<string, ElectionStatusKey> = {
  CANCELED: 'CANCELLED',
}

function toCount(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function toRate(value: number | undefined): number {
  return Math.min(100, Math.max(0, toCount(value)))
}

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function toMetrics(dto: Partial<ParticipationMetrics>): ParticipationMetrics {
  return {
    enabled: toCount(dto.enabled),
    voted: toCount(dto.voted),
    notVoted: toCount(dto.notVoted),
    participationRate: toRate(dto.participationRate),
    abstentionRate: toRate(dto.abstentionRate),
  }
}

function toActor(dto: LifecycleActorDTO | undefined): LifecycleActor {
  if (dto?.type === 'USER') {
    return { type: 'USER', id: dto.id, name: dto.name }
  }
  return { type: 'SYSTEM' }
}

export const reportsMapper = {
  /** Valor desconocido → `PENDING` (mismo fallback que el detalle). */
  toStatusKey(value: string | undefined): ElectionStatusKey {
    const raw = (value ?? '').trim().toUpperCase()
    const resolved = ELECTION_STATUS_ALIASES[raw] ?? raw
    return ELECTION_STATUS_KEYS.includes(resolved as ElectionStatusKey)
      ? (resolved as ElectionStatusKey)
      : 'PENDING'
  },
  toElection(dto: ReportElectionDTO): ReportElection {
    return {
      id: dto.id,
      name: dto.name,
      electionCode: dto.electionCode,
      status: reportsMapper.toStatusKey(dto.status),
    }
  },
  toParticipation(dto: ParticipationReportDTO): ParticipationReport {
    return {
      election: reportsMapper.toElection(dto.election),
      ...toMetrics(dto),
    }
  },
  toParticipationByProgram(
    dto: ParticipationByProgramReportDTO,
  ): ParticipationByProgramReport {
    return {
      election: reportsMapper.toElection(dto.election),
      programs: (dto.programs ?? []).map(
        (program: ProgramParticipationDTO) => ({
          programCode: program.programCode,
          ...toMetrics(program),
        }),
      ),
    }
  },
  toLifecycle(dto: LifecycleReportDTO): LifecycleReport {
    return {
      election: reportsMapper.toElection(dto.election),
      milestones: {
        createdAt: toDate(dto.election.createdAt),
        startedAt: toDate(dto.election.startedAt),
        closedAt: toDate(dto.election.closedAt),
        publishedAt: toDate(dto.election.publishedAt),
        canceledAt: toDate(dto.election.canceledAt),
      },
      transitions: (dto.transitions ?? []).map((transition) => ({
        fromStatus: transition.fromStatus,
        toStatus: transition.toStatus,
        changedAt: new Date(transition.changedAt),
        actor: toActor(transition.actor),
      })),
    }
  },
}
