import { RouterProvider } from 'react-router-dom'
import { router } from '@/routes'
import { SessionRestorer } from '@/shared/components/auth'
import { VotiumToaster } from '@/shared/components/ui'
import { VoteReportRecovery } from '@/modules/voting/components/VoteReportRecovery'

export default function App() {
  return (
    <SessionRestorer>
      <VoteReportRecovery />
      <RouterProvider router={router} />
      <VotiumToaster />
    </SessionRestorer>
  )
}
