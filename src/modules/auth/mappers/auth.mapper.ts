import type { AuthUser } from '@/shared/types/auth.types'
import type { UserDTO } from '../types'

export function toAuthUser(dto: UserDTO): AuthUser {
  return {
    id: dto.id,
    role: dto.role,
    name: dto.name,
    email: dto.email,
  }
}
