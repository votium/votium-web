import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/shared/utils/cn'
import { isRouteActive } from '@/shared/utils/routes'
import type { NavItem } from './nav.types'

interface SidebarNavProps {
  nav: NavItem[]
  ariaLabel: string
  onNavigate?: () => void
}

export function SidebarNav({ nav, ariaLabel, onNavigate }: SidebarNavProps) {
  const location = useLocation()

  return (
    <nav
      aria-label={ariaLabel}
      className="flex shrink-0 flex-col gap-1 text-sm font-medium text-neutral-600"
    >
      {nav
        .filter((item) => item.available !== false)
        .map((item) => {
          const isActive = isRouteActive(location.pathname, item.to, {
            exact: item.exact ?? false,
          })
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'focus-visible:ring-primary-500 hover:text-primary-700 flex min-h-11 items-center gap-3 rounded-md px-3 py-2 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none',
                isActive && 'bg-primary-50 text-primary-700 font-semibold',
              )}
            >
              {item.icon && (
                <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {item.label}
            </Link>
          )
        })}
    </nav>
  )
}
