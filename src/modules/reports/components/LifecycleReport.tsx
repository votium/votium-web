import { useId } from 'react'
import { ArrowRight } from 'lucide-react'
import {
  Badge,
  Card,
  EmptyState,
  Timeline,
  TimelineItem,
} from '@/shared/components/ui'
import { formatDateTime } from '@/shared/utils/formatters'
import {
  LIFECYCLE_MILESTONES,
  REPORT_TEXTS,
  reportStatusBadgeMeta,
} from '../reports.constants'
import type {
  LifecycleActor,
  LifecycleMilestones,
  LifecycleReport as LifecycleReportModel,
} from '../types'

function StatusBadge({ status }: { status: string }) {
  const meta = reportStatusBadgeMeta(status)
  return (
    <Badge variant={meta.variant} dot={meta.dot}>
      {meta.label}
    </Badge>
  )
}

function actorLabel(actor: LifecycleActor): string {
  return actor.type === 'SYSTEM' ? REPORT_TEXTS.systemActor : actor.name
}

/**
 * Publicada y Cancelada son excluyentes: si una ocurrió se oculta la otra.
 * Si ninguna ocurrió se muestra Publicada pendiente («—»).
 */
function visibleMilestones(milestones: LifecycleMilestones) {
  const hidden: keyof LifecycleMilestones = milestones.canceledAt
    ? 'publishedAt'
    : 'canceledAt'
  return LIFECYCLE_MILESTONES.filter((milestone) => milestone.key !== hidden)
}

interface LifecycleReportProps {
  report: LifecycleReportModel
}

/** R8. Complementa (no reemplaza) el historial de estados del detalle. */
export function LifecycleReport({ report }: LifecycleReportProps) {
  const milestonesId = useId()
  const transitionsId = useId()
  const lastIndex = report.transitions.length - 1

  return (
    <div className="space-y-6">
      <section aria-labelledby={milestonesId} className="space-y-3">
        <h2
          id={milestonesId}
          className="text-lg font-semibold text-neutral-900"
        >
          Hitos
        </h2>
        <Card className="p-5">
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {visibleMilestones(report.milestones).map(({ key, label }) => {
              const date = report.milestones[key]
              return (
                <div key={key}>
                  <dt className="text-sm text-neutral-600">{label}</dt>
                  <dd className="mt-1 font-medium text-neutral-900">
                    {date ? (
                      <time dateTime={date.toISOString()}>
                        {formatDateTime(date)}
                      </time>
                    ) : (
                      <span aria-label="Sin fecha">
                        {REPORT_TEXTS.emptyMilestone}
                      </span>
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
        </Card>
      </section>

      <section aria-labelledby={transitionsId} className="space-y-3">
        <h2
          id={transitionsId}
          className="text-lg font-semibold text-neutral-900"
        >
          Cambios de estado
        </h2>
        {report.transitions.length === 0 ? (
          <EmptyState title={REPORT_TEXTS.noTransitions} />
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <Timeline ariaLabel="Cambios de estado">
              {report.transitions.map((transition, index) => (
                <TimelineItem
                  key={`${transition.toStatus}-${transition.changedAt.getTime()}-${index}`}
                  current={index === lastIndex}
                  last={index === lastIndex}
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={transition.fromStatus} />
                      <ArrowRight
                        className="h-4 w-4 text-neutral-500"
                        aria-label="a"
                      />
                      <StatusBadge status={transition.toStatus} />
                    </span>
                  }
                  timestamp={
                    <time dateTime={transition.changedAt.toISOString()}>
                      {formatDateTime(transition.changedAt)}
                    </time>
                  }
                  description={`Realizado por: ${actorLabel(transition.actor)}`}
                />
              ))}
            </Timeline>
          </div>
        )}
      </section>
    </div>
  )
}
