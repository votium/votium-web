import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { SkipLink } from '@/shared/components/SkipLink'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { isRouteActive, roleLogin } from '@/shared/utils/routes'

const voterNav = [
  { label: 'Landing', to: ROUTES.protected.voter.index },
  { label: 'History', to: ROUTES.protected.voter.history },
  { label: 'Guide', to: ROUTES.protected.voter.guide },
  { label: 'Process', to: ROUTES.protected.voter.process },
  { label: 'Results', to: ROUTES.protected.voter.results },
]

export function VoterLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const clearAuth = useAuthStore((s) => s.clearAuth)

  async function handleLogout() {
    const role = user?.role
    await logout()
    clearAuth()
    navigate(roleLogin(role ?? USER_ROLES.VOTER), { replace: true })
  }

  return (
    <AuthGuard
      allowedRoles={[USER_ROLES.VOTER]}
      redirectTo={ROUTES.public.voterLogin}
    >
      <div className="min-h-screen bg-neutral-50 text-neutral-900">
        <SkipLink />
        <PageHeader>
          <nav
            aria-label="Voter navigation"
            className="flex items-center gap-6 text-sm font-medium text-neutral-600"
          >
            {voterNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={
                  isRouteActive(location.pathname, item.to, { exact: true })
                    ? 'page'
                    : undefined
                }
                className="focus-visible:ring-primary-500 hover:text-primary-500 rounded-sm focus-visible:ring-2 focus-visible:outline-none"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={handleLogout}
            className="focus-visible:ring-primary-500 rounded-sm text-sm font-medium text-neutral-600 hover:text-red-600 focus-visible:ring-2 focus-visible:outline-none"
          >
            Logout
          </button>
        </PageHeader>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-5xl px-6 py-8"
        >
          <Outlet />
        </main>
      </div>
    </AuthGuard>
  )
}
