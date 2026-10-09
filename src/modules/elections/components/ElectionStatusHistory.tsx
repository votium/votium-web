import { useId } from 'react'
import {
  Badge,
  EmptyState,
  Timeline,
  TimelineItem,
} from '@/shared/components/ui'
import { formatDateTime } from '@/shared/utils/formatters'
import { electionStatusBadgeMeta } from '../election.constants'
import type { ElectionStatusHistoryEntry } from '../types'

interface ElectionStatusHistoryProps {
  statusHistory: ElectionStatusHistoryEntry[]
}

export function ElectionStatusHistory({
  statusHistory,
}: ElectionStatusHistoryProps) {
  const titleId = useId()
  const currentIndex = statusHistory.length - 1

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Historial de estados
      </h2>

      {statusHistory.length === 0 ? (
        <EmptyState title="Sin registros de cambios de estado" />
      ) : (
        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <Timeline ariaLabel="Historial de estados">
            {statusHistory.map((entry, index) => {
              const meta = electionStatusBadgeMeta(entry.status)
              return (
                <TimelineItem
                  key={`${entry.status}-${entry.timestamp.getTime()}-${index}`}
                  current={index === currentIndex}
                  last={index === currentIndex}
                  title={
                    <Badge variant={meta.variant} dot={meta.dot}>
                      {meta.label}
                    </Badge>
                  }
                  timestamp={
                    <time dateTime={entry.timestamp.toISOString()}>
                      {formatDateTime(entry.timestamp)}
                    </time>
                  }
                />
              )
            })}
          </Timeline>
        </div>
      )}
    </section>
  )
}

export type { ElectionStatusHistoryProps }
