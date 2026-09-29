import { type ReactNode, type ComponentType } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/shared/hooks/useAuth'
import type { UserRole } from '@/shared/types/auth.types'

interface LoadingFallbackProps {
  fallback?: ComponentType
}

function LoadingFallback({ fallback: Fallback }: LoadingFallbackProps) {
  if (Fallback) {
    return <Fallback />
  }
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center"
    >
      <span className="text-sm text-neutral-600">Loading…</span>
    </div>
  )
}

interface RoleGuardProps {
  children: ReactNode
  allowedRoles: readonly UserRole[]
  redirectTo: string
  /** Rendered in place of the children when the role is not allowed. */
  deniedFallback?: ReactNode
  fallback?: ComponentType
}

export function RoleGuard({
  children,
  allowedRoles,
  redirectTo,
  deniedFallback = null,
  fallback,
}: RoleGuardProps) {
  const { user, status } = useAuth()

  if (status === 'unknown') {
    return <LoadingFallback fallback={fallback} />
  }

  if (status === 'unauthenticated' || user === null) {
    return <Navigate to={redirectTo} replace />
  }

  if (!allowedRoles.includes(user.role)) {
    return deniedFallback
  }

  return children
}

export type { RoleGuardProps }
