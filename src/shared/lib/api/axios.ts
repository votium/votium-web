import axios from 'axios'

import { envConfig } from '@/shared/config/env.config'
import { API_ENDPOINTS } from '@/shared/config/constants'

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

/**
 * Cliente para endpoints protegidos.
 * Utiliza cookies HttpOnly para autenticación.
 */
export const apiClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 10_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

/**
 * Cliente para endpoints públicos.
 * No utiliza Authorization ni headers adicionales.
 */
export const publicApiClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 10_000,
  withCredentials: false,
})

if (envConfig.isMissingApiUrl && envConfig.isDev) {
  console.warn(
    '[api] VITE_API_URL is not set. API calls will target the base URL config.',
  )
}

function configureResponseInterceptor(client: typeof apiClient): void {
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const normalized = normalizeError(error)

      if (normalized.status === 401 && !isAuthEndpoint(error.config?.url)) {
        handleUnauthorized()
      }

      return Promise.reject(normalized)
    },
  )
}

configureResponseInterceptor(apiClient)
configureResponseInterceptor(publicApiClient)
