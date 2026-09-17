import { useEffect, useId, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/shared/hooks/useAuth'
import { useClickOutside } from '@/shared/hooks/useClickOutside'
import { roleLabel } from '@/shared/utils/roles'

interface UserMenuProps {
  onLogout: () => void
}

export function UserMenu({ onLogout }: UserMenuProps) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useClickOutside(containerRef, () => setOpen(false), open)

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (!user) return null

  const displayName = user.name ?? user.email ?? 'Usuario'
  const roleLabelText = roleLabel(user.role)

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="focus-visible:ring-primary-500 inline-flex h-11 max-w-full items-center gap-2 rounded-md px-2 text-sm hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none"
      >
        <span className="min-w-0 truncate font-medium text-neutral-800">
          {displayName}
        </span>
        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
          {roleLabelText}
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Menú de usuario"
          className="absolute right-0 z-20 mt-2 w-64 rounded-md border border-neutral-200 bg-white shadow-lg"
        >
          <div
            role="presentation"
            className="border-b border-neutral-100 px-4 py-3"
          >
            <p className="truncate text-sm font-semibold text-neutral-900">
              {user.name ?? 'Usuario'}
            </p>
            <p className="text-primary-600 mt-0.5 text-xs font-medium">
              {roleLabelText}
            </p>
            {user.email && (
              <p className="mt-1 truncate text-sm text-neutral-600">
                {user.email}
              </p>
            )}
          </div>
          <div className="p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onLogout()
              }}
              className="hover:bg-error-50 hover:text-error-700 focus-visible:ring-primary-500 flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-neutral-700 focus-visible:ring-2 focus-visible:outline-none"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
