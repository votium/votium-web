import { Outlet, useNavigate } from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { roleLogin } from '@/shared/utils/routes'
import { ManagementSidebar } from './ManagementSidebar'

export function ManagementLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const clearAuth = useAuthStore((s) => s.clearAuth)

  async function handleLogout() {
    const role = user?.role
    await logout()
    clearAuth()
    navigate(roleLogin(role ?? USER_ROLES.admin), { replace: true })
  }

  return (
    <AuthGuard
      allowedRoles={[USER_ROLES.admin, USER_ROLES.auditor]}
      redirectTo={ROUTES.public.managementLogin}
    >
      <div className="min-h-screen bg-neutral-50 text-neutral-900">
        <PageHeader>
          <span className="text-sm text-neutral-500 capitalize">
            {user?.role ?? 'Unknown role'}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm font-medium text-neutral-500 hover:text-red-600"
          >
            Logout
          </button>
        </PageHeader>
        <div className="mx-auto flex max-w-6xl gap-8 px-6 py-8">
          <ManagementSidebar />
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </AuthGuard>
  )
}
