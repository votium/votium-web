import { Link, Outlet, useNavigate } from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { roleLogin } from '@/shared/utils/routes'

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
  const clearAuth = useAuthStore((s) => s.clearAuth)

  async function handleLogout() {
    const role = user?.role
    await logout()
    clearAuth()
    navigate(roleLogin(role ?? USER_ROLES.voter), { replace: true })
  }

  return (
    <AuthGuard
      allowedRoles={[USER_ROLES.voter]}
      redirectTo={ROUTES.public.voterLogin}
    >
      <div className="min-h-screen bg-neutral-50 text-neutral-900">
        <PageHeader>
          <nav
            aria-label="Voter navigation"
            className="flex items-center gap-6 text-sm font-medium text-neutral-600"
          >
            {voterNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="hover:text-primary-500"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm font-medium text-neutral-500 hover:text-red-600"
          >
            Logout
          </button>
        </PageHeader>
        <main className="mx-auto max-w-5xl px-6 py-8">
          <Outlet />
        </main>
      </div>
    </AuthGuard>
  )
}
