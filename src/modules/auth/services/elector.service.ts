import { apiClient, buildError } from '@/shared/lib/api'
import { API_ENDPOINTS, MFA_CODE_TTL_SECONDS } from '@/shared/config/constants'
import { toAuthUser } from '../mappers'
import type { AuthUser } from '@/shared/types/auth.types'
import type {
  LoginRequestDTO,
  LoginResponseDTO,
  MfaVerifyRequestDTO,
  MfaVerifyResponseDTO,
  UserDTO,
} from '../types'
import type { MfaPending } from './auth.service'

export async function electorLogin(
  credentials: LoginRequestDTO,
): Promise<MfaPending> {
  const { data } = await apiClient.post<LoginResponseDTO>(
    API_ENDPOINTS.electorAuth.login,
    credentials,
  )
  if (!data.mfaRequired) {
    throw buildError('business', 'MFA is required for elector login.')
  }
  const expiresIn = data.expiresIn ?? MFA_CODE_TTL_SECONDS
  return {
    mfaRequired: true,
    sessionId: data.sessionId!,
    expiresIn,
    expiresAt: Date.now() + expiresIn * 1000,
    message: data.message ?? 'Verification code sent.',
  }
}

export async function electorLoginDirect(
  credentials: LoginRequestDTO,
): Promise<string> {
  const { data } = await apiClient.post<MfaVerifyResponseDTO>(
    API_ENDPOINTS.electorAuth.loginDirect,
    credentials,
  )
  return data.accessToken
}

export async function electorVerifyMfa(
  payload: MfaVerifyRequestDTO,
): Promise<string> {
  const { data } = await apiClient.post<MfaVerifyResponseDTO>(
    API_ENDPOINTS.electorAuth.mfaVerify,
    payload,
  )
  return data.accessToken
}

export async function electorResendMfaCode(
  sessionId: string,
): Promise<string | null> {
  const { data } = await apiClient.post<{ message?: string }>(
    API_ENDPOINTS.electorAuth.mfaResend,
    { sessionId },
  )
  return typeof data?.message === 'string' ? data.message : null
}

export async function electorGetCurrentUser(
  token?: string,
): Promise<AuthUser | null> {
  try {
    const { data } = await apiClient.get<{ user: UserDTO }>(
      API_ENDPOINTS.electorAuth.me,
      { headers: token ? { Authorization: `Bearer ${token}` } : undefined },
    )
    return toAuthUser(data.user)
  } catch {
    return null
  }
}
