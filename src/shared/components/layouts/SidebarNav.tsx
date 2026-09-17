import { Link, useLocation } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'
import { cn } from '@/shared/utils/cn'
import { isRouteActive } from '@/shared/utils/routes'
import type { ManagementNavItem } from './management-nav'

interface SidebarNavProps {
  nav: ManagementNavItem[]
  onNavigate?: () => void
}

export function SidebarNav({ nav, onNavigate }: SidebarNavProps) {
  const location = useLocation()

  return (
    <nav
      aria-label="Navegación de gestión"
      className="flex shrink-0 flex-col gap-1 text-sm font-medium text-neutral-600"
    >
      {nav.map((item) => {
        const isActive = isRouteActive(location.pathname, item.to, {
          exact: item.to === ROUTES.protected.management.dashboard,
        })
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'focus-visible:ring-primary-500 hover:text-primary-700 flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none',
              isActive && 'bg-primary-50 text-primary-700 font-semibold',
            )}
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
