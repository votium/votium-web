import { Outlet, useNavigate } from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { SkipLink } from '@/shared/components/SkipLink'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { roleLogin } from '@/shared/utils/routes'
import { ManagementSidebar, UserMenu } from './index'

export function ManagementLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const clearAuth = useAuthStore((s) => s.clearAuth)

  async function handleLogout() {
    const role = user?.role
    await logout()
    clearAuth()
    navigate(roleLogin(role ?? USER_ROLES.ADMINISTRATOR), { replace: true })
  }

  return (
    <AuthGuard
      allowedRoles={[USER_ROLES.ADMINISTRATOR, USER_ROLES.AUDITOR]}
      redirectTo={ROUTES.public.managementLogin}
    >
      <div className="min-h-screen bg-neutral-50 text-neutral-900">
        <SkipLink />
        <PageHeader>
          <div className="flex items-center gap-4">
            <UserMenu />
            <button
              type="button"
              onClick={handleLogout}
              className="focus-visible:ring-primary-500 rounded-sm text-sm font-medium text-neutral-600 hover:text-red-600 focus-visible:ring-2 focus-visible:outline-none"
            >
              Logout
            </button>
          </div>
        </PageHeader>
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8 lg:flex-row lg:gap-8">
          <ManagementSidebar />
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </AuthGuard>
  )
}
