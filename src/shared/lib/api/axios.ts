import axios from 'axios'
import { envConfig } from '@/shared/config/env.config'
import { API_ENDPOINTS } from '@/shared/config/constants'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { normalizeError } from './normalize'
import { handleUnauthorized } from './auth401'

const AUTH_401_ENDPOINTS: readonly string[] = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.mfaVerify,
  API_ENDPOINTS.auth.mfaResend,
  API_ENDPOINTS.electorAuth.login,
  API_ENDPOINTS.electorAuth.mfaVerify,
  API_ENDPOINTS.electorAuth.mfaResend,
]

function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false
  const path = url.split('?')[0]
  return AUTH_401_ENDPOINTS.some((endpoint) => path.endsWith(endpoint))
}

export const apiClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 10_000,
  withCredentials: true,
  headers: { Accept: 'application/json' },
})

if (envConfig.isMissingApiUrl && envConfig.isDev) {
  console.warn(
    '[api] VITE_API_URL is not set. API calls will target the base URL config.',
  )
}

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeError(error)
    if (normalized.status === 401 && !isAuthEndpoint(error.config?.url)) {
      handleUnauthorized()
    }
    return Promise.reject(normalized)
  },
)
