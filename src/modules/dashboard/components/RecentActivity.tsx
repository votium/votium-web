import { Link } from 'react-router-dom'
import { CalendarDays, History, User } from 'lucide-react'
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
import { DashboardSection } from './DashboardSection'
import type { RecentActivityEntry } from '../types'

interface ActivityItemProps {
  entry: RecentActivityEntry
}

function ActivityItem({ entry }: ActivityItemProps) {
  const actionLabel = ACTIVITY_ACTION_LABELS[entry.action]
  const resourceLabel = ACTIVITY_RESOURCE_LABELS[entry.resource.type]
  const actor = entry.user.name || SYSTEM_ACTOR_LABEL

  return (
    <li className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 space-y-1.5">
        <Badge
          variant={actionLabel ? 'info' : 'neutral'}
          size="sm"
          className="max-w-full"
        >
          {actionLabel ?? entry.action}
        </Badge>
        <p className="truncate text-sm text-neutral-700">
          <span className="font-medium text-neutral-900">
            {resourceLabel ?? entry.resource.type}
          </span>
          {entry.resource.name ? ` · ${entry.resource.name}` : ''}
        </p>
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600 tabular-nums sm:shrink-0 sm:justify-end sm:text-sm">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <User
            className="h-3.5 w-3.5 shrink-0 text-neutral-500"
            aria-hidden="true"
          />
          <span className="min-w-0 truncate">{actor}</span>
        </span>
        <span aria-hidden="true" className="text-neutral-400">
          ·
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays
            className="h-3.5 w-3.5 shrink-0 text-neutral-500"
            aria-hidden="true"
          />
          {formatDate(entry.occurredAt)}
        </span>
      </p>
    </li>
  )
}

function ActivitySkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando actividad reciente…</p>
      <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-neutral-50">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="bg-white px-4 py-4 sm:py-3"
          >
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function RecentActivity() {
  const { entries, isLoading, error, reload } = useRecentActivity()

  return (
    <DashboardSection
      title="Actividad reciente"
      description="Últimas acciones registradas en el sistema."
      icon={History}
      tone="muted"
      aside={
        <Link
          to={ROUTES.protected.management.logs}
          className="focus-visible:ring-primary-500 text-primary-700 inline-flex min-h-11 items-center rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          Ver todos los registros
        </Link>
      }
    >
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
          <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
            {entries.map((entry) => (
              <ActivityItem key={entry.id} entry={entry} />
            ))}
          </ul>
        )
      )}
    </DashboardSection>
  )
}
