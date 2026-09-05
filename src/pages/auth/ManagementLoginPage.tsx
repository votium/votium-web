import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { managementLogin } from '@/modules/auth'
import type { MfaPending } from '@/modules/auth'
import type { LoginFormData } from '@/modules/auth/schemas'
import { MfaVerification } from '@/shared/components/auth'
import { LoginForm } from '@/modules/auth/components'
import {
  MFA_SESSION_KEY,
  readSession,
  removeSession,
  writeSession,
} from '@/shared/lib/sessionStorage'

export function ManagementLoginPage() {
  const [mfa, setMfa] = useState<MfaPending | null>(() =>
    readSession<MfaPending>(MFA_SESSION_KEY),
  )

  usePage(mfa ? 'Verify your account' : 'Management login')

  async function handleCredentials(data: LoginFormData): Promise<void> {
    const pending = await managementLogin(data)
    writeSession(MFA_SESSION_KEY, pending)
    setMfa(pending)
  }

  function handleBack() {
    removeSession(MFA_SESSION_KEY)
    setMfa(null)
  }

  if (mfa) {
    return <MfaVerification mfa={mfa} onBack={handleBack} />
  }

  return (
    <CenteredPage>
      <h1 className="text-3xl font-bold text-neutral-900">Management login</h1>
      <p className="mt-2 text-neutral-600">
        Shared sign-in for administrators and auditors.
      </p>
      <LoginForm onSubmit={handleCredentials} />
      <p className="mt-4 text-sm text-neutral-600">
        Forgot your password?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.managementRecover}
        >
          Recover it
        </Link>
      </p>
      <p className="mt-2 text-neutral-600">
        Voter access?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.voterLogin}
        >
          Go to voter login
        </Link>
      </p>
    </CenteredPage>
  )
}
