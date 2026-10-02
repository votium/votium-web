import { useId } from 'react'
import {
  DashboardQuickActions,
  DashboardSummary,
  ElectionStatusBreakdown,
  RecentActivity,
  UpcomingElections,
} from '@/modules/dashboard'
import { usePage } from '@/shared/hooks/usePage'

export function DashboardPage() {
  const titleId = useId()
  usePage('Panel')

  return (
    <section aria-labelledby={titleId} className="space-y-6">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Panel
      </h1>
      <DashboardQuickActions />
      <DashboardSummary />
      <ElectionStatusBreakdown />
      <UpcomingElections />
      <RecentActivity />
    </section>
  )
}
