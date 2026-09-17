import { USER_ROLES } from '@/shared/config/constants'
import type { UserRole } from '@/shared/types/auth.types'

const ROLE_LABELS: Record<UserRole, string> = {
  [USER_ROLES.ADMINISTRATOR]: 'Administrador',
  [USER_ROLES.AUDITOR]: 'Auditor',
  [USER_ROLES.ELECTOR]: 'Elector',
}

export function roleLabel(role: UserRole): string {
  return ROLE_LABELS[role]
}
