import type {
  DashboardTotals,
  ElectionStatusCounts,
  ElectionStatusKey,
  RecentActivityEntry,
  UpcomingElection,
} from '../types'
import type {
  DashboardSummaryResponse,
  ElectionStatusCountsResponse,
  RecentActivityDTO,
  UpcomingElectionDTO,
} from '../types'

const ELECTION_STATUS_KEYS: ElectionStatusKey[] = [
  'PENDING',
  'CREATED',
  'ACTIVE',
  'CLOSED',
  'PUBLISHED',
]

/** Alias tolerado porque el backend nombra el estado en curso como `ACTIVED`. */
const ELECTION_STATUS_ALIASES: Record<string, ElectionStatusKey> = {
  ACTIVED: 'ACTIVE',
}

function toCount(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function toPercentage(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
}

function normalizeStatusKey(rawKey: string): ElectionStatusKey | null {
  const key = rawKey.trim().toUpperCase()
  const resolved = ELECTION_STATUS_ALIASES[key] ?? key
  return ELECTION_STATUS_KEYS.includes(resolved as ElectionStatusKey)
    ? (resolved as ElectionStatusKey)
    : null
}

export const dashboardMapper = {
  toSummary(dto: DashboardSummaryResponse): DashboardTotals {
    return {
      electionsCount: toCount(dto.electionsCount),
      electorsCount: toCount(dto.electorsCount),
      candidatesCount: toCount(dto.candidatesCount),
    }
  },
  toStatusCounts(dto: ElectionStatusCountsResponse): ElectionStatusCounts {
    const counts = {} as Record<string, number>
    for (const [rawKey, value] of Object.entries(dto)) {
      const key = normalizeStatusKey(rawKey)
      if (key) counts[key] = toCount(value)
    }
    return {
      PENDING: toCount(counts.PENDING),
      CREATED: toCount(counts.CREATED),
      ACTIVE: toCount(counts.ACTIVE),
      CLOSED: toCount(counts.CLOSED),
      PUBLISHED: toCount(counts.PUBLISHED),
    }
  },
  toUpcomingElection(dto: UpcomingElectionDTO): UpcomingElection {
    return {
      id: dto.id,
      name: dto.name,
      description: dto.description ?? '',
      startDate: new Date(dto.startDate),
      timeUntilStart: dto.timeUntilStart ?? '',
      configurationPercentage: toPercentage(dto.configurationPercentage),
    }
  },
  toUpcomingElectionList(dtos: UpcomingElectionDTO[]): UpcomingElection[] {
    return dtos.map(dashboardMapper.toUpcomingElection)
  },
  toActivityEntry(dto: RecentActivityDTO, index: number): RecentActivityEntry {
    return {
      id: dto.id ?? `activity-${index}`,
      action: dto.action,
      resource: {
        type: dto.resource?.type ?? '',
        name: dto.resource?.name ?? '',
      },
      user: { name: dto.user?.name ?? '' },
      occurredAt: new Date(dto.occurredAt),
    }
  },
  toActivityEntryList(dtos: RecentActivityDTO[]): RecentActivityEntry[] {
    return dtos.map((dto, index) => dashboardMapper.toActivityEntry(dto, index))
  },
}
