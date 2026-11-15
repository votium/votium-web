import { CalendarClock } from 'lucide-react'
import { upcomingElectionsSummary } from '../elector-landing.constants'
import { ElectorMetricCard } from './ElectorMetricCard'

export function ElectorUpcomingElectionsMetric() {
  return (
    <ElectorMetricCard
      label="Próximas elecciones"
      value={upcomingElectionsSummary.upcomingElectionsCount}
      description="Programadas"
      icon={CalendarClock}
    />
  )
}
