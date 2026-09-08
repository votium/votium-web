import { type ReactNode, useEffect, useState } from 'react'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { getCurrentUser } from '@/modules/auth'

interface SessionRestorerProps {
  children: ReactNode
}

export function SessionRestorer({ children }: SessionRestorerProps) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    getCurrentUser().then((user) => {
      if (cancelled) return
      const { token } = useAuthStore.getState()
      if (user) {
        useAuthStore.getState().setAuth(user, token ?? undefined)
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
        <span className="text-sm text-neutral-600">Loading…</span>
      </div>
    )
  }

  return children
}
