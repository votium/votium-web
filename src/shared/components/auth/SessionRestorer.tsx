import { type ReactNode, useEffect, useState } from 'react'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { getCurrentUser, electorGetCurrentUser } from '@/modules/auth'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { AUTH_SESSION_KEY, readSession } from '@/shared/lib/sessionStorage'
import type { AuthUser } from '@/shared/types/auth.types'

interface StoredSession {
  user: AuthUser
  token: string
}

interface SessionRestorerProps {
  children: ReactNode
}

export function SessionRestorer({ children }: SessionRestorerProps) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const stored = readSession<StoredSession>(AUTH_SESSION_KEY)
    const role = stored?.user?.role
    const managementPath = ROUTES.protected.management.index
    const isManagementPath =
      window.location.pathname === managementPath ||
      window.location.pathname.startsWith(`${managementPath}/`)
    const restoreManagementSession =
      role === USER_ROLES.ADMINISTRATOR ||
      role === USER_ROLES.AUDITOR ||
      (role !== USER_ROLES.ELECTOR && isManagementPath)
    const restore = restoreManagementSession
      ? getCurrentUser
      : electorGetCurrentUser

    restore(stored?.token).then((user) => {
      if (cancelled) return
      const { token } = useAuthStore.getState()
      if (user) {
        useAuthStore.getState().setAuth(user, token ?? stored?.token)
      } else if (!token) {
        useAuthStore.getState().clearAuth()
      }
      setReady(true)
    })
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
