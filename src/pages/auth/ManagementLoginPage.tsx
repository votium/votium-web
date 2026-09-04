import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'
import { managementLogin } from '@/modules/auth'
import type { MfaPending } from '@/modules/auth'
import { MfaVerification } from '@/shared/components/auth'

export function ManagementLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [mfa, setMfa] = useState<MfaPending | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const pending = await managementLogin({ email, password })
      setMfa(pending)
    } catch {
      setError('Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (mfa) {
    return <MfaVerification mfa={mfa} onBack={() => setMfa(null)} />
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-bold text-neutral-900">Management login</h1>
      <p className="mt-2 text-neutral-600">
        Shared sign-in for administrators and auditors.
      </p>
      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        {error && (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <label className="block text-sm font-medium text-neutral-700">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="bg-primary-500 hover:bg-primary-600 w-full rounded-md px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-4 text-sm text-neutral-600">
        Forgot your password?{' '}
        <Link
          className="text-primary-500 hover:underline"
          to={ROUTES.public.managementRecover}
        >
          Recover it
        </Link>
      </p>
      <p className="mt-2 text-sm text-neutral-500">
        Voter access?{' '}
        <Link
          className="text-primary-500 hover:underline"
          to={ROUTES.public.voterLogin}
        >
          Go to voter login
        </Link>
      </p>
    </div>
  )
}
