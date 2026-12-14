import { Percent, UserCheck, UserMinus, UserX, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card, EmptyState } from '@/shared/components/ui'
import { REPORT_NOT_AVAILABLE_CODE, REPORT_TEXTS } from '../reports.constants'
import { useParticipationReport } from '../hooks'
import { formatCount, formatRate } from '../lib/report-format'
import { ParticipationChart } from './ParticipationChart'
import { ReportError } from './ReportError'
import { ReportNotAvailable } from './ReportNotAvailable'
import { ReportSkeleton } from './ReportSkeleton'

interface MetricCardProps {
  label: string
  value: string
  icon: LucideIcon
}

function MetricCard({ label, value, icon: Icon }: MetricCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className="flex h-full items-center gap-4 p-5">
        <span
          aria-hidden="true"
          className="bg-primary-500/15 text-primary-700 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-neutral-700">{label}</p>
          <p className="mt-1 text-2xl leading-none font-semibold text-neutral-900 tabular-nums">
            {value}
          </p>
        </div>
      </div>
    </Card>
  )
}

interface ParticipationReportProps {
  electionId: string
  isFinished: boolean
}

export function ParticipationReport({
  electionId,
  isFinished,
}: ParticipationReportProps) {
  const { report, isLoading, error, reload } = useParticipationReport(
    electionId,
    isFinished,
  )

  if (!isFinished || error?.code === REPORT_NOT_AVAILABLE_CODE) {
    return <ReportNotAvailable />
  }
  if (isLoading) return <ReportSkeleton />
  if (error) return <ReportError error={error} onRetry={reload} />
  if (!report) return null

  if (report.enabled === 0) {
    return (
      <EmptyState icon={<Users />} title={REPORT_TEXTS.noEnabledElectors} />
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Habilitados"
          value={formatCount(report.enabled)}
          icon={Users}
        />
        <MetricCard
          label="Votaron"
          value={formatCount(report.voted)}
          icon={UserCheck}
        />
        <MetricCard
          label="No votaron"
          value={formatCount(report.notVoted)}
          icon={UserX}
        />
        <MetricCard
          label="Participación"
          value={formatRate(report.participationRate)}
          icon={Percent}
        />
        <MetricCard
          label="Abstención"
          value={formatRate(report.abstentionRate)}
          icon={UserMinus}
        />
      </div>
      <Card className="p-4">
        <ParticipationChart voted={report.voted} notVoted={report.notVoted} />
      </Card>
    </div>
  )
}
