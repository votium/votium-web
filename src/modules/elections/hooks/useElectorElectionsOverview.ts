import { useCallback, useEffect, useMemo, useState } from 'react'
import { normalizeError } from '@/shared/lib/api'
import type { ApiError } from '@/shared/types/api.types'
import {
  ELECTOR_ELECTION_ALL_STATUSES,
  ELECTOR_ELECTION_CATEGORY_META,
  ELECTOR_ELECTIONS_SNAPSHOT_CONCURRENCY,
  ELECTOR_ELECTIONS_SNAPSHOT_LIMIT,
} from '../election.constants'
import {
  classifyElectorElections,
  mapWithConcurrency,
  mergeElectorElectionSnapshots,
} from '../lib/elector-elections'
import { getElectorElectionHistory } from '../services'
import type {
  ElectorElectionCategoryKey,
  ElectorElectionCategoryState,
  ElectorElectionClassification,
  ElectorElectionHistoryFilters,
  ElectorElectionHistoryItem,
  ElectionStatusKey,
} from '../types'

const EMPTY_FILTERS: ElectorElectionHistoryFilters = {
  electionCode: '',
  status: '',
  startDate: '',
  endDate: '',
}

interface StatusSnapshot {
  status: ElectionStatusKey
  items: ElectorElectionHistoryItem[]
  total: number
  error: ApiError | null
  hasLoaded: boolean
}

interface StatusLoadResult {
  status: ElectionStatusKey
  items: ElectorElectionHistoryItem[]
  total: number
  error: ApiError | null
}

interface OverviewSnapshot {
  categories: Record<ElectorElectionCategoryKey, ElectorElectionCategoryState>
  classification: ElectorElectionClassification
  totalElections: number
  isPartial: boolean
  hasAnyError: boolean
  hasAnySuccess: boolean
}

function createInitialSnapshots(): Record<ElectionStatusKey, StatusSnapshot> {
  return {
    PENDING: emptyStatus('PENDING'),
    FINALIZING: emptyStatus('FINALIZING'),
    SYNC_ERROR: emptyStatus('SYNC_ERROR'),
    CREATED: emptyStatus('CREATED'),
    ACTIVE: emptyStatus('ACTIVE'),
    CLOSED: emptyStatus('CLOSED'),
    PUBLISHED: emptyStatus('PUBLISHED'),
    CANCELLED: emptyStatus('CANCELLED'),
  }
}

function emptyStatus(status: ElectionStatusKey): StatusSnapshot {
  return { status, items: [], total: 0, error: null, hasLoaded: false }
}

async function loadStatusSnapshot(
  electorId: string,
  status: ElectionStatusKey,
): Promise<StatusLoadResult> {
  const filters: ElectorElectionHistoryFilters = { ...EMPTY_FILTERS, status }

  try {
    const first = await getElectorElectionHistory(
      electorId,
      filters,
      1,
      ELECTOR_ELECTIONS_SNAPSHOT_LIMIT,
    )
    const remainingPages = Array.from(
      { length: Math.max(0, first.totalPages - 1) },
      (_, index) => index + 2,
    )

    if (remainingPages.length === 0) {
      return { status, items: first.elections, total: first.total, error: null }
    }

    const pageResults = await mapWithConcurrency(
      remainingPages,
      ELECTOR_ELECTIONS_SNAPSHOT_CONCURRENCY,
      (page) =>
        getElectorElectionHistory(
          electorId,
          filters,
          page,
          ELECTOR_ELECTIONS_SNAPSHOT_LIMIT,
        ),
    )
    const items = [...first.elections]
    let error: ApiError | null = null

    for (const result of pageResults) {
      if (result.status === 'fulfilled') {
        items.push(...result.value.elections)
      } else if (!error) {
        error = normalizeError(result.reason)
      }
    }

    return { status, items, total: first.total, error }
  } catch (caught: unknown) {
    return { status, items: [], total: 0, error: normalizeError(caught) }
  }
}

/**
 * Construye una instantánea de las elecciones visibles del votante consultando
 * cada estado del backend, deduplicando y clasificando antes de paginar.
 */
