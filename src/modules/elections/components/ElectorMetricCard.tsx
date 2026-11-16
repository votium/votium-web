import type { LucideIcon } from 'lucide-react'
import { Card } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'

type ElectorMetricTone = 'primary' | 'success'

const iconToneClasses: Record<ElectorMetricTone, string> = {
  primary: 'bg-primary-50 text-primary-700',
  success: 'bg-success-50 text-success-700',
}

function formatMetricValue(value: number): string {
  const safeValue = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
  return String(safeValue).padStart(2, '0')
}

interface ElectorMetricCardProps {
  label: string
  value: number
  description: string
  icon: LucideIcon
  tone?: ElectorMetricTone
}

export function ElectorMetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone = 'primary',
}: ElectorMetricCardProps) {
  return (
    <Card className="h-full">
      <div className="flex h-full flex-col gap-3 p-5">
        <span
          aria-hidden="true"
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg',
            iconToneClasses[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-sm font-medium text-neutral-700">{label}</h3>
          <p className="mt-1 text-3xl leading-none font-semibold text-neutral-900 tabular-nums">
            {formatMetricValue(value)}
          </p>
          <p className="mt-2 text-sm text-neutral-500">{description}</p>
        </div>
      </div>
    </Card>
  )
}

export type { ElectorMetricCardProps, ElectorMetricTone }
