import { type ReactNode, type ComponentType } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/shared/hooks/useAuth'
import type { UserRole } from '@/shared/types/auth.types'
import { roleHome } from '@/shared/utils/routes'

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
      <span className="text-sm text-neutral-500">Loading…</span>
    </div>
  )
}

interface AuthGuardProps {
  children: ReactNode
  allowedRoles?: readonly UserRole[]
  redirectTo: string
  fallback?: ComponentType
}

export function AuthGuard({
  children,
  allowedRoles,
  redirectTo,
  fallback,
}: AuthGuardProps) {
  const { user, status } = useAuth()

  if (status === 'unknown') {
    return <LoadingFallback fallback={fallback} />
  }

  if (status === 'unauthenticated' || user === null) {
    return <Navigate to={redirectTo} replace />
  }

  if (allowedRoles !== undefined && !allowedRoles.includes(user.role)) {
    return <Navigate to={redirectTo} replace />
  }

  return children
}

interface PublicOnlyGuardProps {
  children: ReactNode
  redirectAuthenticatedTo?: string
  fallback?: ComponentType
}

export function PublicOnlyGuard({
  children,
  redirectAuthenticatedTo,
  fallback,
}: PublicOnlyGuardProps) {
  const { user, status } = useAuth()

  if (status === 'unknown') {
    return <LoadingFallback fallback={fallback} />
  }

  if (status === 'authenticated' && user !== null) {
    const destination = redirectAuthenticatedTo ?? roleHome(user.role)
    return <Navigate to={destination} replace />
  }

  return children
}
