import { type ReactNode, useEffect, useState } from 'react'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { getCurrentUser, electorGetCurrentUser } from '@/modules/auth'
import { USER_ROLES } from '@/shared/config/constants'
import { AUTH_SESSION_KEY, readSession } from '@/shared/lib/sessionStorage'
import type { AuthUser } from '@/shared/types/auth.types'

interface StoredSession {
  user: AuthUser
  token?: string | null
}

interface SessionRestorerProps {
  children: ReactNode
}

export function SessionRestorer({ children }: SessionRestorerProps) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const stored = readSession<StoredSession>(AUTH_SESSION_KEY)
    const token = stored?.token ?? useAuthStore.getState().token ?? undefined
    const isElector = stored?.user?.role === USER_ROLES.ELECTOR
    const primary = isElector ? electorGetCurrentUser : getCurrentUser
    // Fall back to the other identity endpoint: a management /auth/me call
    // answers 403 for electors ("Missing role") and must not kill the session.
    const secondary = isElector ? getCurrentUser : electorGetCurrentUser

    void (async () => {
      const user = (await primary(token)) ?? (await secondary(token))
      if (cancelled) return
      const state = useAuthStore.getState()
      if (user) {
        state.setAuth(user, token)
      } else if (!state.token && !state.user) {
        state.clearAuth()
      }
      setReady(true)
    })()

    return () => {
      cancelled = true
    }
  }, [])

  if (!ready) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center"
      >
        <span className="text-sm text-neutral-600">Cargando…</span>
      </div>
    )
  }

  return children
}
