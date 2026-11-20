import { parseElectionDateTime } from './election-date-time'
import type {
  ElectorElectionCategoryKey,
  ElectorElectionClassification,
  ElectorElectionHistoryItem,
  ElectorElectionsFilters,
} from '../types'

const STATUS_RANK: Record<string, number> = {
  PENDING: 1,
  CREATED: 2,
  ACTIVE: 3,
  CLOSED: 4,
  PUBLISHED: 5,
  CANCELLED: 6,
}

const CATEGORY_KEYS: readonly ElectorElectionCategoryKey[] = [
  'participations',
  'available',
  'finished',
]

export interface ElectorElectionMergeResult {
  items: ElectorElectionHistoryItem[]
  /** Hubo copias del mismo `id` con estado o participación distintos. */
  hasConflicts: boolean
}

function dateTimeValue(date: string, time: string): number {
  return parseElectionDateTime(date, time)?.getTime() ?? 0
}

function endTimeValue(item: ElectorElectionHistoryItem): number {
  return dateTimeValue(item.endDate, item.endTime)
}

function latestDate(a: Date | null, b: Date | null): Date | null {
  if (!a) return b
  if (!b) return a
  return a.getTime() >= b.getTime() ? a : b
}

/** Combina listas por `id`; la participación se resuelve con OR lógico. */
export function mergeElectorElectionSnapshots(
  lists: readonly (readonly ElectorElectionHistoryItem[])[],
): ElectorElectionMergeResult {
  const byId = new Map<string, ElectorElectionHistoryItem>()
  let hasConflicts = false

  for (const list of lists) {
    for (const incoming of list) {
      const current = byId.get(incoming.id)
      if (!current) {
        byId.set(incoming.id, incoming)
        continue
      }

      const statusConflict = current.currentStatus !== incoming.currentStatus
      const participationConflict = current.hasVoted !== incoming.hasVoted
      if (statusConflict || participationConflict) hasConflicts = true

      const currentRank = STATUS_RANK[current.currentStatus] ?? 0
      const incomingRank = STATUS_RANK[incoming.currentStatus] ?? 0
      const currentStatus =
        incomingRank >= currentRank
          ? incoming.currentStatus
          : current.currentStatus

      byId.set(incoming.id, {
        ...current,
        currentStatus,
        hasVoted: current.hasVoted || incoming.hasVoted,
        participationDate: latestDate(
          current.participationDate,
          incoming.participationDate,
        ),
        registeredVoters: Math.max(
          current.registeredVoters,
          incoming.registeredVoters,
        ),
      })
    }
  }

  return { items: [...byId.values()], hasConflicts }
}

function sortParticipations(
  a: ElectorElectionHistoryItem,
  b: ElectorElectionHistoryItem,
): number {
  const aDate = a.participationDate?.getTime() ?? endTimeValue(a)
  const bDate = b.participationDate?.getTime() ?? endTimeValue(b)
  return bDate - aDate
}

function sortAvailable(
  a: ElectorElectionHistoryItem,
  b: ElectorElectionHistoryItem,
): number {
  return endTimeValue(a) - endTimeValue(b)
}

function sortFinished(
  a: ElectorElectionHistoryItem,
  b: ElectorElectionHistoryItem,
): number {
  return endTimeValue(b) - endTimeValue(a)
}

/** Clasifica de forma excluyente después de deduplicar. */
export function classifyElectorElections(
  items: readonly ElectorElectionHistoryItem[],
): ElectorElectionClassification {
  const classification: ElectorElectionClassification = {
    participations: [],
    available: [],
    finished: [],
    unclassified: [],
  }

  for (const item of items) {
    if (item.hasVoted) {
      classification.participations.push(item)
      continue
    }

    if (item.currentStatus === 'CREATED' || item.currentStatus === 'ACTIVE') {
      classification.available.push(item)
      continue
    }

    if (item.currentStatus === 'CLOSED' || item.currentStatus === 'PUBLISHED') {
      classification.finished.push(item)
      continue
    }

    classification.unclassified.push(item)
  }

  classification.participations.sort(sortParticipations)
  classification.available.sort(sortAvailable)
  classification.finished.sort(sortFinished)
  classification.unclassified.sort(sortFinished)

  return classification
}

/** Aplica los filtros locales de código y rango de fechas. */
export function filterElectorElections(
  items: readonly ElectorElectionHistoryItem[],
  filters: ElectorElectionsFilters,
): ElectorElectionHistoryItem[] {
  const code = filters.electionCode.trim().toLowerCase()
  const { startDate, endDate } = filters

  if (!code && !startDate && !endDate) return [...items]

  return items.filter((item) => {
    if (code && !item.electionCode.toLowerCase().includes(code)) return false
    if (startDate && item.startDate < startDate) return false
    if (endDate && item.endDate > endDate) return false
    return true
  })
}

export function isElectorElectionCategoryKey(
  value: string | null,
): value is ElectorElectionCategoryKey {
  return (
    value !== null &&
    CATEGORY_KEYS.includes(value as ElectorElectionCategoryKey)
  )
}

/** Ejecuta `worker` con un máximo de tareas simultáneas, conservando el orden. */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length)
  const limit = Math.max(1, Math.min(concurrency, items.length))
  let nextIndex = 0

  async function run(): Promise<void> {
    while (nextIndex < items.length) {
      const index = nextIndex
      nextIndex += 1
      try {
        results[index] = {
          status: 'fulfilled',
          value: await worker(items[index]),
        }
      } catch (reason) {
        results[index] = { status: 'rejected', reason }
      }
    }
  }

  await Promise.all(Array.from({ length: limit }, () => run()))
  return results
}
