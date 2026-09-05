import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { AuthUser, AuthStatus } from '@/shared/types/auth.types'
import {
  AUTH_SESSION_KEY,
  readSession,
  removeSession,
  writeSession,
} from '@/shared/lib/sessionStorage'

interface StoredSession {
  user: AuthUser
  token: string
}

const stored = readSession<StoredSession>(AUTH_SESSION_KEY)
const hasStoredSession = Boolean(stored?.user && stored.token)

interface AuthState {
  user: AuthUser | null
  token: string | null
  status: AuthStatus
  setAuth: (user: AuthUser, token?: string) => void
  clearAuth: () => void
  setLoading: () => void
}

export const useAuthStore = create<AuthState>()(
  devtools(
    (set, get) => ({
      user: stored?.user ?? null,
      token: stored?.token ?? null,
      status: hasStoredSession ? 'authenticated' : 'unknown',
      setAuth: (user, token) => {
        const nextToken = token ?? get().token
        if (nextToken) {
          writeSession(AUTH_SESSION_KEY, { user, token: nextToken })
        } else {
          removeSession(AUTH_SESSION_KEY)
        }
        set(
          { user, token: nextToken, status: 'authenticated' },
          false,
          'setAuth',
        )
      },
      clearAuth: () => {
        removeSession(AUTH_SESSION_KEY)
        set(
          { user: null, token: null, status: 'unauthenticated' },
          false,
          'clearAuth',
        )
      },
      setLoading: () => set({ status: 'unknown' }, false, 'setLoading'),
    }),
    { name: 'auth-store' },
  ),
)
