import type { UserRole } from '@/shared/types/auth.types'
import type { User, UserStatus } from '../types'
import type { UserDTO, UsersListResponse } from '../types'

export interface UserListResult {
  users: User[]
  total: number
  totalPages: number
}

export const userMapper = {
  toDomain(dto: UserDTO): User {
    return {
      ...dto,
      role: {
        id: dto.role.id,
        name: dto.role.name as UserRole,
      },
      status: dto.status as UserStatus,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    }
  },
  toDomainList(dtos: UserDTO[]): User[] {
    return dtos.map((dto) => userMapper.toDomain(dto))
  },
  toListResult(response: UsersListResponse): UserListResult {
    return {
      users: userMapper.toDomainList(response.data),
      total: response.meta.total,
      totalPages: response.meta.totalPages,
    }
  },
}
