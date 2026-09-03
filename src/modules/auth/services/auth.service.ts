import { apiClient } from '@/shared/lib/api'
import { API_ENDPOINTS } from '@/shared/config/constants'
import type { USER_ROLES } from '@/shared/config/constants'
import { toAuthUser } from '../mappers'
import type { AuthUser } from '@/shared/types/auth.types'
import type {
  LoginRequestDTO,
  LoginResponseDTO,
  MfaVerifyRequestDTO,
  MfaVerifyResponseDTO,
} from '../types'

type ManagementRole = (typeof USER_ROLES)['admin' | 'auditor']

export interface MfaPending {
  mfaRequired: true
  sessionId: string
  expiresIn: number
  message: string
}

export async function managementLogin(
  credentials: LoginRequestDTO,
): Promise<MfaPending> {
  const { data } = await apiClient.post<LoginResponseDTO>(
    API_ENDPOINTS.auth.login,
    credentials,
  )
  if (!data.mfaRequired) {
    throw new Error('MFA is required for management login.')
  }
  return {
    mfaRequired: true,
    sessionId: data.sessionId!,
    expiresIn: data.expiresIn!,
    message: data.message ?? 'Verification code sent.',
  }
}

export async function verifyMfa(
  payload: MfaVerifyRequestDTO,
  role: ManagementRole = 'admin',
): Promise<{ user: AuthUser; token: string }> {
  const { data } = await apiClient.post<MfaVerifyResponseDTO>(
    API_ENDPOINTS.auth.mfaVerify,
    payload,
  )
  return { user: { id: '', role }, token: data.accessToken }
}

export async function logout(): Promise<void> {
  await apiClient.post(API_ENDPOINTS.auth.logout).catch(() => {})
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const { data } = await apiClient.get<{ user: import('../types').UserDTO }>(
      API_ENDPOINTS.auth.me,
    )
    return toAuthUser(data.user)
  } catch {
    return null
  }
}
