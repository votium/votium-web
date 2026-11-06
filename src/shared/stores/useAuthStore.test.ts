import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AUTH_SESSION_KEY,
  readSession,
  writeSession,
} from '@/shared/lib/sessionStorage'
import { useAuthStore } from './useAuthStore'
import type { AuthUser } from '@/shared/types/auth.types'

const elector: AuthUser = {
  id: 'e-1',
  role: 'ELECTOR',
  name: 'Juan Garcia',
  email: 'juan.garcia.saenz@correounivalle.edu.co',
}

beforeEach(() => {
  useAuthStore.setState({ user: null, token: null, status: 'unknown' })
})

describe('useAuthStore (cookie-only auth)', () => {
  it('persists the session even when there is no client-side token', () => {
    useAuthStore.getState().setAuth(elector)

    const stored = readSession<{ user: AuthUser; token?: string | null }>(
      AUTH_SESSION_KEY,
    )
    expect(stored?.user).toEqual(elector)
    expect(useAuthStore.getState().status).toBe('authenticated')
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('keeps an existing token when a later setAuth call omits it', () => {
    useAuthStore.getState().setAuth(elector, 'legacy-jwt')
    useAuthStore.getState().setAuth(elector)

    expect(useAuthStore.getState().token).toBe('legacy-jwt')
    expect(
      readSession<{ token?: string | null }>(AUTH_SESSION_KEY)?.token,
    ).toBe('legacy-jwt')
  })

  it('clearAuth removes the persisted session', () => {
    useAuthStore.getState().setAuth(elector)
    useAuthStore.getState().clearAuth()

    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull()
    expect(useAuthStore.getState().status).toBe('unauthenticated')
  })

  it('restores a cookie-only stored session as authenticated on load', async () => {
    vi.resetModules()
    writeSession(AUTH_SESSION_KEY, { user: elector, token: null })

    const fresh = await import('./useAuthStore')
    expect(fresh.useAuthStore.getState().status).toBe('authenticated')
    expect(fresh.useAuthStore.getState().user).toEqual(elector)
  })
})
