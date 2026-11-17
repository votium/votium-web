import { apiClient, buildError } from '@/shared/lib/api'
import { API_ENDPOINTS, MFA_CODE_TTL_SECONDS } from '@/shared/config/constants'
import { toAuthUser } from '../mappers'
import type { AuthUser } from '@/shared/types/auth.types'
import type {
  ForgotPasswordRequestDTO,
  LoginRequestDTO,
  LoginResponseDTO,
  MfaResendRequestDTO,
  MfaVerifyRequestDTO,
  MfaVerifyResponseDTO,
  MessageResponseDTO,
  RecoveryPortal,
  ResetPasswordRequestDTO,
} from '../types'
export interface MfaPending {
  mfaRequired: true
  sessionId: string
  expiresIn: number
  expiresAt: number
  message: string
  resendCooldownUntil?: number
}

export async function managementLogin(
  credentials: LoginRequestDTO,
): Promise<MfaPending> {
  const { data } = await apiClient.post<LoginResponseDTO>(
    API_ENDPOINTS.auth.login,
    credentials,
  )
  if (!data.mfaRequired) {
    throw buildError('business', 'MFA is required for management login.')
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

export async function verifyMfa(payload: MfaVerifyRequestDTO): Promise<string> {
  const { data } = await apiClient.post<MfaVerifyResponseDTO>(
    API_ENDPOINTS.auth.mfaVerify,
    payload,
  )
  return data.accessToken
}

export async function resendMfaCode(sessionId: string): Promise<string | null> {
  const payload: MfaResendRequestDTO = { sessionId }
  const { data } = await apiClient.post<{ message?: string }>(
    API_ENDPOINTS.auth.mfaResend,
    payload,
  )
  return typeof data?.message === 'string' ? data.message : null
}

export async function logout(): Promise<void> {
  await apiClient.post(API_ENDPOINTS.auth.logout).catch(() => {})
}

export async function getCurrentUser(token?: string): Promise<AuthUser | null> {
  try {
    const { data } = await apiClient.get<{ user: import('../types').UserDTO }>(
      API_ENDPOINTS.auth.me,
      { headers: token ? { Authorization: `Bearer ${token}` } : undefined },
    )
    return toAuthUser(data.user)
  } catch {
    return null
  }
}

function recoveryEndpoints(portal: RecoveryPortal) {
  return portal === 'elector' ? API_ENDPOINTS.electorAuth : API_ENDPOINTS.auth
}

export async function requestPasswordRecovery(
  portal: RecoveryPortal,
  email: string,
): Promise<MessageResponseDTO> {
  const payload: ForgotPasswordRequestDTO = { email }
  const { data } = await apiClient.post<MessageResponseDTO>(
    recoveryEndpoints(portal).forgotPassword,
    payload,
  )
  return data
}

export async function resetPassword(
  portal: RecoveryPortal,
  payload: ResetPasswordRequestDTO,
): Promise<MessageResponseDTO> {
  const { data } = await apiClient.post<MessageResponseDTO>(
    recoveryEndpoints(portal).resetPassword,
    payload,
  )
  return data
}
