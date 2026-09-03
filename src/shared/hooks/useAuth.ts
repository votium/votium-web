import type { AuthSession } from '@/shared/types/auth.types'

export function useAuth(): AuthSession {
  return { user: { id: '1', role: 'admin' }, status: 'authenticated' }
}
