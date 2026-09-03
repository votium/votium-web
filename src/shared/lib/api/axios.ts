import axios from 'axios'
import { envConfig } from '@/shared/config/env.config'
import { useAuthStore } from '@/shared/stores/useAuthStore'

export const apiClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 10_000,
  withCredentials: true,
})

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
    if (error.response?.status === 401) {
      useAuthStore.getState().clearAuth()
    }
    return Promise.reject(error)
  },
)
