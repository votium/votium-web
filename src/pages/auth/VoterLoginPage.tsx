import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'
import { LoginForm } from '@/modules/auth/components'

export function VoterLoginPage() {
  async function handleCredentials(): Promise<void> {
    return
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-bold text-neutral-900">Voter login</h1>
      <p className="mt-2 text-neutral-600">
        Sign in to access your voter portal.
      </p>
      <LoginForm onSubmit={handleCredentials} />
      <p className="mt-4 text-sm text-neutral-600">
        Forgot your password?{' '}
        <Link
          className="text-primary-500 hover:underline"
          to={ROUTES.public.voterRecover}
        >
          Recover it
        </Link>
      </p>
      <p className="mt-2 text-sm text-neutral-500">
        Management access?{' '}
        <Link
          className="text-primary-500 hover:underline"
          to={ROUTES.public.managementLogin}
        >
          Go to management login
        </Link>
      </p>
    </div>
  )
}
