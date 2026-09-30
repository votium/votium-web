import type { UserRole } from '@/shared/types/auth.types'

export type UserStatus = 'ACTIVE' | 'DISABLED'

export type UserStatusFilter = 'ACTIVE' | 'DISABLED'

export interface UserRoleInfo {
  id: string
  name: UserRole
}

export interface User {
  id: string
  firstName: string
  lastName: string
  email: string
  role: UserRoleInfo
  status: UserStatus
  createdAt: Date
  updatedAt: Date
}

export interface UserFilters {
  search: string
  status: UserStatusFilter | ''
}

export interface UserQueryParams {
  search?: string
  status?: UserStatusFilter
  role: UserRole
  page: number
  limit: number
}
