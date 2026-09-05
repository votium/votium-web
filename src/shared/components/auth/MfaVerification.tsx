import { useState } from 'react'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input } from '@/shared/components/ui'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { getCurrentUser, verifyMfa } from '@/modules/auth'
import type { MfaPending } from '@/modules/auth'
import { roleHome } from '@/shared/utils/routes'
import { MFA_SESSION_KEY, removeSession } from '@/shared/lib/sessionStorage'
import { useAuthStore } from '@/shared/stores/useAuthStore'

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
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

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
    <CenteredPage>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-3xl font-bold text-neutral-900 focus:outline-none"
      >
        Verification code
      </h1>
      <p className="mt-2 text-neutral-600">{mfa.message}</p>
      <form className="mt-8 space-y-4" noValidate onSubmit={handleSubmit}>
        <Input
          id="mfa-code"
          label="Code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          placeholder="Enter the code sent to your email"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={error ?? undefined}
        />
        <Button
          type="submit"
          className="w-full"
          disabled={loading}
          isLoading={loading}
          loadingText="Verifying…"
        >
          Verify
        </Button>
      </form>
      <p className="mt-4 text-sm text-neutral-600">
        <button
          type="button"
          onClick={onBack}
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          Back to login
        </button>
      </p>
    </CenteredPage>
  )
}
