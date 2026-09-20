import { LogOut } from 'lucide-react'
import { useAuth } from '@/shared/hooks/useAuth'
import { roleLabel } from '@/shared/utils/roles'
import { getManagementNav } from './management-nav'
import { SidebarNav } from './SidebarNav'

interface ManagementSidebarProps {
  onLogout: () => void
}

export function ManagementSidebar({ onLogout }: ManagementSidebarProps) {
  const { user } = useAuth()

  return (
    <div className="hidden w-60 shrink-0 flex-col bg-white lg:sticky lg:top-16 lg:flex lg:h-[calc(100vh-4rem)] lg:overflow-hidden lg:border-r lg:border-neutral-200">
      <div className="p-3">
        <SidebarNav
          nav={getManagementNav(user?.role)}
          ariaLabel="Navegación de gestión"
        />
      </div>
      <div className="mt-auto shrink-0 border-t border-neutral-200 p-3">
        <div className="px-2 pb-2">
          <p className="truncate text-sm font-semibold text-neutral-900">
            {user?.name ?? 'Usuario'}
          </p>
          <p className="text-primary-600 mt-0.5 truncate text-xs font-medium">
            {user ? roleLabel(user.role) : ''}
          </p>
          {user?.email && (
            <p className="mt-1 truncate text-xs text-neutral-600">
              {user.email}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="hover:bg-error-50 hover:text-error-700 focus-visible:ring-primary-500 flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-neutral-700 focus-visible:ring-2 focus-visible:outline-none"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
