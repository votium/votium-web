import { USER_ROLES, ROUTES } from '@/shared/config/constants'
import type { UserRole } from '@/shared/types/auth.types'

export function roleHome(role: UserRole): string {
  if (role === USER_ROLES.ELECTOR) {
    return ROUTES.protected.elector.index
  }
  return ROUTES.protected.management.dashboard
}

export function roleLogin(role: UserRole): string {
  if (role === USER_ROLES.ELECTOR) {
    return ROUTES.public.electorLogin
  }
  return ROUTES.public.managementLogin
}

/**
 * Determines whether a nav item matches the current route for
 * `aria-current="page"`. Uses prefix matching so listing pages remain
 * active on their detail routes; pass `exact` for index/landing items.
 */
export function isRouteActive(
  pathname: string,
  to: string,
  opts: { exact?: boolean } = {},
): boolean {
  if (pathname === to) {
    return true
  }
  if (opts.exact) {
    return false
  }
  return pathname.startsWith(`${to}/`)
}

export function routeTo(route: string, params: Record<string, string>): string {
  return Object.entries(params).reduce(
    (result, [key, value]) => result.replace(`:${key}`, value),
    route,
  )
}
