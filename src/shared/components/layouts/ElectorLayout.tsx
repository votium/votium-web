import { useState } from 'react'
import { ArrowLeft, Menu, X } from 'lucide-react'
import {
  Link,
  matchPath,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { SkipLink } from '@/shared/components/SkipLink'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { useVoteFlowStore } from '@/modules/voting/stores/useVoteFlowStore'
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
  const isVoteRoute =
    matchPath(ROUTES.protected.elector.electionVote, location.pathname) !==
      null || location.pathname === ROUTES.protected.elector.process
  const isResultsRoute =
    matchPath(ROUTES.protected.elector.electionResults, location.pathname) !==
    null
  const phase = useVoteFlowStore((s) => s.phase)
  const processing = isVoteRoute && phase === 'processing'
  const finished = isVoteRoute && phase === 'finished'

  function handleBack() {
    if (finished) {
      navigate(ROUTES.protected.elector.history)
      return
    }
    if (window.history.state?.idx > 0) {
      navigate(-1)
      return
    }
    navigate(ROUTES.protected.elector.history)
  }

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
        {isVoteRoute ? (
          <div className="mx-auto w-full max-w-5xl px-6 pt-5">
            <button
              type="button"
              onClick={handleBack}
              disabled={processing}
              aria-hidden={processing || undefined}
              tabIndex={processing ? -1 : undefined}
              aria-label={
                finished
                  ? 'Volver a mis elecciones'
                  : 'Volver a la página anterior'
              }
              className={cn(
                'focus-visible:ring-ring focus-visible:ring-offset-ring-offset inline-flex h-11 items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
                processing && 'invisible',
              )}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver
            </button>
          </div>
        ) : (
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
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            'mx-auto w-full flex-1 px-6',
            isVoteRoute
              ? 'max-w-5xl pt-4 pb-8'
              : isResultsRoute
                ? 'max-w-6xl py-8'
                : 'max-w-5xl py-8',
          )}
        >
          <Outlet />
        </main>
        {!isVoteRoute && (
          <ElectorDrawer open={mobileNavOpen} onOpenChange={setMobileNavOpen} />
        )}
      </div>
    </AuthGuard>
  )
}
