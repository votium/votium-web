export type UserRole = 'voter' | 'admin' | 'auditor'

export interface AuthUser {
  id: string
  role: UserRole
}

export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated'

export interface AuthSession {
  user: AuthUser | null
  status: AuthStatus
}
