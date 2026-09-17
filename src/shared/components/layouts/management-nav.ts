import {
  LayoutDashboard,
  ScrollText,
  Settings,
  UserCheck,
  Users,
  Vote,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import type { UserRole } from '@/shared/types/auth.types'

export interface ManagementNavItem {
  label: string
  to: string
  icon: LucideIcon
}

const baseManagementNav: ManagementNavItem[] = [
  {
    label: 'Panel',
    to: ROUTES.protected.management.dashboard,
    icon: LayoutDashboard,
  },
  {
    label: 'Elecciones',
    to: ROUTES.protected.management.elections,
    icon: Vote,
  },
  {
    label: 'Candidatos',
    to: ROUTES.protected.management.candidates,
    icon: Users,
  },
  {
    label: 'Votantes',
    to: ROUTES.protected.management.electors,
    icon: UserCheck,
  },
  {
    label: 'Registros',
    to: ROUTES.protected.management.logs,
    icon: ScrollText,
  },
]

const settingsNavItem: ManagementNavItem = {
  label: 'Configuración',
  to: ROUTES.protected.management.settings,
  icon: Settings,
}

export function getManagementNav(
  role: UserRole | undefined,
): ManagementNavItem[] {
  if (role === USER_ROLES.ADMINISTRATOR) {
    return [...baseManagementNav, settingsNavItem]
  }
  return baseManagementNav
}
