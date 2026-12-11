import { GraduationCap } from 'lucide-react'
import { DataTable, EmptyState } from '@/shared/components/ui'
import type { DataTableColumn } from '@/shared/components/ui'
import { useParticipationByProgramReport } from '../hooks'
import { formatCount, formatRate } from '../lib/report-format'
import { REPORT_NOT_AVAILABLE_CODE, REPORT_TEXTS } from '../reports.constants'
import type { ProgramParticipation } from '../types'
import { ReportError } from './ReportError'
import { ReportNotAvailable } from './ReportNotAvailable'
import { ReportSkeleton } from './ReportSkeleton'

const COLUMNS: DataTableColumn<ProgramParticipation>[] = [
  { id: 'programCode', header: 'Programa' },
  {
    id: 'enabled',
    header: 'Habilitados',
    numeric: true,
    cell: (row) => formatCount(row.enabled),
  },
  {
    id: 'voted',
    header: 'Votaron',
    numeric: true,
    cell: (row) => formatCount(row.voted),
  },
  {
    id: 'notVoted',
    header: 'No votaron',
    numeric: true,
    cell: (row) => formatCount(row.notVoted),
  },
  {
    id: 'participationRate',
    header: '% participación',
    numeric: true,
    cell: (row) => formatRate(row.participationRate),
  },
  {
    id: 'abstentionRate',
    header: '% abstención',
    numeric: true,
    cell: (row) => formatRate(row.abstentionRate),
  },
]

interface ParticipationByProgramReportProps {
  electionId: string
  isFinished: boolean
}

/** R3. El orden (participación desc., código) lo define el backend. */
export function ParticipationByProgramReport({
  electionId,
  isFinished,
}: ParticipationByProgramReportProps) {
  const { report, isLoading, error, reload } = useParticipationByProgramReport(
    electionId,
    isFinished,
  )

  if (!isFinished || error?.code === REPORT_NOT_AVAILABLE_CODE) {
    return <ReportNotAvailable />
  }
  if (isLoading) return <ReportSkeleton />
  if (error) return <ReportError error={error} onRetry={reload} />
  if (!report) return null

  if (report.programs.length === 0) {
    return (
      <EmptyState icon={<GraduationCap />} title={REPORT_TEXTS.noPrograms} />
    )
  }

  return (
    <DataTable
      columns={COLUMNS}
      rows={report.programs}
      total={report.programs.length}
      page={1}
      pageSize={report.programs.length}
      onPageChange={() => {}}
      hidePagination
      rowKey={(row) => row.programCode}
      itemLabel="programas"
      labels={{ tableLabel: 'Participación por programa' }}
    />
  )
}
