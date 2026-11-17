import { useId } from 'react'
import type { ReactNode } from 'react'
import {
  ChartNoAxesColumnIncreasing,
  TriangleAlert,
  Users,
  Vote,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import {
  formatResultCount,
  formatResultPercentage,
} from '../lib/election-results'
import type { ElectionResults } from '../types'

interface MetricCardProps {
  icon: LucideIcon
  label: string
  value: string
  hint: string
  emphasis?: boolean
  className?: string
  children?: ReactNode
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
  emphasis = false,
  className,
  children,
}: MetricCardProps) {
  return (
    <Card
      className={cn(
        'h-full p-5 shadow-sm',
        emphasis && 'border-primary-200 bg-primary-50/30',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-neutral-600">{label}</p>
        <span
          aria-hidden="true"
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            emphasis
              ? 'bg-primary-100 text-primary-700'
              : 'bg-neutral-100 text-neutral-500',
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p
        className={cn(
          'mt-4 leading-none font-semibold break-words text-neutral-900 tabular-nums',
          emphasis ? 'text-3xl' : 'text-2xl',
        )}
      >
        {value}
      </p>
      <p className="mt-3 text-xs leading-relaxed text-neutral-600">{hint}</p>
      {children}
    </Card>
  )
}

interface ElectionResultsSummaryProps {
  results: ElectionResults
  heading?: string
  className?: string
}

/**
 * Métricas compartidas por ambos portales. La participación se presenta como
 * «No disponible» cuando el padrón no es utilizable y conserva el valor real
 * cuando supera el 100 %.
 */
export function ElectionResultsSummary({
  results,
  heading = 'Resumen de la votación',
  className,
}: ElectionResultsSummaryProps) {
  const titleId = useId()
  const participation = results.participationPercentage
  const hasVoters = results.eligibleVoters !== null
  const isOverCapacity = participation !== null && participation > 100
  const progressWidth =
    participation === null ? 0 : Math.min(participation, 100)

  return (
    <section aria-labelledby={titleId} className={cn('space-y-4', className)}>
      <div>
        <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
          {heading}
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Cifras generales y nivel de participación del proceso.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          icon={Vote}
          label="Votos emitidos"
          value={formatResultCount(results.totalVotes)}
          hint="Participaciones registradas. Incluye los votos en blanco."
        />
        <MetricCard
          icon={Users}
          label="Electores habilitados"
          value={
            hasVoters
              ? formatResultCount(results.eligibleVoters)
              : 'No disponible'
          }
          hint={
            hasVoters
              ? 'Personas habilitadas según el padrón electoral.'
              : 'No hay información del padrón electoral.'
          }
        />
        <MetricCard
          icon={ChartNoAxesColumnIncreasing}
          label="Participación electoral"
          value={formatResultPercentage(participation)}
          hint="Porcentaje de electores que participaron."
          emphasis
          className="sm:col-span-2 lg:col-span-1"
        >
          {participation !== null && (
            <div className="mt-4">
              <div className="bg-primary-100 h-1.5 w-full overflow-hidden rounded-full">
                <div
                  className={cn(
                    'h-full rounded-full',
                    isOverCapacity ? 'bg-warning-500' : 'bg-primary-500',
                  )}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
              {isOverCapacity && (
                <p className="text-warning-700 mt-2 flex items-start gap-1.5 text-xs">
                  <TriangleAlert
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  Los votos emitidos superan los electores habilitados. Revisa
                  la información del proceso.
                </p>
              )}
            </div>
          )}
        </MetricCard>
      </div>
    </section>
  )
}

export type { ElectionResultsSummaryProps }
