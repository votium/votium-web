import { useId, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, TabPanel, Tabs } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { routeTo } from '@/shared/utils/routes'
import { useLifecycleReport } from '../hooks'
import {
  REPORT_TABS,
  isReportFinished,
  reportStatusBadgeMeta,
  type ReportTabId,
} from '../reports.constants'
import { LifecycleReport } from './LifecycleReport'
import { ParticipationByProgramReport } from './ParticipationByProgramReport'
import { ParticipationReport } from './ParticipationReport'
import { ReportError } from './ReportError'
import { ReportSkeleton } from './ReportSkeleton'

interface ElectionReportsViewProps {
  electionId: string
}

/**
 * Reportes de una elección (R2, R3, R8). R8 está disponible en cualquier
 * estado, por eso también aporta el encabezado y el estado que habilita R2/R3.
 */
export function ElectionReportsView({ electionId }: ElectionReportsViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTabId>('participation')
  const idPrefix = useId()
  const panelId = `${idPrefix}-panel`
  const { report, isLoading, error, reload } = useLifecycleReport(electionId)

  if (isLoading) return <ReportSkeleton />
  if (error) return <ReportError error={error} onRetry={reload} />
  if (!report) return null

  const { election } = report
  const isFinished = isReportFinished(election.status)
  const statusMeta = reportStatusBadgeMeta(election.status)

  return (
    <div className="space-y-6">
      <Link
        to={routeTo(ROUTES.protected.management.electionShow, {
          id: election.id,
        })}
        className="text-primary-600 hover:text-primary-700 focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a la elección
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-neutral-900">
          {election.name}
        </h2>
        <span className="text-sm text-neutral-600">
          {election.electionCode}
        </span>
        <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
          {statusMeta.label}
        </Badge>
      </header>

      <Tabs
        items={REPORT_TABS}
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ReportTabId)}
        panelId={panelId}
        idPrefix={idPrefix}
        ariaLabel="Reportes de la elección"
      />

      <TabPanel id={panelId} labelledBy={`${idPrefix}-tab-${activeTab}`}>
        {activeTab === 'participation' && (
          <ParticipationReport
            electionId={election.id}
            isFinished={isFinished}
          />
        )}
        {activeTab === 'programs' && (
          <ParticipationByProgramReport
            electionId={election.id}
            isFinished={isFinished}
          />
        )}
        {activeTab === 'lifecycle' && <LifecycleReport report={report} />}
      </TabPanel>
    </div>
  )
}

export type { ElectionReportsViewProps }
