import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { getCurrentUser, verifyMfa } from '@/modules/auth'
import type { MfaPending } from '@/modules/auth'
import { roleHome } from '@/shared/utils/routes'
import { MFA_SESSION_KEY, removeSession } from '@/shared/lib/sessionStorage'

interface MfaVerificationSectionProps {
  mfa: MfaPending
  onBack: () => void
}

export function MfaVerification({ mfa, onBack }: MfaVerificationSectionProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const token = await verifyMfa({
        sessionId: mfa.sessionId,
        code,
      })
      const user = await getCurrentUser(token)
      if (!user) {
        throw new Error('Unable to load user session.')
      }
      removeSession(MFA_SESSION_KEY)
      setAuth(user, token)
      navigate(roleHome(user.role), { replace: true })
    } catch {
      setError('Invalid or expired code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-bold text-neutral-900">Verification code</h1>
      <p className="mt-2 text-neutral-600">{mfa.message}</p>
      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        {error && (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <label className="block text-sm font-medium text-neutral-700">
          Code
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2"
            placeholder="Enter the code sent to your email"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="bg-primary-500 hover:bg-primary-600 w-full rounded-md px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Verifying…' : 'Verify'}
        </button>
      </form>
      <p className="mt-4 text-sm text-neutral-500">
        <button
          type="button"
          onClick={onBack}
          className="text-primary-500 hover:underline"
        >
          Back to login
        </button>
      </p>
    </div>
  )
}
