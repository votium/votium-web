import { RouterProvider } from 'react-router-dom'
import { router } from '@/routes'
import { SessionRestorer } from '@/shared/components/auth'
import { VotiumToaster } from '@/shared/components/ui'

export default function App() {
  return (
    <SessionRestorer>
      <RouterProvider router={router} />
      <VotiumToaster />
    </SessionRestorer>
    )
}
