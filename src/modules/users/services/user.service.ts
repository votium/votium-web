import { API_ENDPOINTS } from '@/shared/config/constants'
import { apiClient } from '@/shared/lib/api'
import type { UserRole } from '@/shared/types/auth.types'
import { userMapper } from '../mappers'
import type { UserListResult } from '../mappers'
import type { UserFilters, UserQueryParams } from '../types'
import type { CreateUserPayload, UsersListResponse } from '../types'

type UserFilterParams = Pick<UserQueryParams, 'search' | 'status' | 'role'>

function toQueryParams(filters: UserFilters, role: UserRole): UserFilterParams {
  const search = filters.search.trim()
  return {
    search: search || undefined,
    status: filters.status || undefined,
    role,
  }
}

export async function getUsers(
  filters: UserFilters,
  page: number,
  limit: number,
  role: UserRole,
): Promise<UserListResult> {
  const { data } = await apiClient.get<UsersListResponse>(
    API_ENDPOINTS.users.root,
    {
      params: { ...toQueryParams(filters, role), page, limit },
    },
  )
  return userMapper.toListResult(data)
}

export async function createUser(payload: CreateUserPayload): Promise<void> {
  await apiClient.post(API_ENDPOINTS.users.root, payload)
}

export async function activateUser(id: string): Promise<void> {
  await apiClient.patch(`${API_ENDPOINTS.users.root}/${id}/activate`)
}

export async function deactivateUser(id: string): Promise<void> {
  await apiClient.patch(`${API_ENDPOINTS.users.root}/${id}/deactivate`)
}

export async function deleteUser(id: string): Promise<void> {
  await apiClient.delete(`${API_ENDPOINTS.users.root}/${id}`)
}
