import { Link, useLocation } from 'react-router-dom'
import {
  ADMIN_ONLY_MANAGEMENT_PAGES,
  ROUTES,
  USER_ROLES,
} from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { isRouteActive } from '@/shared/utils/routes'

interface NavItem {
  label: string
  to: string
}

const managementNav: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.protected.management.dashboard },
  { label: 'Elections', to: ROUTES.protected.management.elections },
  { label: 'Candidates', to: ROUTES.protected.management.candidates },
  { label: 'Electors', to: ROUTES.protected.management.electors },
  { label: 'Logs', to: ROUTES.protected.management.logs },
]

const adminOnlyNav: NavItem[] = [
  { label: 'Settings', to: ROUTES.protected.management.settings },
]

const navLinkClasses =
  'block rounded-md px-3 py-2 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none hover:bg-neutral-100 hover:text-primary-500'

export function ManagementSidebar() {
  const { user } = useAuth()
  const role = user?.role
  const location = useLocation()
  const isAdmin = role === USER_ROLES.ADMINISTRATOR

  const nav = managementNav.filter((item) => {
    if (role !== USER_ROLES.ADMINISTRATOR) return true
    return !ADMIN_ONLY_MANAGEMENT_PAGES.includes(item.to)
  })

  return (
    <nav
      aria-label="Management navigation"
      className="flex shrink-0 flex-wrap gap-1 text-sm font-medium text-neutral-600 lg:w-48 lg:flex-col"
    >
      {nav.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          aria-current={
            isRouteActive(location.pathname, item.to, {
              exact: item.to === ROUTES.protected.management.dashboard,
            })
              ? 'page'
              : undefined
          }
          className={navLinkClasses}
        >
          {item.label}
        </Link>
      ))}
      {isAdmin &&
        adminOnlyNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            aria-current={
              isRouteActive(location.pathname, item.to) ? 'page' : undefined
            }
            className={navLinkClasses}
          >
            {item.label}
          </Link>
        ))}
    </nav>
  )
}
