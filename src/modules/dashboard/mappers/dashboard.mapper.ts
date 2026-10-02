import type {
  DashboardTotals,
  ElectionStatusCounts,
  RecentActivityEntry,
  UpcomingElection,
} from '../types'
import type {
  DashboardSummaryResponse,
  ElectionStatusCountsResponse,
  RecentActivityDTO,
  UpcomingElectionDTO,
} from '../types'

function toCount(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function toPercentage(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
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
    const counts: ElectionStatusCounts = {
      created: toCount(dto.created),
      published: toCount(dto.published),
      active: toCount(dto.active),
      closed: toCount(dto.closed),
    }
    if (typeof dto.pending === 'number') {
      counts.pending = toCount(dto.pending)
    }
    return counts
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
