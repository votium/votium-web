import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { AuthUser, AuthStatus } from '@/shared/types/auth.types'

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
    (set) => ({
      user: null,
      token: null,
      status: 'unknown',
      setAuth: (user, token) =>
        set(
          { user, token: token ?? null, status: 'authenticated' },
          false,
          'setAuth',
        ),
      clearAuth: () =>
        set(
          { user: null, token: null, status: 'unauthenticated' },
          false,
          'clearAuth',
        ),
      setLoading: () => set({ status: 'unknown' }, false, 'setLoading'),
    }),
    { name: 'auth-store' },
  ),
)
