import {
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
  Vote,
} from 'lucide-react'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import type { UserRole } from '@/shared/types/auth.types'
import type { NavItem } from './nav.types'

const baseManagementNav: NavItem[] = [
  {
    label: 'Panel',
    to: ROUTES.protected.management.dashboard,
    icon: LayoutDashboard,
    exact: true,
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
]

const logsNavItem: NavItem = {
  label: 'Registros',
  to: ROUTES.protected.management.logs,
  icon: ScrollText,
}

const adminSettingsNavItem: NavItem = {
  label: 'Configuración',
  to: ROUTES.protected.management.settings,
  icon: Settings,
  children: [
    {
      label: 'Usuarios',
      to: ROUTES.protected.management.settingsUsers,
      icon: UserCog,
    },
    {
      label: 'Auditores',
      to: ROUTES.protected.management.settingsAuditors,
      icon: ShieldCheck,
    },
    logsNavItem,
  ],
}

const auditorSettingsNavItem: NavItem = {
  label: 'Configuración',
  to: ROUTES.protected.management.settings,
  icon: Settings,
  children: [logsNavItem],
}

export function getManagementNav(role: UserRole | undefined): NavItem[] {
  if (role === USER_ROLES.ADMINISTRATOR) {
    return [...baseManagementNav, adminSettingsNavItem]
  }
  if (role === USER_ROLES.AUDITOR) {
    return [...baseManagementNav, auditorSettingsNavItem]
  }
  return baseManagementNav
}