export function useElectorElectionsOverview(electorId: string) {
  const [snapshots, setSnapshots] = useState<
    Record<ElectionStatusKey, StatusSnapshot>
  >(createInitialSnapshots)
  const [isLoading, setIsLoading] = useState(Boolean(electorId))
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)
  const [hasConsistencyIssue, setHasConsistencyIssue] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    if (!electorId) {
      return undefined
    }

    let active = true

    const run = async () => {
      setIsLoading(true)

      const results = await Promise.all(
        ELECTOR_ELECTION_ALL_STATUSES.map((status) =>
          loadStatusSnapshot(electorId, status),
        ),
      )

      let nextConsistencyIssue = false
      try {
        const global = await getElectorElectionHistory(
          electorId,
          EMPTY_FILTERS,
          1,
          1,
        )
        const allComplete = results.every((result) => result.error === null)
        const statusTotal = results.reduce(
          (total, result) => total + result.total,
          0,
        )
        nextConsistencyIssue = allComplete && global.total !== statusTotal
      } catch {
        nextConsistencyIssue = false
      }

      if (!active) return

      setSnapshots((previous) => {
        const next = { ...previous }
        for (const result of results) {
          const current = previous[result.status]
          next[result.status] = {
            status: result.status,
            items:
              result.error && current.items.length > 0
                ? current.items
                : result.items,
            total: result.total,
            error: result.error,
            hasLoaded: true,
          }
        }
        return next
      })
      setHasConsistencyIssue(nextConsistencyIssue)
      setHasLoadedOnce(true)
      setIsLoading(false)
    }

    void run()

    return () => {
      active = false
    }
  }, [electorId, reloadKey])

  const snapshot = useMemo<OverviewSnapshot>(() => {
    const merge = mergeElectorElectionSnapshots(
      ELECTOR_ELECTION_ALL_STATUSES.map((status) => snapshots[status].items),
    )
    const classification = classifyElectorElections(merge.items)
    const statusSnapshots = Object.values(snapshots)
    const hasAnyError = statusSnapshots.some(
      (status) => status.hasLoaded && status.error !== null,
    )
    const hasAnySuccess = statusSnapshots.some(
      (status) => status.hasLoaded && status.error === null,
    )
    const isInitialLoading = isLoading && !hasLoadedOnce
    const isPartial = hasAnyError || hasConsistencyIssue || merge.hasConflicts

    const buildCategory = (
      key: ElectorElectionCategoryKey,
    ): ElectorElectionCategoryState => {
      const contributing = ELECTOR_ELECTION_CATEGORY_META[
        key
      ].contributingStatuses.map((status) => snapshots[status])
      const allFailed =
        contributing.length > 0 &&
        contributing.every((status) => status.hasLoaded && status.error)
      const anyFailed = contributing.some(
        (status) => status.hasLoaded && status.error,
      )

      return {
        key,
        items: classification[key],
        isLoading: isInitialLoading,
        isPartial: anyFailed || hasConsistencyIssue || merge.hasConflicts,
        error: allFailed
          ? (contributing.find((status) => status.error)?.error ?? null)
          : null,
      }
    }

    return {
      categories: {
        participations: buildCategory('participations'),
        available: buildCategory('available'),
        finished: buildCategory('finished'),
      },
      classification,
      totalElections: merge.items.length,
      isPartial,
      hasAnyError,
      hasAnySuccess,
    }
  }, [snapshots, isLoading, hasLoadedOnce, hasConsistencyIssue])

  return {
    categories: snapshot.categories,
    unclassified: snapshot.classification.unclassified,
    totalElections: snapshot.totalElections,
    isPartial: snapshot.isPartial,
    hasAnyError: snapshot.hasAnyError,
    hasAnySuccess: snapshot.hasAnySuccess,
    isLoading,
    isInitialLoading: isLoading && !hasLoadedOnce,
    isRefreshing: isLoading && hasLoadedOnce,
    hasLoaded: hasLoadedOnce,
    reload,
  }
}

export type { OverviewSnapshot }
