import { Link } from 'react-router-dom'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { LoginForm } from '@/modules/auth/components'

export function VoterLoginPage() {
  usePage('Voter login')

  async function handleCredentials(): Promise<void> {
    return
  }

  return (
    <CenteredPage>
      <h1 className="text-3xl font-bold text-neutral-900">Voter login</h1>
      <p className="mt-2 text-neutral-600">
        Sign in to access your voter portal.
      </p>
      <LoginForm onSubmit={handleCredentials} />
      <p className="mt-4 text-sm text-neutral-600">
        Forgot your password?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.voterRecover}
        >
          Recover it
        </Link>
      </p>
      <p className="mt-2 text-sm text-neutral-600">
        Management access?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.managementLogin}
        >
          Go to management login
        </Link>
      </p>
    </CenteredPage>
  )
}
