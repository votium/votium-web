import { USER_ROLES } from '@/shared/config/constants'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { roleLogin } from '@/shared/utils/routes'

let handling = false

export function handleUnauthorized(): boolean {
  if (handling) return false
  const { user, token } = useAuthStore.getState()
  if (!user && !token) {
    useAuthStore.getState().clearAuth()
    return false
  }
  handling = true
  useAuthStore.getState().clearAuth()
  const target = roleLogin(user?.role ?? USER_ROLES.ELECTOR)
  window.location.assign(target)
  return true
}
