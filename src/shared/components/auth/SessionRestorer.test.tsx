import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SessionRestorer } from './SessionRestorer'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import {
  AUTH_SESSION_KEY,
  writeSession,
} from '@/shared/lib/sessionStorage'
import type { AuthUser } from '@/shared/types/auth.types'
import { electorGetCurrentUser, getCurrentUser } from '@/modules/auth'

vi.mock('@/modules/auth', () => ({
  getCurrentUser: vi.fn(),
  electorGetCurrentUser: vi.fn(),
}))

const elector: AuthUser = {
  id: 'e-1',
  role: 'ELECTOR',
  name: 'Juan Garcia',
  email: 'juan.garcia.saenz@correounivalle.edu.co',
}

const admin: AuthUser = {
  id: 'a-1',
  role: 'ADMINISTRATOR',
  name: 'Admin',
  email: 'admin@example.com',
}

function renderRestorer() {
  return render(
    <SessionRestorer>
      <div>children-ready</div>
    </SessionRestorer>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: null, token: null, status: 'unknown' })
})

describe('SessionRestorer', () => {
  it('restores an elector session through the elector endpoint, not /auth/me', async () => {
    writeSession(AUTH_SESSION_KEY, { user: elector, token: null })
    vi.mocked(electorGetCurrentUser).mockResolvedValue(elector)
    vi.mocked(getCurrentUser).mockResolvedValue(null)

    renderRestorer()

    await screen.findByText('children-ready')
    expect(electorGetCurrentUser).toHaveBeenCalled()
    expect(getCurrentUser).not.toHaveBeenCalled()
    expect(useAuthStore.getState().user).toEqual(elector)
    expect(useAuthStore.getState().status).toBe('authenticated')
  })

  it('recovers via the elector endpoint when /auth/me answers 403 (no stored role)', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    vi.mocked(electorGetCurrentUser).mockResolvedValue(elector)

    renderRestorer()

    await screen.findByText('children-ready')
    expect(getCurrentUser).toHaveBeenCalled()
    expect(electorGetCurrentUser).toHaveBeenCalled()
    expect(useAuthStore.getState().user).toEqual(elector)
    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).not.toBeNull()
  })

  it('keeps the stored session when both endpoints fail transiently', async () => {
    writeSession(AUTH_SESSION_KEY, { user: elector, token: null })
    useAuthStore.setState({ user: elector, token: null, status: 'authenticated' })
    vi.mocked(electorGetCurrentUser).mockResolvedValue(null)
    vi.mocked(getCurrentUser).mockResolvedValue(null)

    renderRestorer()

    await screen.findByText('children-ready')
    expect(useAuthStore.getState().status).toBe('authenticated')
    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).not.toBeNull()
  })

  it('marks the visitor unauthenticated when there is no session at all', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    vi.mocked(electorGetCurrentUser).mockResolvedValue(null)

    renderRestorer()

    await screen.findByText('children-ready')
    expect(useAuthStore.getState().status).toBe('unauthenticated')
  })

  it('restores a management session through /auth/me', async () => {
    writeSession(AUTH_SESSION_KEY, { user: admin, token: null })
    vi.mocked(getCurrentUser).mockResolvedValue(admin)
    vi.mocked(electorGetCurrentUser).mockResolvedValue(null)

    renderRestorer()

    await screen.findByText('children-ready')
    expect(getCurrentUser).toHaveBeenCalled()
    expect(electorGetCurrentUser).not.toHaveBeenCalled()
    expect(useAuthStore.getState().user).toEqual(admin)
  })
})
