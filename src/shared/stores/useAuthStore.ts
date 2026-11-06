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
  // Cookie-only auth: there is no client-side JWT, so the token may be null.
  token?: string | null
}

const stored = readSession<StoredSession>(AUTH_SESSION_KEY)
const hasStoredSession = Boolean(stored?.user)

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
        const nextToken = token ?? get().token ?? null
        // Persist the session even without a token: with cookie-only auth the
        // JWT lives in an HttpOnly cookie and never reaches the browser code.
        writeSession(AUTH_SESSION_KEY, { user, token: nextToken })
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
