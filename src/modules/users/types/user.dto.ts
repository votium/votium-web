import type { UserStatus } from './user.types'

export interface UserRoleDTO {
  id: string
  name: string
}

export interface UserDTO {
  id: string
  firstName: string
  lastName: string
  email: string
  role: UserRoleDTO
  status: string
  createdAt: string
  updatedAt: string
}

export interface UsersMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface UsersListResponse {
  data: UserDTO[]
  meta: UsersMeta
}

export interface CreateUserPayload {
  firstName: string
  lastName: string
  email: string
  password: string
  roleId: string
  status: UserStatus
}
