import { useState } from 'react'
import { useAuth } from '@/shared/hooks/useAuth'

export function UserMenu() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  if (!user) return null

  const displayName = user.name ?? user.email ?? 'User'

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="focus-visible:ring-ring flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none"
      >
        <span className="font-medium text-neutral-800">{displayName}</span>
        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600 uppercase">
          {user.role}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
            onMouseEnter={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            onMouseLeave={() => setOpen(false)}
            className="absolute right-0 z-20 mt-2 w-64 rounded-md border border-neutral-200 bg-white p-4 shadow-lg"
          >
            <p className="text-sm font-semibold text-neutral-900">
              {user.name}
            </p>
            <p className="text-primary-600 mt-1 text-xs font-medium uppercase">
              {user.role}
            </p>
            {user.email && (
              <p className="mt-2 text-sm text-neutral-600">{user.email}</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
