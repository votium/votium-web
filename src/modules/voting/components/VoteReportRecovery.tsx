import { useEffect } from 'react'
import { useAuth } from '@/shared/hooks/useAuth'
import { scheduleReports } from '../lib/report-scheduler'

/** Reprograma los reportes guardados, que se pierden de memoria al recargar. */
export function VoteReportRecovery() {
  const { user, status } = useAuth()
  const userId = status === 'authenticated' ? user?.id : undefined

  useEffect(() => {
    if (userId) scheduleReports(userId)
  }, [userId])

  return null
}
