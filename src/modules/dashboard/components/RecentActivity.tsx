import { useId } from 'react'
import { Link } from 'react-router-dom'
import { History } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  SkeletonText,
} from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import { formatDate } from '@/shared/utils/formatters'
import {
  ACTIVITY_ACTION_LABELS,
  ACTIVITY_RESOURCE_LABELS,
  SYSTEM_ACTOR_LABEL,
} from '../dashboard.constants'
import { useRecentActivity } from '../hooks'
import type { RecentActivityEntry } from '../types'

interface ActivityItemProps {
  entry: RecentActivityEntry
}

function ActivityItem({ entry }: ActivityItemProps) {
  const actionLabel = ACTIVITY_ACTION_LABELS[entry.action]
  const resourceLabel = ACTIVITY_RESOURCE_LABELS[entry.resource.type]

  return (
    <li className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <Badge variant={actionLabel ? 'info' : 'neutral'} size="sm">
          {actionLabel ?? entry.action}
        </Badge>
        <span className="min-w-0 truncate text-sm text-neutral-700">
          {resourceLabel ?? entry.resource.type}
          {entry.resource.name ? ` · ${entry.resource.name}` : ''}
        </span>
      </div>
      <p className="text-sm text-neutral-600 tabular-nums sm:shrink-0">
        {entry.user.name || SYSTEM_ACTOR_LABEL} · {formatDate(entry.occurredAt)}
      </p>
    </li>
  )
}

function ActivitySkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando actividad reciente…</p>
      <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} aria-hidden="true" className="px-4 py-3">
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function RecentActivity() {
  const titleId = useId()
  const { entries, isLoading, error, reload } = useRecentActivity()

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
          Actividad reciente
        </h2>
        <Link
          to={ROUTES.protected.management.logs}
          className="focus-visible:ring-primary-500 text-primary-600 hover:text-primary-700 inline-flex min-h-11 items-center rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          Ver todos los registros
        </Link>
      </div>
      {isLoading ? (
        <ActivitySkeleton />
      ) : error ? (
        <div className="space-y-3">
          <Alert variant="error" title="No se pudo cargar la actividad">
            {error.status === 403 ? ERROR_MESSAGES.forbidden : error.message}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : entries && entries.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="Aún no hay actividad registrada"
          description="Las acciones realizadas en el sistema aparecerán aquí."
        />
      ) : (
        entries && (
          <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
            {entries.map((entry) => (
              <ActivityItem key={entry.id} entry={entry} />
            ))}
          </ul>
        )
      )}
    </section>
  )
}
