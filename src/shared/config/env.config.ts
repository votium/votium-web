const env = import.meta.env

export const envConfig = {
  apiUrl: env.VITE_API_URL,
  isMissingApiUrl: !env.VITE_API_URL,
  refreshIntervalMs: Number(env.VITE_REFRESH_INTERVAL_MS),
  isDev: env.DEV,
  isProd: env.PROD,
} as const
