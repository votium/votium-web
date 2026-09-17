import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'
import { AuthGuard } from '@/shared/components/auth'
import { PageHeader } from '@/shared/components/PageHeader'
import { SkipLink } from '@/shared/components/SkipLink'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { logout } from '@/modules/auth'
import { roleLogin } from '@/shared/utils/routes'
import { ManagementDrawer, ManagementSidebar, UserMenu } from './index'

export function ManagementLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const [sidebarOpen, setSidebarOpen] = useState(false)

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
        <PageHeader
          leading={
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-expanded={sidebarOpen}
              aria-controls="management-drawer"
              aria-label={
                sidebarOpen
                  ? 'Cerrar menú de navegación'
                  : 'Abrir menú de navegación'
              }
              className="focus-visible:ring-primary-500 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-neutral-600 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none lg:hidden"
            >
              {sidebarOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          }
        >
          <UserMenu onLogout={handleLogout} />
        </PageHeader>
        <div className="mx-auto flex w-full max-w-7xl flex-col lg:flex-row lg:items-start">
          <ManagementSidebar onLogout={handleLogout} />
          <main
            id="main-content"
            tabIndex={-1}
            className="min-w-0 flex-1 px-6 py-8"
          >
            <Outlet />
          </main>
        </div>
        <ManagementDrawer open={sidebarOpen} onOpenChange={setSidebarOpen} />
      </div>
    </AuthGuard>
  )
}
