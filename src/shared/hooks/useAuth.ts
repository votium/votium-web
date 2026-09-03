import { useShallow } from 'zustand/shallow'
import type { AuthSession } from '@/shared/types/auth.types'
import { useAuthStore } from '@/shared/stores/useAuthStore'

export function useAuth(): AuthSession {
  return useAuthStore(
    useShallow((state) => ({
      user: state.user,
      status: state.status,
    })),
  )
}
