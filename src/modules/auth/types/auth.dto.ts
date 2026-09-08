import type { UserRole } from '@/shared/types/auth.types'

export interface LoginRequestDTO {
  email: string
  password: string
}

export interface MfaRequiredResponseDTO {
  mfaRequired: true
  sessionId: string
  expiresIn: number
  message: string
}

export interface MfaVerifyRequestDTO {
  sessionId: string
  code: string
}

export interface MfaResendRequestDTO {
  sessionId: string
}

export interface MfaVerifyResponseDTO {
  accessToken: string
  expiresIn: number
}

export interface UserDTO {
  id: string
  role: UserRole
  name?: string
  email?: string
}

export interface LoginResponseDTO {
  token?: string
  user?: UserDTO
  mfaRequired?: boolean
  sessionId?: string
  expiresIn?: number
  message?: string
}
