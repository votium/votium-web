export type UserRole = 'ADMINISTRATOR' | 'AUDITOR' | 'ELECTOR'

export interface AuthUser {
  id: string
  role: UserRole
  name?: string
  email?: string
}

export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated'

export interface AuthSession {
  user: AuthUser | null
  status: AuthStatus
}
