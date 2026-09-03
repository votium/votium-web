import { RouterProvider } from 'react-router-dom'
import { router } from '@/routes'
import { SessionRestorer } from '@/shared/components/auth'

export default function App() {
  return (
    <SessionRestorer>
      <RouterProvider router={router} />
    </SessionRestorer>
  )
}
