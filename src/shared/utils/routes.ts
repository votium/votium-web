import { USER_ROLES, ROUTES } from '@/shared/config/constants'
import type { UserRole } from '@/shared/types/auth.types'

export function roleHome(role: UserRole): string {
  if (role === USER_ROLES.VOTER) {
    return ROUTES.protected.voter.index
  }
  return ROUTES.protected.management.dashboard
}

export function roleLogin(role: UserRole): string {
  if (role === USER_ROLES.VOTER) {
    return ROUTES.public.voterLogin
  }
  return ROUTES.public.managementLogin
}
