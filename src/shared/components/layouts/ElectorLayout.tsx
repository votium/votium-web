import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { SkipLink } from '@/shared/components/SkipLink'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { isRouteActive, roleLogin } from '@/shared/utils/routes'
import { cn } from '@/shared/utils/cn'
import { ELECTOR_NAV } from './elector-nav'
import { ElectorDrawer, UserMenu } from './index'

export function ElectorLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  async function handleLogout() {
    const role = user?.role
    await logout()
    clearAuth()
    navigate(roleLogin(role ?? USER_ROLES.ELECTOR), { replace: true })
  }

  return (
    <AuthGuard
      allowedRoles={[USER_ROLES.ELECTOR]}
      redirectTo={ROUTES.public.electorLogin}
    >
      <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-900">
        <SkipLink />
        <PageHeader
          leading={
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-controls="elector-drawer"
              aria-label={
                mobileNavOpen
                  ? 'Cerrar menú de navegación'
                  : 'Abrir menú de navegación'
              }
              className="focus-visible:ring-primary-500 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-neutral-600 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none lg:hidden"
            >
              {mobileNavOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          }
        >
          <nav
            aria-label="Navegación del elector"
            className="hidden items-center gap-1 text-sm font-medium lg:flex"
          >
            {ELECTOR_NAV.filter((item) => item.available !== false).map(
              (item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={
                    isRouteActive(location.pathname, item.to, {
                      exact: item.exact ?? false,
                    })
                      ? 'page'
                      : undefined
                  }
                  className={cn(
                    'focus-visible:ring-primary-500 hover:text-primary-500 inline-flex h-11 items-center rounded-md px-3 focus-visible:ring-2 focus-visible:outline-none',
                    isRouteActive(location.pathname, item.to, {
                      exact: item.exact ?? false,
                    })
                      ? 'text-primary-600 font-semibold underline underline-offset-4'
                      : 'text-neutral-600',
                  )}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
          <UserMenu onLogout={handleLogout} />
        </PageHeader>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-5xl flex-1 px-6 py-8"
        >
          <Outlet />
        </main>
        <ElectorDrawer open={mobileNavOpen} onOpenChange={setMobileNavOpen} />
      </div>
    </AuthGuard>
  )
}
