import { Clock } from 'lucide-react'
import { EmptyState } from '@/shared/components/ui'
import { REPORT_TEXTS } from '../reports.constants'

export function ReportNotAvailable() {
  return (
    <EmptyState
      icon={<Clock />}
      title={REPORT_TEXTS.notAvailableTitle}
      description={REPORT_TEXTS.notAvailableMessage}
    />
  )
}
