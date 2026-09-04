import { Link } from 'react-router-dom'
import {
  ADMIN_ONLY_MANAGEMENT_PAGES,
  ROUTES,
  USER_ROLES,
} from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'

interface NavItem {
  label: string
  to: string
}

const managementNav: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.protected.management.dashboard },
  { label: 'Elections', to: ROUTES.protected.management.elections },
  { label: 'Candidates', to: ROUTES.protected.management.candidates },
  { label: 'Voters', to: ROUTES.protected.management.voters },
  { label: 'Logs', to: ROUTES.protected.management.logs },
]

const adminOnlyNav: NavItem[] = [
  { label: 'Settings', to: ROUTES.protected.management.settings },
]

export function ManagementSidebar() {
  const { user } = useAuth()
  const role = user?.role
  const isAdmin = role === USER_ROLES.ADMINISTRATOR

  const nav = managementNav.filter((item) => {
    if (role !== USER_ROLES.ADMINISTRATOR) return true
    return !ADMIN_ONLY_MANAGEMENT_PAGES.includes(item.to)
  })

  return (
    <nav
      aria-label="Management navigation"
      className="w-48 shrink-0 space-y-1 text-sm font-medium text-neutral-600"
    >
      {nav.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className="hover:text-primary-500 block rounded-md px-3 py-2 hover:bg-neutral-100"
        >
          {item.label}
        </Link>
      ))}
      {isAdmin &&
        adminOnlyNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="hover:text-primary-500 block rounded-md px-3 py-2 hover:bg-neutral-100"
          >
            {item.label}
          </Link>
        ))}
    </nav>
  )
}
