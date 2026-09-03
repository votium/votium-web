import { RouterProvider } from 'react-router-dom'
import { router } from '@/routes'
import { VotiumToaster } from '@/shared/components/ui'

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <VotiumToaster />
    </>
  )
}
