import { useId } from 'react'
import { useAuth } from '@/shared/hooks/useAuth'
import { ElectorActiveElectionsSection } from './ElectorActiveElectionsSection'
import { ElectorInformationOfInterest } from './ElectorInformationOfInterest'
import { ElectorParticipationMetric } from './ElectorParticipationMetric'
import { ElectorUpcomingElectionsMetric } from './ElectorUpcomingElectionsMetric'
import { ElectorWelcome } from './ElectorWelcome'
export function ElectorLandingView() {
  const { user } = useAuth()
  const metricsTitleId = useId()
  const displayName = user?.name?.trim() || user?.email?.trim() || 'votante'

  return (
    <div className="space-y-8">
      <ElectorWelcome displayName={displayName} />

      <ElectorActiveElectionsSection />

      <section aria-labelledby={metricsTitleId}>
        <h2 id={metricsTitleId} className="sr-only">
          Resumen de participación
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <ElectorUpcomingElectionsMetric />
          <ElectorParticipationMetric />
        </div>
      </section>

      <ElectorInformationOfInterest />
    </div>
  )
}
